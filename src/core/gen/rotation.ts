import { assemble } from '../generators';
import { allTransformKeys, mirror, randomPolyomino, rotate, shapeKey } from '../gridShapes';
import { pictureLook } from '../pictures';
import { pick, randInt, sample, shuffle } from '../random';
import type { ColorKey, EmojiItem, Grid, Question, Rng, Rotation } from '../types';
import { ASYMMETRIC_PICTURE_POOL, PICTURE_POOL } from './picturePool';

const LETTER_COLORS: readonly ColorKey[] = ['red', 'blue', 'green', 'orange', 'purple'];
// J ve L yok: aynadaki L, J'ye benziyor (iki okunuş).
const MIRROR_LETTERS = ['F', 'G', 'P', 'R', 'Z', 'N', 'S'] as const;
const ROTATIONS: readonly Rotation[] = [0, 90, 180, 270];

const shapeSize = (d: number) => (d <= 2 ? 3 : d <= 4 ? 4 : 5);
const shapeCount = (d: number) => [4, 4, 5, 6, 7][d - 1];

const fromCells = (size: number, cells: readonly (readonly [number, number])[]): Grid => ({
  size,
  lit: cells.map(([r, c]) => r * size + c).sort((a, b) => a - b),
});

/** 4 döndürmesi birbirinden farklı ve aynası hiçbir döndürmesiyle çakışmayan şekil. */
function isChiralAsymmetric(g: Grid): boolean {
  const rots = [0, 1, 2, 3].map((k) => shapeKey(rotate(g, k)));
  if (new Set(rots).size !== 4) return false;
  const rotSet = new Set(rots);
  return [0, 1, 2, 3].every((k) => !rotSet.has(shapeKey(rotate(mirror(g), k))));
}

const FALLBACK_SHAPES: readonly (readonly (readonly [number, number])[])[] = [
  [
    [0, 0],
    [1, 0],
    [2, 0],
    [2, 1],
  ],
  [
    [0, 0],
    [1, 0],
    [2, 0],
    [0, 1],
    [1, 1],
  ],
  [
    [0, 0],
    [1, 0],
    [1, 1],
    [2, 1],
    [2, 2],
  ],
];

function pickChiralAsymmetric(rng: Rng, size: number, count: number, excludeKeys?: ReadonlySet<string>): Grid {
  for (let tries = 0; tries < 200; tries++) {
    const p = randomPolyomino(rng, size, count);
    if (!isChiralAsymmetric(p)) continue;
    if (excludeKeys && excludeKeys.has(shapeKey(p))) continue;
    return p;
  }
  for (const cells of FALLBACK_SHAPES) {
    const g = fromCells(size, cells);
    if (isChiralAsymmetric(g) && (!excludeKeys || !excludeKeys.has(shapeKey(g)))) return g;
  }
  return fromCells(size, FALLBACK_SHAPES[0]);
}

export function generateRotationOddMirror(rng: Rng, d: number): Question {
  const size = shapeSize(d);
  const count = shapeCount(d);
  const p = pickChiralAsymmetric(rng, size, count);
  const rotIndices = sample(rng, [0, 1, 2, 3] as const, 3);
  const distractors = rotIndices.map((k) => rotate(p, k));
  const correct = rotate(mirror(p), randInt(rng, 0, 3));

  return assemble(
    rng,
    'rotation',
    d,
    'Hangisi diğerlerinden farklı?',
    { type: 'odd' },
    correct,
    distractors,
    (grid) => ({ type: 'grid', grid }),
    'odd-mirror',
  );
}

