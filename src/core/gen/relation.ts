import { assemble } from '../generators';
import { pick, sample, shuffle } from '../random';
import type { ColorKey, EmojiItem, Figure, Question, Rng, Rotation, ShapeKind } from '../types';
import {
  EVENT_SEQUENCES,
  RELATION_AVOID_DISTRACTORS,
  RELATION_GROUPS,
  RELATION_VISUAL_OVERLAP_PAIRS,
  SEQUENCE_UNRELATED_POOL,
  type EventSequence,
  type RelationGroupId,
} from './relationData';

const PROMPT_ANALOGY = 'Üstteki iki resim arasındaki ilişkiyi bul. Alttaki resim için aynısını seç.';
const PROMPT_SEQUENCE = 'Sırada hangisi var?';
const PROMPT_SEQUENCE_MIDDLE = 'Eksik adım hangisi?';
const MAX_TRIES = 200;

const VISUAL_OVERLAP_SET = new Set(
  RELATION_VISUAL_OVERLAP_PAIRS.flatMap(([x, y]) => [`${x}|${y}`, `${y}|${x}`]),
);
const isVisualOverlap = (x: string, y: string) => VISUAL_OVERLAP_SET.has(`${x}|${y}`);

const GROUP_MAP = new Map(RELATION_GROUPS.map((g) => [g.id, g]));

/** Çapraz kontrol: bir emojinin tüm ilişki gruplarında (her iki yönde) eşleştiği tüm emojiler. */
const ADJACENCY = (() => {
  const map = new Map<string, Set<string>>();
  const link = (x: string, y: string) => {
    let set = map.get(x);
    if (!set) {
      set = new Set<string>();
      map.set(x, set);
    }
    set.add(y);
  };
  for (const group of RELATION_GROUPS) {
    for (const pair of group.pairs) {
      link(pair.left.emoji, pair.right.emoji);
      link(pair.right.emoji, pair.left.emoji);
    }
  }
  return map;
})();

const isRelated = (aEmoji: string, bEmoji: string) => ADJACENCY.get(aEmoji)?.has(bEmoji) ?? false;

const CONCRETE_SEQUENCES = EVENT_SEQUENCES.filter((s) => s.tier === 'concrete');
const ABSTRACT_SEQUENCES = EVENT_SEQUENCES.filter((s) => s.tier === 'abstract');

function analogySpecForDifficulty(rng: Rng, d: number): { groupId: RelationGroupId; reverse: boolean } {
  if (d <= 1) {
    return { groupId: pick(rng, ['animal_food', 'living_young', 'living_home'] as const), reverse: false };
  }
  if (d === 2) {
    return {
      groupId: pick(rng, ['animal_food', 'living_young', 'living_home', 'transport_env'] as const),
      reverse: false,
    };
  }
  if (d === 3) {
    return {
      groupId: pick(rng, ['profession_tool', 'tool_target', 'transport_env', 'day_night'] as const),
      reverse: false,
    };
  }
  if (d === 4) {
    return {
      groupId: pick(rng, ['profession_tool', 'tool_target', 'day_night', 'whole_part'] as const),
      reverse: false,
    };
  }
  if (rng() < 0.35) {
    return { groupId: 'whole_part', reverse: false };
  }
  return {
    groupId: pick(rng, ['living_home', 'whole_part', 'profession_tool', 'tool_target', 'transport_env'] as const),
    reverse: true,
  };
}

type FallbackAnalogySpec = {
  a: EmojiItem;
  b: EmojiItem;
  c: EmojiItem;
  correct: EmojiItem;
  distractors: [EmojiItem, EmojiItem, EmojiItem];
};

