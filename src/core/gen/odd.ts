import { pick, randInt, sample, shuffle } from '../random';
import type { ColorKey, EmojiItem, Figure, OddItem, OddShapeKind, Question, Rng, Rotation, ShapeKind } from '../types';
import {
  EMOJI_ODD_ITEMS,
  EMOJI_ODD_RECIPES,
  type EmojiOddEntry,
  type EmojiOddRecipe,
  type EmojiOddTag,
} from './relationData';

const COLORS: readonly ColorKey[] = ['red', 'blue', 'green', 'orange', 'purple'];
const ROTATIONS: readonly Rotation[] = [0, 90, 180, 270];
const BASIC_SHAPES: readonly ShapeKind[] = [
  'circle',
  'square',
  'triangle',
  'star',
  'diamond',
  'pentagon',
  'hexagon',
];
const DOT_SHAPES: readonly ShapeKind[] = ['circle', 'square', 'pentagon', 'hexagon'];
const POLYGONS: readonly ShapeKind[] = ['triangle', 'square', 'pentagon', 'hexagon'];
const CLOSE_POLYGONS: readonly ShapeKind[] = ['triangle', 'square', 'pentagon', 'hexagon', 'diamond'];

const ADJACENT_POLYGONS: readonly [ShapeKind, ShapeKind][] = [
  ['triangle', 'square'],
  ['square', 'triangle'],
  ['square', 'pentagon'],
  ['pentagon', 'square'],
  ['pentagon', 'hexagon'],
  ['hexagon', 'pentagon'],
];

const CLOSE_INNER_MISMATCH: Record<string, ShapeKind> = {
  triangle: 'square',
  // Kare↔baklava kullanılmaz: baklava dönmüş karedir, çocuk ikisini "aynı şekil" sayabilir.
  square: 'pentagon',
  diamond: 'triangle',
  pentagon: 'hexagon',
  hexagon: 'pentagon',
};

export const ODD_CHIRAL_SHAPES: readonly OddShapeKind[] = ['stepArrow', 'flag', 'fBlock', 'lBlock'];
const DIRECTION_SIMPLE_SHAPES: readonly OddShapeKind[] = ['arrow', 'triangle'];
const DIRECTION_MID_SHAPES: readonly OddShapeKind[] = ['arrow', 'triangle', 'stepArrow', 'flag'];
const DIRECTION_ALL_SHAPES: readonly OddShapeKind[] = ['arrow', 'triangle', 'stepArrow', 'flag', 'fBlock', 'lBlock'];

export const ODD_POLYGON_SIDES: Partial<Record<OddShapeKind, number>> = {
  triangle: 3,
  square: 4,
  pentagon: 5,
  hexagon: 6,
};

const PROMPT_ODD = 'Hangisi diğerlerinden farklı?';

function assembleOdd(rng: Rng, difficulty: number, correct: OddItem, distractors: OddItem[], variant: string): Question {
  const options = shuffle(rng, [correct, ...distractors]);
  return {
    id: `odd-${difficulty}-${Math.floor(rng() * 1e9)}`,
    skill: 'odd',
    difficulty,
    prompt: PROMPT_ODD,
    stimulus: { type: 'odd' },
    options: options.map((item) => ({ type: 'oddItem', item })),
    answerIndex: options.indexOf(correct),
    variant,
  };
}

function assembleEmojiOdd(rng: Rng, difficulty: number, correct: EmojiItem, distractors: EmojiItem[]): Question {
  const options = shuffle(rng, [correct, ...distractors]);
  return {
    id: `odd-${difficulty}-${Math.floor(rng() * 1e9)}`,
    skill: 'odd',
    difficulty,
    prompt: PROMPT_ODD,
    stimulus: { type: 'odd' },
    options: options.map((item) => ({ type: 'emoji', item })),
    answerIndex: options.indexOf(correct),
    variant: 'emoji',
  };
}

const ALL_ODD_TAGS: readonly EmojiOddTag[] = [...new Set(EMOJI_ODD_ITEMS.flatMap((entry) => entry.tags))];
const EMOJI_ODD_BY_CHAR = new Map(EMOJI_ODD_ITEMS.map((entry) => [entry.item.emoji, entry]));

/**
 * Her aday i için "kalanların tamamı ortak bir etiket taşıyor ve i taşımıyorsa" i aykırıdır.
 * İkincil gruplama (ör. 3 kırmızı) varsa birden fazla aykırı çıkar; yalnızca oddIndex tekilse true döner.
 */