export function generateRotationSequence(rng: Rng, d: number): Question {
  const size = shapeSize(d);
  const count = shapeCount(d);
  const p = pickChiralAsymmetric(rng, size, count);
  const dir = d <= 2 ? 1 : pick(rng, [1, 3] as const);

  const g0 = p;
  const g1 = rotate(p, dir);
  const g2 = rotate(p, dir * 2);
  const correct = rotate(p, dir * 3);

  const distractors: Grid[] =
    d >= 3 && rng() < 0.5
      ? [g1, g0, rotate(mirror(p), randInt(rng, 0, 3))]
      : shuffle(rng, [g0, g1, g2]);

  return assemble(
    rng,
    'rotation',
    d,
    'Soru işaretinin yerine hangi şekil gelmeli?',
    { type: 'gridSequence', items: [g0, g1, g2, null] },
    correct,
    distractors,
    (grid) => ({ type: 'grid', grid }),
    'rotate-sequence',
  );
}

export function generateRotationSameTurn(rng: Rng, d: number): Question {
  const size = shapeSize(d);
  const count = shapeCount(d);
  const a = pickChiralAsymmetric(rng, size, count);
  const c = pickChiralAsymmetric(rng, size, count, allTransformKeys(a));
  const delta = d <= 2 ? pick(rng, [1, 2] as const) : pick(rng, [1, 2, 3] as const);

  const b = rotate(a, delta);
  const correct = rotate(c, delta);
  const otherRots = [1, 2, 3].map((k) => rotate(c, (delta + k) % 4));
  const distractors =
    d >= 4 && rng() < 0.5 ? [otherRots[0], otherRots[1], rotate(mirror(c), delta)] : otherRots;

  return assemble(
    rng,
    'rotation',
    d,
    'Birinci şekil nasıl döndüyse ikinci şekli de aynı şekilde döndür. Hangisi olur?',
    { type: 'gridAnalogy', a, b, c },
    correct,
    distractors,
    (grid) => ({ type: 'grid', grid }),
    'same-turn',
  );
}

export function generateRotationMirrorLetter(rng: Rng, d: number): Question {
  const color = pick(rng, LETTER_COLORS);
  const letters = sample(rng, MIRROR_LETTERS, 4);
  const rotPool: readonly Rotation[] = d <= 1 ? [0, 90, 270] : ROTATIONS;

  const mk = (letter: string, mirrored: boolean) => ({
    letter,
    rotation: pick(rng, rotPool),
    mirrored,
    color,
  });

  const correct = mk(letters[0], true);
  const distractors = [mk(letters[1], false), mk(letters[2], false), mk(letters[3], false)];

  return assemble(
    rng,
    'rotation',
    d,
    'Hangi harf ters (aynada gibi) duruyor?',
    { type: 'odd' },
    correct,
    distractors,
    (item) => ({ type: 'rotatedLetter', ...item }),
    'mirror-letter',
  );
}

export function generateRotationWheel(rng: Rng, d: number): Question {
  const sliceCount = d <= 2 ? 6 : 8;
  const slices = sample(rng, PICTURE_POOL, sliceCount);
  const direction: 'cw' | 'ccw' = d <= 1 ? 'cw' : rng() < 0.5 ? 'cw' : 'ccw';
  const stepPool =
    d <= 1 ? [1, 2] : d === 2 ? [1, 2, 4] : d === 3 ? [1, 2, 3] : d === 4 ? [2, 3, 5] : [3, 5, 6];
  const steps = pick(rng, stepPool);

  // Çark saat yönünde dönünce sabit üst işaretin altına solundaki (saat yönü tersindeki) dilim gelir.
  const correctIdx =
    direction === 'cw' ? (sliceCount - (steps % sliceCount)) % sliceCount : steps % sliceCount;
  const oppositeIdx =
    direction === 'cw' ? steps % sliceCount : (sliceCount - (steps % sliceCount)) % sliceCount;

  const preferredIndices = [
    oppositeIdx,
    (correctIdx + 1) % sliceCount,
    (correctIdx - 1 + sliceCount) % sliceCount,
    0,
    ...Array.from({ length: sliceCount }, (_, i) => i),
  ];
  const distIndices: number[] = [];
  const seen = new Set<number>([correctIdx]);
  for (const idx of preferredIndices) {
    if (distIndices.length >= 3) break;
    if (!seen.has(idx)) {
      seen.add(idx);
      distIndices.push(idx);
    }
  }

  return assemble(
    rng,
    'rotation',
    d,
    `Çark ok yönünde ${steps} adım dönünce kırmızı işaretin altına hangisi gelir?`,
    { type: 'rotationWheel', slices, direction, steps },
    slices[correctIdx],
    distIndices.map((i) => slices[i]),
    (item) => ({ type: 'emoji', item }),
    'wheel',
  );
}