const FALLBACK_ANALOGIES: Record<number, FallbackAnalogySpec> = {
  1: {
    a: { emoji: '🐒', label: 'Maymun' },
    b: { emoji: '🍌', label: 'Muz' },
    c: { emoji: '🐇', label: 'Tavşan' },
    correct: { emoji: '🥕', label: 'Havuç' },
    distractors: [
      { emoji: '🍌', label: 'Muz' },
      { emoji: '🧀', label: 'Peynir' },
      { emoji: '🐒', label: 'Maymun' },
    ],
  },
  2: {
    a: { emoji: '🕷️', label: 'Örümcek' },
    b: { emoji: '🕸️', label: 'Örümcek ağı' },
    c: { emoji: '🐪', label: 'Deve' },
    correct: { emoji: '🏜️', label: 'Çöl' },
    distractors: [
      { emoji: '🕸️', label: 'Örümcek ağı' },
      { emoji: '🏠', label: 'Ev' },
      { emoji: '🕷️', label: 'Örümcek' },
    ],
  },
  3: {
    a: { emoji: '👮', label: 'Polis' },
    b: { emoji: '🚓', label: 'Polis arabası' },
    c: { emoji: '🧑‍⚕️', label: 'Doktor' },
    correct: { emoji: '🚑', label: 'Ambulans' },
    distractors: [
      { emoji: '🚓', label: 'Polis arabası' },
      { emoji: '🚜', label: 'Traktör' },
      { emoji: '👮', label: 'Polis' },
    ],
  },
  4: {
    a: { emoji: '🔑', label: 'Anahtar' },
    b: { emoji: '🔒', label: 'Kilit' },
    c: { emoji: '🪥', label: 'Diş fırçası' },
    correct: { emoji: '🦷', label: 'Diş' },
    distractors: [
      { emoji: '🔒', label: 'Kilit' },
      { emoji: '📓', label: 'Defter' },
      { emoji: '🔑', label: 'Anahtar' },
    ],
  },
  5: {
    a: { emoji: '🕸️', label: 'Örümcek ağı' },
    b: { emoji: '🕷️', label: 'Örümcek' },
    c: { emoji: '🏜️', label: 'Çöl' },
    correct: { emoji: '🐪', label: 'Deve' },
    distractors: [
      { emoji: '🕷️', label: 'Örümcek' },
      { emoji: '🐟', label: 'Balık' },
      { emoji: '🕸️', label: 'Örümcek ağı' },
    ],
  },
};

function generateEmojiAnalogy(rng: Rng, d: number): Question {
  for (let tries = 0; tries < MAX_TRIES; tries++) {
    const { groupId, reverse } = analogySpecForDifficulty(rng, d);
    const group = GROUP_MAP.get(groupId);
    if (!group || group.pairs.length < 2) continue;

    const validPairs = group.pairs.filter((p) => !isVisualOverlap(p.left.emoji, p.right.emoji));
    if (validPairs.length < 2) continue;

    const [p1, p2] = sample(rng, validPairs, 2);
    const a = reverse ? p1.right : p1.left;
    const b = reverse ? p1.left : p1.right;
    const c = reverse ? p2.right : p2.left;
    const correct = reverse ? p2.left : p2.right;

    if (new Set([a.emoji, b.emoji, c.emoji, correct.emoji]).size < 4) continue;

    const avoid = new Set(RELATION_AVOID_DISTRACTORS[c.emoji] ?? []);
    const used = new Set([c.emoji, correct.emoji]);
    const distractors: EmojiItem[] = [];

    const tryAdd = (cand: EmojiItem) => {
      if (distractors.length >= 3) return;
      if (used.has(cand.emoji) || avoid.has(cand.emoji)) return;
      // Çapraz kontrol: çeldirici, veri tablosunda C'nin herhangi bir ilişki hedefi olmamalı.
      if (isRelated(c.emoji, cand.emoji)) return;
      used.add(cand.emoji);
      distractors.push(cand);
    };

    // 1. B'nin kendisi
    tryAdd(b);

    // 2. C ile aynı kategoriden başka varlığın karşılığı (başka çiftin hedef tarafı)
    const sameCategoryTargets = shuffle(
      rng,
      group.pairs
        .filter((p) => p !== p2)
        .map((p) => (reverse ? p.left : p.right)),
    );
    sameCategoryTargets.forEach(tryAdd);

    // 3. A'nın alanından nesne (A'nın kendisi veya aynı grubun kaynak tarafı)
    tryAdd(a);
    const sourceDomain = shuffle(
      rng,
      group.pairs
        .filter((p) => p !== p1 && p !== p2)
        .map((p) => (reverse ? p.right : p.left)),
    );
    sourceDomain.forEach(tryAdd);

    // 4. Yedek: ilgisiz havuz
    if (distractors.length < 3) {
      shuffle(rng, SEQUENCE_UNRELATED_POOL).forEach(tryAdd);
    }

    if (distractors.length === 3) {
      return assemble(
        rng,
        'relation',
        d,
        PROMPT_ANALOGY,
        { type: 'emojiAnalogy', a, b, c },
        correct,
        distractors,
        (item) => ({ type: 'emoji', item }),
        reverse ? 'reverse-analogy' : 'analogy',
      );
    }
  }

  const fb = FALLBACK_ANALOGIES[d] ?? FALLBACK_ANALOGIES[1];
  return assemble(
    rng,
    'relation',
    d,
    PROMPT_ANALOGY,
    { type: 'emojiAnalogy', a: fb.a, b: fb.b, c: fb.c },
    fb.correct,
    [...fb.distractors],
    (item) => ({ type: 'emoji', item }),
    d >= 5 ? 'reverse-analogy' : 'analogy',
  );
}