function hasUniqueOddByTags(entries: readonly EmojiOddEntry[], oddIndex: number): boolean {
  const oddIndices: number[] = [];
  for (let i = 0; i < entries.length; i++) {
    const candidate = entries[i];
    const rest = entries.filter((_, idx) => idx !== i);
    const isOutlier = ALL_ODD_TAGS.some(
      (tag) => !candidate.tags.includes(tag) && rest.every((other) => other.tags.includes(tag)),
    );
    if (isOutlier) oddIndices.push(i);
  }
  return oddIndices.length === 1 && oddIndices[0] === oddIndex;
}

const FALLBACK_EMOJI_ODD: Record<number, { common: readonly string[]; odd: string }> = {
  1: { common: ['🍎', '🍌', '🍇'], odd: '🚲' },
  2: { common: ['🍎', '🍌', '🍇'], odd: '🚲' },
  3: { common: ['🍎', '🍌', '🍇'], odd: '🥕' },
  4: { common: ['🚗', '🚌', '🚲'], odd: '✈️' },
  5: { common: ['🚗', '🚌', '🚲', '🚂'], odd: '⛵' },
};

const RECIPES_BY_TIER: Record<EmojiOddRecipe['tier'], readonly EmojiOddRecipe[]> = {
  top: EMOJI_ODD_RECIPES.filter((r) => r.tier === 'top'),
  mid: EMOJI_ODD_RECIPES.filter((r) => r.tier === 'mid'),
  sub: EMOJI_ODD_RECIPES.filter((r) => r.tier === 'sub'),
};

function generateEmojiOdd(rng: Rng, d: number): Question {
  const commonCount = d >= 5 ? 4 : 3;
  const tier: EmojiOddRecipe['tier'] = d <= 2 ? 'top' : d === 3 ? 'mid' : 'sub';
  const recipes = RECIPES_BY_TIER[tier];

  for (let tries = 0; tries < 200; tries++) {
    const recipe = pick(rng, recipes);
    const commonPool = EMOJI_ODD_ITEMS.filter(
      (e) =>
        recipe.commonTags.every((t) => e.tags.includes(t)) &&
        !recipe.oddTags.every((t) => e.tags.includes(t)),
    );
    const oddPool = EMOJI_ODD_ITEMS.filter(
      (e) =>
        recipe.oddTags.every((t) => e.tags.includes(t)) &&
        !recipe.commonTags.every((t) => e.tags.includes(t)),
    );
    if (commonPool.length < commonCount || oddPool.length < 1) continue;

    const commons = sample(rng, commonPool, commonCount);
    const odd = pick(rng, oddPool);
    const allEntries = [...commons, odd];
    if (hasUniqueOddByTags(allEntries, commonCount)) {
      return assembleEmojiOdd(
        rng,
        d,
        odd.item,
        commons.map((e) => e.item),
      );
    }
  }

  const fb = FALLBACK_EMOJI_ODD[d] ?? FALLBACK_EMOJI_ODD[1];
  const fbCommon = fb.common.map((ch) => EMOJI_ODD_BY_CHAR.get(ch)!.item);
  const fbOdd = EMOJI_ODD_BY_CHAR.get(fb.odd)!.item;
  return assembleEmojiOdd(rng, d, fbOdd, fbCommon);
}

function makeD1(rng: Rng): { odd: OddItem; rest: OddItem[]; variant: string } {
  if (rng() < 0.5) {
    const [mainShape, oddShape] = sample(rng, BASIC_SHAPES, 2);
    const [c0, c1, c2, c3] = sample(rng, COLORS, 4);
    return {
      rest: [c0, c1, c2].map((color) => ({ shape: mainShape, color, rotation: 0, mirrored: false, dots: 0 })),
      odd: { shape: oddShape, color: c3, rotation: 0, mirrored: false, dots: 0 },
      variant: 'shape',
    };
  }
  const shapes = shuffle(rng, POLYGONS);
  const [mainColor, oddColor] = sample(rng, COLORS, 2);
  return {
    rest: shapes.slice(0, 3).map((shape) => ({ shape, color: mainColor, rotation: 0, mirrored: false, dots: 0 })),
    odd: { shape: shapes[3], color: oddColor, rotation: 0, mirrored: false, dots: 0 },
    variant: 'color',
  };
}

