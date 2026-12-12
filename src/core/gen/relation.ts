import { assemble } from '../generators';
import { pick, sample, shuffle } from '../random';
import type { EmojiItem, Question, Rng } from '../types';
import {
  EVENT_SEQUENCES,
  RELATION_AVOID_DISTRACTORS,
  RELATION_GROUPS,
  SEQUENCE_UNRELATED_POOL,
  type EventSequence,
  type RelationGroupId,
} from './relationData';

const PROMPT_ANALOGY = 'Üstteki iki resim arasındaki ilişkiyi bul. Alttaki resim için aynısını seç.';
const PROMPT_SEQUENCE = 'Sırada hangisi var?';
const MAX_TRIES = 200;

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
    correct: { emoji: '🩺', label: 'Stetoskop' },
    distractors: [
      { emoji: '🚓', label: 'Polis arabası' },
      { emoji: '🍳', label: 'Tava' },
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

    const [p1, p2] = sample(rng, group.pairs, 2);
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
  const [s0, s1, s2] = seq.steps;

  // Dizinin diğer adımları + hiçbir diziyle çakışmayan ilgisiz bir emoji
  const matchingNexts = new Set(
    EVENT_SEQUENCES.filter((other) => other.steps[0].emoji === s0.emoji && other.steps[1].emoji === s1.emoji).map(
      (other) => other.steps[2].emoji,
    ),
  );
  const unrelatedPool = SEQUENCE_UNRELATED_POOL.filter(
    (item) =>
      item.emoji !== s0.emoji &&
      item.emoji !== s1.emoji &&
      item.emoji !== s2.emoji &&
      !matchingNexts.has(item.emoji),
  );
  const unrelated = pick(rng, unrelatedPool.length ? unrelatedPool : SEQUENCE_UNRELATED_POOL);

  return assemble(
    rng,
    'relation',
    d,
    PROMPT_SEQUENCE,
    { type: 'emojiSequence', items: [s0, s1, null] },
    s2,
    [s0, s1, unrelated],
    (item) => ({ type: 'emoji', item }),
    'sequence',
  );
}

export function generateRelation(rng: Rng, d: number): Question {
  if (d <= 1) return generateEmojiAnalogy(rng, d);
  const seqProb = d === 2 ? 0.3 : d <= 4 ? 0.25 : 0.2;
  if (rng() < seqProb) return generateEmojiSequence(rng, d);
  return generateEmojiAnalogy(rng, d);
}