function generateEmojiSequence(rng: Rng, d: number): Question {
  const pool: readonly EventSequence[] =
    d <= 2
      ? CONCRETE_SEQUENCES
      : d >= 4 && rng() < 0.7
        ? ABSTRACT_SEQUENCES
        : EVENT_SEQUENCES;

  const seq = pick(rng, pool);
  const missing: 1 | 2 = d >= 5 ? 1 : 2;
  const correct = seq.steps[missing];
  const shownItems = seq.steps.map((step, idx) => (idx === missing ? null : step));

  // Uyarandaki adımlar ve başka bir diziyi geçerli kılan emojiler çeldirici olamaz.
  const forbidden = new Set<string>(seq.steps.map((s) => s.emoji));
  for (const other of EVENT_SEQUENCES) {
    const matchesShown = shownItems.every((it, idx) => it === null || other.steps[idx].emoji === it.emoji);
    if (matchesShown) forbidden.add(other.steps[missing].emoji);
  }

  const rawTheme = missing === 1 && seq.middleDistractors ? seq.middleDistractors : seq.distractors;
  const themePool = shuffle(
    rng,
    rawTheme.filter((item) => !forbidden.has(item.emoji)),
  );
  const unrelatedPool = shuffle(
    rng,
    SEQUENCE_UNRELATED_POOL.filter((item) => !forbidden.has(item.emoji)),
  );

  // d2: 2 tema çeldiricisi + 1 ilgisiz; d3-5: 3 tema çeldiricisi (ilgisiz en fazla 1).
  const distractors: EmojiItem[] = [];
  const used = new Set<string>(forbidden);
  const tryAdd = (item: EmojiItem) => {
    if (distractors.length >= 3 || used.has(item.emoji)) return;
    used.add(item.emoji);
    distractors.push(item);
  };

  const themeQuota = d <= 2 ? 2 : 3;
  themePool.slice(0, themeQuota).forEach(tryAdd);
  if (d <= 2 && unrelatedPool.length > 0) tryAdd(unrelatedPool[0]);
  themePool.forEach(tryAdd);
  unrelatedPool.forEach(tryAdd);

  return assemble(
    rng,
    'relation',
    d,
    missing === 1 ? PROMPT_SEQUENCE_MIDDLE : PROMPT_SEQUENCE,
    { type: 'emojiSequence', items: shownItems },
    correct,
    distractors,
    (item) => ({ type: 'emoji', item }),
    'sequence',
  );
}