function makeDirectionOdd(rng: Rng, d: number): { odd: OddItem; rest: OddItem[]; variant: string } {
  const count = d >= 5 ? 5 : 4;
  const shapePool =
    d <= 2 ? DIRECTION_SIMPLE_SHAPES : d === 3 ? DIRECTION_MID_SHAPES : DIRECTION_ALL_SHAPES;
  const shape = pick(rng, shapePool);
  const colors = sample(rng, COLORS, count);
  const mainRot = pick(rng, ROTATIONS);
  const delta =
    d <= 2
      ? 180
      : d >= 5
        ? pick(rng, [90, 270] as const)
        : pick(rng, [90, 180, 270] as const);
  const oddRot = (((mainRot + delta) % 360) as Rotation);
  return {
    rest: colors.slice(0, count - 1).map((color) => ({
      shape,
      color,
      rotation: mainRot,
      mirrored: false,
      dots: 0,
    })),
    odd: { shape, color: colors[count - 1], rotation: oddRot, mirrored: false, dots: 0 },
    variant: 'direction',
  };
}

function makeD2(rng: Rng): { odd: OddItem; rest: OddItem[]; variant: string } {
  const roll = rng();
  if (roll < 1 / 3) return makeDirectionOdd(rng, 2);
  const colors = sample(rng, COLORS, 4);
  if (roll < 2 / 3) {
    const shape = pick(rng, DOT_SHAPES);
    const mainDots = pick(rng, [1, 2, 3, 4, 5] as const);
    const oddDots = pick(rng, [1, 2, 3, 4, 5, 6].filter((n) => n !== mainDots));
    return {
      rest: colors.slice(0, 3).map((color) => ({ shape, color, rotation: 0, mirrored: false, dots: mainDots })),
      odd: { shape, color: colors[3], rotation: 0, mirrored: false, dots: oddDots },
      variant: 'dots',
    };
  }
  const [mainShape, oddShape] = pick(rng, ADJACENT_POLYGONS);
  return {
    rest: colors.slice(0, 3).map((color) => ({ shape: mainShape, color, rotation: 0, mirrored: false, dots: 0 })),
    odd: { shape: oddShape, color: colors[3], rotation: 0, mirrored: false, dots: 0 },
    variant: 'shape',
  };
}

function makeD3(rng: Rng): { odd: OddItem; rest: OddItem[]; variant: string } {
  if (rng() < 0.5) return makeDirectionOdd(rng, 3);
  const shape = pick(rng, ODD_CHIRAL_SHAPES);
  const color = pick(rng, COLORS);
  const rots = shuffle(rng, ROTATIONS);
  const baseMirrored = rng() < 0.5;
  return {
    rest: rots.slice(0, 3).map((rotation) => ({ shape, color, rotation, mirrored: baseMirrored, dots: 0 })),
    odd: { shape, color, rotation: rots[3], mirrored: !baseMirrored, dots: 0 },
    variant: 'mirror',
  };
}

function makeD4(rng: Rng): { odd: OddItem; rest: OddItem[]; variant: string } {
  const shapes = shuffle(rng, POLYGONS);
  const colors = sample(rng, COLORS, 4);
  if (rng() < 0.5) {
    const oddShape = shapes[3];
    const s = ODD_POLYGON_SIDES[oddShape]!;
    const oddDots = pick(
      rng,
      [s - 2, s - 1, s + 1, s + 2].filter((n) => n >= 1 && n <= 6 && n !== s),
    );
    return {
      rest: shapes.slice(0, 3).map((shape, i) => ({
        shape,
        color: colors[i],
        rotation: 0,
        mirrored: false,
        dots: ODD_POLYGON_SIDES[shape]!,
      })),
      odd: { shape: oddShape, color: colors[3], rotation: 0, mirrored: false, dots: oddDots },
      variant: 'sides-dots',
    };
  }
  const oddShape = shapes[3];
  const wrongInner = pick(
    rng,
    POLYGONS.filter((p) => p !== oddShape),
  );
  return {
    rest: shapes.slice(0, 3).map((shape, i) => ({
      shape,
      color: colors[i],
      rotation: 0,
      mirrored: false,
      dots: 0,
      innerShape: shape,
    })),
    odd: { shape: oddShape, color: colors[3], rotation: 0, mirrored: false, dots: 0, innerShape: wrongInner },
    variant: 'inner-shape',
  };
}

