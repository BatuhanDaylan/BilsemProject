import { assemble } from '../generators';
import { pick, randInt, sample, shuffle } from '../random';
import type { Choice, CipherEntry, ColorKey, Figure, Question, Rng, Rotation, ShapeKind } from '../types';

const SWAP_SHAPES: readonly ShapeKind[] = ['circle', 'square', 'triangle', 'star', 'diamond', 'pentagon', 'hexagon'];
const MULTI_SHAPES_ARROW: readonly ShapeKind[] = ['circle', 'square', 'triangle', 'star', 'diamond'];
const MULTI_SHAPES_COLOR: readonly ShapeKind[] = ['square', 'triangle', 'star', 'diamond', 'pentagon'];
const COLORS: readonly ColorKey[] = ['red', 'blue', 'green', 'orange', 'purple'];
const DIGITS = [1, 2, 3, 4, 5, 6, 7, 8, 9] as const;
const ROTATIONS: readonly Rotation[] = [0, 90, 180, 270];

// --- Yer değiştirme kodu (cipher:swap) --------------------------------------

// Tüm permütasyonlar tekil: [i] yeni konumda eski hangi elemanın geleceğini gösterir (to[i] = from[perm[i]]).
const PERMS_3_EASY: readonly (readonly number[])[] = [
  [2, 1, 0], // ilk ile son takas / ters çevir
  [2, 0, 1], // bir sağa kaydır
  [1, 2, 0], // bir sola kaydır
];

const PERMS_3_ALL: readonly (readonly number[])[] = [
  ...PERMS_3_EASY,
  [1, 0, 2], // ilk iki takas
  [0, 2, 1], // son iki takas
];

const PERMS_4_SINGLE: readonly (readonly number[])[] = [
  [3, 1, 2, 0], // ilk ile son takas
  [3, 2, 1, 0], // ters çevir
  [3, 0, 1, 2], // bir sağa kaydır
  [1, 2, 3, 0], // bir sola kaydır
  [1, 0, 3, 2], // ikili takas
  [0, 2, 1, 3], // ortadakiler takas
  [1, 0, 2, 3], // ilk iki takas
  [0, 1, 3, 2], // son iki takas
];

// İki adımlı kurallar (d4-5): hiçbiri birim permütasyon ya da tek adımlı kurallarla çakışmaz.
const PERMS_4_TWO_STEP: readonly (readonly number[])[] = [
  [0, 3, 1, 2], // sağa kaydır + ilk iki takas
  [2, 1, 3, 0], // sola kaydır + ilk iki takas
  [0, 3, 2, 1], // ters çevir + sağa kaydır
  [2, 1, 0, 3], // ters çevir + sola kaydır
  [3, 1, 0, 2], // ilk iki takas + sağa kaydır
  [2, 0, 1, 3], // son iki takas + sağa kaydır
  [0, 2, 3, 1], // ilk iki takas + sola kaydır
  [1, 3, 2, 0], // son iki takas + sola kaydır
  [2, 3, 0, 1], // iki kez sağa kaydır
  [2, 3, 1, 0], // ters çevir + ilk iki takas
  [3, 2, 0, 1], // ters çevir + son iki takas
];

function applyPerm<T>(items: readonly T[], perm: readonly number[]): T[] {
  return perm.map((idx) => items[idx]);
}

function makeDistinctFigures(rng: Rng, len: number, avoidFirstShape?: ShapeKind): Figure[] {
  let shapes = sample(rng, SWAP_SHAPES, len);
  if (avoidFirstShape && shapes[0] === avoidFirstShape) {
    shapes = [...shapes.slice(1), shapes[0]];
  }
  const colors = sample(rng, COLORS, len);
  return shapes.map((shape, i) => ({ shape, color: colors[i], rotation: 0 }));
}

export function generateCipherSwap(rng: Rng, d: number): Question {
  const len = d <= 2 ? 3 : 4;
  const rulePool =
    d <= 1 ? PERMS_3_EASY : d === 2 ? PERMS_3_ALL : d === 3 ? PERMS_4_SINGLE : PERMS_4_TWO_STEP;
  const distractorPool =
    len === 3 ? PERMS_3_ALL : d === 3 ? PERMS_4_SINGLE : [...PERMS_4_TWO_STEP, ...PERMS_4_SINGLE];

  const perm = pick(rng, rulePool);
  const permKey = (p: readonly number[]) => p.join(',');
  const targetKey = permKey(perm);

  const ex1From = makeDistinctFigures(rng, len);
  const examples: { from: Figure[]; to: Figure[] }[] = [{ from: ex1From, to: applyPerm(ex1From, perm) }];
  if (d >= 4) {
    const ex2From = makeDistinctFigures(rng, len, ex1From[0].shape);
    examples.push({ from: ex2From, to: applyPerm(ex2From, perm) });
  }

  const query = makeDistinctFigures(rng, len, examples[examples.length - 1].from[0].shape);
  const correct = applyPerm(query, perm);

  const otherPerms = shuffle(
    rng,
    distractorPool.filter((p) => permKey(p) !== targetKey),
  );
  const distPerms: (readonly number[])[] = [];
  const seen = new Set<string>([targetKey]);
  for (const cand of otherPerms) {
    if (distPerms.length >= 3) break;
    const k = permKey(cand);
    if (!seen.has(k)) {
      seen.add(k);
      distPerms.push(cand);
    }
  }
  const distractors = distPerms.map((p) => applyPerm(query, p));

  return assemble(
    rng,
    'cipher',
    d,
    'Aynı kural bu diziye uygulanırsa ne olur?',
    { type: 'cipherSwap', examples, query },
    correct,
    distractors,
    (figures) => ({ type: 'figures', figures }),
    'swap',
  );
}