const shiftItems = (arr: readonly EmojiItem[], k: number): EmojiItem[] => {
  const n = arr.length;
  const off = ((k % n) + n) % n;
  return [...arr.slice(off), ...arr.slice(0, off)];
};

const trayKey = (arr: readonly EmojiItem[]) => arr.map(pictureLook).join('|');

function isCyclicRotation(base: readonly EmojiItem[], cand: readonly EmojiItem[]): boolean {
  if (base.length !== cand.length) return false;
  const n = base.length;
  const bLooks = base.map(pictureLook);
  const cLooks = cand.map(pictureLook);
  for (let off = 0; off < n; off++) {
    if (bLooks.every((x, i) => x === cLooks[(i + off) % n])) return true;
  }
  return false;
}

export function generateRotationTray(rng: Rng, d: number): Question {
  const n = d <= 2 ? 4 : d <= 4 ? 5 : 6;
  const items = sample(rng, PICTURE_POOL, n);
  const correct = shiftItems(items, randInt(rng, 1, n - 1));

  const reversed = [...items].reverse();
  const swapAt = (arr: readonly EmojiItem[], a: number, b: number): EmojiItem[] => {
    const next = [...arr];
    [next[a], next[b]] = [next[b], next[a]];
    return next;
  };

  const rawCandidates: EmojiItem[][] = [
    shiftItems(reversed, randInt(rng, 0, n - 1)),
    shiftItems(swapAt(items, 0, 1), randInt(rng, 0, n - 1)),
    shiftItems(swapAt(items, 1, 2), randInt(rng, 0, n - 1)),
    shiftItems(swapAt(items, 0, 2), randInt(rng, 0, n - 1)),
    shiftItems(swapAt(reversed, 0, 1), randInt(rng, 0, n - 1)),
    reversed,
    swapAt(items, 0, 1),
    swapAt(items, 1, 2),
  ];

  const distractors: EmojiItem[][] = [];
  const seen = new Set<string>([trayKey(correct)]);
  for (const cand of rawCandidates) {
    if (distractors.length >= 3) break;
    const k = trayKey(cand);
    if (seen.has(k) || isCyclicRotation(items, cand)) continue;
    seen.add(k);
    distractors.push(cand);
  }

  return assemble(
    rng,
    'rotation',
    d,
    'Tepsi çevrilirse hangisi gibi görünür?',
    { type: 'rotationTray', items },
    correct,
    distractors,
    (trayItems) => ({ type: 'tray', items: trayItems }),
    'tray',
  );
}

export function generateRotationObject(rng: Rng, d: number): Question {
  const item = pick(rng, ASYMMETRIC_PICTURE_POOL);
  const correctRot = pick(rng, [90, 180, 270] as const);
  const correct = { item, rotation: correctRot as Rotation, flipX: false, flipY: false };
  const distractorRots = sample(rng, ROTATIONS, 3);
  const distractors = distractorRots.map((rotation) => ({
    item,
    rotation,
    flipX: true,
    flipY: false,
  }));

  return assemble(
    rng,
    'rotation',
    d,
    'Bu resmin çevrilmiş hali hangisidir?',
    { type: 'objectTransform', item },
    correct,
    distractors,
    (v) => ({ type: 'transformedEmoji', ...v }),
    'object',
  );
}