function makeD5(rng: Rng): { odd: OddItem; rest: OddItem[]; variant: string } {
  const roll = rng();
  if (roll < 0.25) return makeDirectionOdd(rng, 5);
  const colors = shuffle(rng, COLORS);
  if (roll < 0.5) {
    const validPolygons = shuffle(rng, POLYGONS);
    const oddShape = pick(rng, validPolygons);
    const s = ODD_POLYGON_SIDES[oddShape]!;
    const oddDots = s === 3 ? 4 : s === 6 ? 5 : pick(rng, [s - 1, s + 1]);
    return {
      rest: validPolygons.map((shape, i) => ({
        shape,
        color: colors[i],
        rotation: 0,
        mirrored: false,
        dots: ODD_POLYGON_SIDES[shape]!,
      })),
      odd: { shape: oddShape, color: colors[4], rotation: 0, mirrored: false, dots: oddDots },
      variant: 'sides-dots',
    };
  }
  if (roll < 0.75) {
    const shapes = shuffle(rng, CLOSE_POLYGONS);
    const oddIdx = randInt(rng, 0, 4);
    const rest: OddItem[] = [];
    let odd: OddItem = { shape: shapes[0], color: colors[0], rotation: 0, mirrored: false, dots: 0 };
    shapes.forEach((shape, i) => {
      if (i === oddIdx) {
        odd = {
          shape,
          color: colors[i],
          rotation: 0,
          mirrored: false,
          dots: 0,
          innerShape: CLOSE_INNER_MISMATCH[shape],
        };
      } else {
        rest.push({ shape, color: colors[i], rotation: 0, mirrored: false, dots: 0, innerShape: shape });
      }
    });
    return { odd, rest, variant: 'inner-shape' };
  }
  const shape = pick(rng, ODD_CHIRAL_SHAPES);
  const baseMirrored = rng() < 0.5;
  const rots = shuffle(rng, ROTATIONS);
  return {
    rest: rots.map((rotation, i) => ({
      shape,
      color: colors[i],
      rotation,
      mirrored: baseMirrored,
      dots: 0,
    })),
    odd: {
      shape,
      color: colors[4],
      rotation: pick(rng, ROTATIONS),
      mirrored: !baseMirrored,
      dots: 0,
    },
    variant: 'mirror',
  };
}

const STRAIGHT_SHAPES: readonly ShapeKind[] = ['triangle', 'square', 'pentagon', 'hexagon', 'star'];
const NON_ROT_SHAPES: readonly ShapeKind[] = ['circle', 'square', 'star', 'diamond', 'pentagon', 'hexagon'];
const PAIR_ROT_SHAPES: readonly ShapeKind[] = ['arrow', 'triangle', 'stepArrow'];

function makeFillOdd(rng: Rng, d: number): { odd: OddItem; rest: OddItem[]; variant: string } {
  const count = d >= 5 ? 5 : 4;
  const mainHollow = rng() < 0.5;
  const colors = sample(rng, COLORS, count);
  if (d <= 2) {
    const shape = pick(rng, BASIC_SHAPES);
    return {
      rest: colors
        .slice(0, count - 1)
        .map((color) => ({ shape, color, rotation: 0, mirrored: false, dots: 0, hollow: mainHollow })),
      odd: { shape, color: colors[count - 1], rotation: 0, mirrored: false, dots: 0, hollow: !mainHollow },
      variant: 'fill',
    };
  }
  const shapes = sample(rng, STRAIGHT_SHAPES, count);
  return {
    rest: shapes.slice(0, count - 1).map((shape, i) => ({
      shape,
      color: colors[i],
      rotation: 0,
      mirrored: false,
      dots: 0,
      hollow: mainHollow,
    })),
    odd: {
      shape: shapes[count - 1],
      color: colors[count - 1],
      rotation: 0,
      mirrored: false,
      dots: 0,
      hollow: !mainHollow,
    },
    variant: 'fill',
  };
}