const PAIR_COLORS: readonly ColorKey[] = ['red', 'blue', 'green', 'orange', 'purple'];
const PAIR_NON_ROT_SHAPES: readonly ShapeKind[] = ['circle', 'square', 'star', 'diamond', 'pentagon', 'hexagon'];
const PAIR_ROT_SHAPES: readonly ShapeKind[] = ['arrow', 'triangle', 'stepArrow'];
const PAIR_POLYGONS: readonly ShapeKind[] = ['triangle', 'square', 'pentagon', 'hexagon'];
const PAIR_ROTS: readonly Rotation[] = [0, 90, 180, 270];
const PROMPT_FIGURE_PAIR = 'Yukarıdaki şekil ikililerindeki kuralı bul. Aynı kurala uyan ikili hangisi?';

function generateFigurePairRelation(rng: Rng, d: number): Question {
  type Rule = 'same-shape' | 'same-color' | 'opposite-dir' | 'plus-one-side';
  const rule: Rule =
    d <= 1
      ? 'same-shape'
      : d === 2
        ? rng() < 0.5
          ? 'same-shape'
          : 'same-color'
        : d === 3
          ? rng() < 0.5
            ? 'same-color'
            : 'opposite-dir'
          : rng() < 0.5
            ? 'opposite-dir'
            : 'plus-one-side';

  let examples: [Figure, Figure][];
  let correct: [Figure, Figure];
  let distractors: [Figure, Figure][];

  if (rule === 'same-shape') {
    const [s0, s1, s2, s3, s4] = sample(rng, PAIR_NON_ROT_SHAPES, 5);
    const [c0, c1, c2, c3, c4] = shuffle(rng, PAIR_COLORS);
    examples = [
      [
        { shape: s0, color: c0, rotation: 0 },
        { shape: s0, color: c1, rotation: 0 },
      ],
      [
        { shape: s1, color: c2, rotation: 0 },
        { shape: s1, color: c3, rotation: 0 },
      ],
    ];
    correct = [
      { shape: s2, color: c4, rotation: 0 },
      { shape: s2, color: c0, rotation: 0 },
    ];
    distractors = [
      [
        { shape: s2, color: c4, rotation: 0 },
        { shape: s3, color: c0, rotation: 0 },
      ],
      [
        // Birebir aynı ikili koyma: o da "aynı şekil" sayılır. Yanlış kural: aynı renk.
        { shape: s3, color: c1, rotation: 0 },
        { shape: s4, color: c1, rotation: 0 },
      ],
      [
        { shape: s4, color: c2, rotation: 0 },
        { shape: s0, color: c3, rotation: 0 },
      ],
    ];
  } else if (rule === 'same-color') {
    const [c0, c1, c2, c3, c4] = shuffle(rng, PAIR_COLORS);
    // Kenar +1 kuralıyla çakışmaması için circle/star/diamond/square havuzu.
    const [s0, s1, s2, s3] = shuffle(rng, ['circle', 'star', 'diamond', 'square'] as const);
    examples = [
      [
        { shape: s0, color: c0, rotation: 0 },
        { shape: s1, color: c0, rotation: 0 },
      ],
      [
        { shape: s2, color: c1, rotation: 0 },
        { shape: s3, color: c1, rotation: 0 },
      ],
    ];
    correct = [
      { shape: s0, color: c2, rotation: 0 },
      { shape: s3, color: c2, rotation: 0 },
    ];
    distractors = [
      [
        { shape: s0, color: c2, rotation: 0 },
        { shape: s3, color: c3, rotation: 0 },
      ],
      [
        // Birebir aynı ikili koyma: o da "aynı renk" sayılır. Yanlış kural: aynı şekil.
        { shape: s1, color: c4, rotation: 0 },
        { shape: s1, color: c3, rotation: 0 },
      ],
      [
        { shape: s2, color: c0, rotation: 0 },
        { shape: s1, color: c4, rotation: 0 },
      ],
    ];
  } else if (rule === 'opposite-dir') {
    const [s0, s1, s2] = shuffle(rng, PAIR_ROT_SHAPES);
    const [c0, c1, c2, c3, c4] = shuffle(rng, PAIR_COLORS);
    const [r0, r1, r2] = sample(rng, PAIR_ROTS, 3);
    const opp = (r: Rotation) => (((r + 180) % 360) as Rotation);
    examples = [
      [
        { shape: s0, color: c0, rotation: r0 },
        { shape: s0, color: c1, rotation: opp(r0) },
      ],
      [
        { shape: s1, color: c2, rotation: r1 },
        { shape: s1, color: c3, rotation: opp(r1) },
      ],
    ];
    correct = [
      { shape: s2, color: c4, rotation: r2 },
      { shape: s2, color: c0, rotation: opp(r2) },
    ];
    distractors = [
      [
        { shape: s2, color: c4, rotation: r2 },
        { shape: s2, color: c0, rotation: r2 },
      ],
      [
        { shape: s2, color: c4, rotation: r2 },
        { shape: s2, color: c0, rotation: (((r2 + 90) % 360) as Rotation) },
      ],
      [
        { shape: s2, color: c4, rotation: r2 },
        { shape: s2, color: c0, rotation: (((r2 + 270) % 360) as Rotation) },
      ],
    ];
  } else {
    const [c0, c1, c2, c3, c4] = shuffle(rng, PAIR_COLORS);
    const pairs: [ShapeKind, ShapeKind][] = [
      [PAIR_POLYGONS[0], PAIR_POLYGONS[1]],
      [PAIR_POLYGONS[1], PAIR_POLYGONS[2]],
      [PAIR_POLYGONS[2], PAIR_POLYGONS[3]],
    ];
    const [p0, p1, p2] = shuffle(rng, pairs);
    examples = [
      [
        { shape: p0[0], color: c0, rotation: 0 },
        { shape: p0[1], color: c1, rotation: 0 },
      ],
      [
        { shape: p1[0], color: c2, rotation: 0 },
        { shape: p1[1], color: c3, rotation: 0 },
      ],
    ];
    correct = [
      { shape: p2[0], color: c4, rotation: 0 },
      { shape: p2[1], color: c0, rotation: 0 },
    ];
    distractors = [
      [
        { shape: p2[1], color: c4, rotation: 0 },
        { shape: p2[0], color: c0, rotation: 0 },
      ],
      [
        { shape: PAIR_POLYGONS[0], color: c4, rotation: 0 },
        { shape: PAIR_POLYGONS[2], color: c0, rotation: 0 },
      ],
      [
        { shape: p2[0], color: c4, rotation: 0 },
        { shape: p2[0], color: c0, rotation: 0 },
      ],
    ];
  }

  return assemble(
    rng,
    'relation',
    d,
    PROMPT_FIGURE_PAIR,
    { type: 'figurePairs', examples },
    correct,
    distractors,
    (figures) => ({ type: 'figures', figures }),
    'figure-pair',
  );
}

export function generateRelation(rng: Rng, d: number): Question {
  if (d <= 1) {
    if (rng() < 0.25) return generateFigurePairRelation(rng, d);
    return generateEmojiAnalogy(rng, d);
  }
  const roll = rng();
  if (roll < 0.22) return generateFigurePairRelation(rng, d);
  const seqProb = d === 2 ? 0.3 : d <= 4 ? 0.25 : 0.2;
  if (roll < 0.22 + seqProb) return generateEmojiSequence(rng, d);
  return generateEmojiAnalogy(rng, d);
}