// --- Çok aşamalı şifre (cipher:multi-step) ----------------------------------

const figKey = (f: Figure) => `${f.shape}:${f.color}:${f.rotation}`;
const seqKey = (figs: readonly Figure[]) => figs.map(figKey).join('|');

export function generateCipherMultiStep(rng: Rng, d: number): Question {
  const tableSize = d <= 2 ? 3 : 4;
  const queryLen = d <= 2 ? 2 : d <= 4 ? 3 : 4;
  const arrowMode = rng() < 0.5;
  const digits = sample(rng, DIGITS, tableSize);

  let step1: CipherEntry[];
  let step2: { digit: number; figure: Figure }[];

  if (arrowMode) {
    const shapes = sample(rng, MULTI_SHAPES_ARROW, tableSize);
    const colors = sample(rng, COLORS, tableSize);
    step1 = digits.map((digit, i) => ({
      figure: { shape: shapes[i], color: colors[i], rotation: 0 },
      digit,
    }));
    const rots = sample(rng, ROTATIONS, tableSize);
    const arrowColor: ColorKey = 'blue';
    const shuffledDigits = shuffle(rng, digits);
    step2 = shuffledDigits.map((digit, i) => ({
      digit,
      figure: { shape: 'arrow', color: arrowColor, rotation: rots[i] },
    }));
  } else {
    const targetColors = sample(rng, COLORS, tableSize);
    const neutralColor = COLORS.find((c) => !targetColors.includes(c)) ?? 'purple';
    const shapes = sample(rng, MULTI_SHAPES_COLOR, tableSize);
    step1 = digits.map((digit, i) => ({
      figure: { shape: shapes[i], color: neutralColor, rotation: 0 },
      digit,
    }));
    const shuffledDigits = shuffle(rng, digits);
    step2 = shuffledDigits.map((digit, i) => ({
      digit,
      figure: { shape: 'circle', color: targetColors[i], rotation: 0 },
    }));
  }

  const queryEntries = sample(rng, step1, queryLen);
  const query = queryEntries.map((e) => e.figure);
  const stage1Digits = queryEntries.map((e) => e.digit);
  const stage1Number = Number(stage1Digits.join(''));

  const digitToFig = new Map<number, Figure>(step2.map((e) => [e.digit, e.figure]));
  const correctFigs = stage1Digits.map((dig) => digitToFig.get(dig)!);

  // Çeldirici 1: yalnız birinci aşamada kalan (ara sayılar)
  const stage1Choice: Choice = { type: 'number', value: stage1Number };

  // Çeldirici 2: sırası bozulan (ters sıra veya bitişik takas)
  const reversedFigs = [...correctFigs].reverse();
  const wrongOrderChoice: Choice = { type: 'figures', figures: reversedFigs };

  // Çeldirici 3: bir sembolü yanlış eşleyen
  const allTargets = step2.map((e) => e.figure);
  const usedKeys = new Set<string>([seqKey(correctFigs), seqKey(reversedFigs)]);
  let wrongMapFigs: Figure[] | null = null;
  const replaceIdx = randInt(rng, 0, queryLen - 1);
  const idxOrder = [replaceIdx, ...Array.from({ length: queryLen }, (_, i) => i).filter((i) => i !== replaceIdx)];
  for (const idx of idxOrder) {
    const curKey = figKey(correctFigs[idx]);
    const alts = shuffle(
      rng,
      allTargets.filter((f) => figKey(f) !== curKey),
    );
    for (const alt of alts) {
      const cand = correctFigs.map((f, i) => (i === idx ? alt : f));
      if (!usedKeys.has(seqKey(cand))) {
        wrongMapFigs = cand;
        break;
      }
    }
    if (wrongMapFigs) break;
  }
  const wrongMapChoice: Choice = {
    type: 'figures',
    figures: wrongMapFigs ?? [allTargets[0], ...correctFigs.slice(1)],
  };

  const correctChoice: Choice = { type: 'figures', figures: correctFigs };

  return assemble(
    rng,
    'cipher',
    d,
    'İki tabloyu sırayla kullanarak şifrenin karşılığını bul.',
    { type: 'cipherMultiStep', step1, step2, query },
    correctChoice,
    [stage1Choice, wrongOrderChoice, wrongMapChoice],
    (c) => c,
    'multi-step',
  );
}