function generatePairRuleOdd(rng: Rng, d: number): Question {
  const count = d >= 5 ? 5 : 4;
  type PairRule = 'same-shape' | 'same-color' | 'same-dir';
  const rule: PairRule =
    d <= 2
      ? 'same-shape'
      : d === 3
        ? rng() < 0.5
          ? 'same-shape'
          : 'same-color'
        : d === 4
          ? rng() < 0.5
            ? 'same-color'
            : 'same-dir'
          : pick(rng, ['same-shape', 'same-color', 'same-dir'] as const);

  const rest: [Figure, Figure][] = [];
  let odd: [Figure, Figure];

  if (rule === 'same-shape') {
    const shapes = sample(rng, NON_ROT_SHAPES, count);
    const colorPairs = shuffle(rng, [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4],
      [4, 0],
    ] as const);
    for (let i = 0; i < count - 1; i++) {
      const [ci0, ci1] = colorPairs[i];
      rest.push([
        { shape: shapes[i], color: COLORS[ci0], rotation: 0 },
        { shape: shapes[i], color: COLORS[ci1], rotation: 0 },
      ]);
    }
    const [oci0, oci1] = colorPairs[count - 1];
    odd = [
      { shape: shapes[0], color: COLORS[oci0], rotation: 0 },
      { shape: shapes[count - 1], color: COLORS[oci1], rotation: 0 },
    ];
  } else if (rule === 'same-color') {
    const colors = shuffle(rng, COLORS);
    const shapePairs = shuffle(rng, [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4],
      [4, 5],
    ] as const);
    for (let i = 0; i < count - 1; i++) {
      const [si0, si1] = shapePairs[i];
      rest.push([
        { shape: NON_ROT_SHAPES[si0], color: colors[i], rotation: 0 },
        { shape: NON_ROT_SHAPES[si1], color: colors[i], rotation: 0 },
      ]);
    }
    const [osi0, osi1] = shapePairs[count - 1];
    odd = [
      { shape: NON_ROT_SHAPES[osi0], color: colors[0], rotation: 0 },
      { shape: NON_ROT_SHAPES[osi1], color: colors[count - 1], rotation: 0 },
    ];
  } else {
    const rots = shuffle(rng, ROTATIONS);
    const shapeCombos: [ShapeKind, ShapeKind][] = [
      [PAIR_ROT_SHAPES[0], PAIR_ROT_SHAPES[1]],
      [PAIR_ROT_SHAPES[1], PAIR_ROT_SHAPES[2]],
      [PAIR_ROT_SHAPES[2], PAIR_ROT_SHAPES[0]],
      [PAIR_ROT_SHAPES[0], PAIR_ROT_SHAPES[2]],
      [PAIR_ROT_SHAPES[1], PAIR_ROT_SHAPES[0]],
    ];
    const colorCombos = shuffle(rng, [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4],
      [4, 0],
    ] as const);
    for (let i = 0; i < count - 1; i++) {
      const [s0, s1] = shapeCombos[i];
      const [c0, c1] = colorCombos[i];
      const rot = rots[i % 4];
      rest.push([
        { shape: s0, color: COLORS[c0], rotation: rot },
        { shape: s1, color: COLORS[c1], rotation: rot },
      ]);
    }
    const [os0, os1] = shapeCombos[count - 1];
    const [oc0, oc1] = colorCombos[count - 1];
    const r0 = rots[0];
    const r1 = (((r0 + pick(rng, [90, 180, 270] as const)) % 360) as Rotation);
    odd = [
      { shape: os0, color: COLORS[oc0], rotation: r0 },
      { shape: os1, color: COLORS[oc1], rotation: r1 },
    ];
  }

  const options = shuffle(rng, [odd, ...rest]);
  return {
    id: `odd-${d}-${Math.floor(rng() * 1e9)}`,
    skill: 'odd',
    difficulty: d,
    prompt: PROMPT_ODD,
    stimulus: { type: 'odd' },
    options: options.map((figures) => ({ type: 'figures', figures })),
    answerIndex: options.indexOf(odd),
    variant: 'pair-rule',
  };
}

export function generateOdd(rng: Rng, d: number): Question {
  const roll = rng();
  const emojiProb = d === 3 ? 0.25 : 0.3;
  if (roll < emojiProb) return generateEmojiOdd(rng, d);
  if (roll < emojiProb + 0.16) {
    const { odd, rest, variant } = makeFillOdd(rng, d);
    return assembleOdd(rng, d, odd, rest, variant);
  }
  if (d >= 2 && roll < emojiProb + 0.32) {
    return generatePairRuleOdd(rng, d);
  }
  const { odd, rest, variant } =
    d <= 1 ? makeD1(rng) : d === 2 ? makeD2(rng) : d === 3 ? makeD3(rng) : d === 4 ? makeD4(rng) : makeD5(rng);
  return assembleOdd(rng, d, odd, rest, variant);
}
