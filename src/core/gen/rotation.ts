import { assemble } from '../generators';
import { allTransformKeys, mirror, randomPolyomino, rotate, shapeKey } from '../gridShapes';
import { pictureLook } from '../pictures';
import { pick, randInt, sample, shuffle } from '../random';
import type { ColorKey, EmojiItem, Grid, PathDir, Question, Rng, Rotation } from '../types';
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

// --- Zihinde öteleme (rotation:slide) ---------------------------------------

type RelCell = readonly [number, number];

const SLIDE_SHAPES: Record<2 | 3 | 4, readonly (readonly RelCell[])[]> = {
  2: [
    [
      [0, 0],
      [0, 1],
    ],
    [
      [0, 0],
      [1, 0],
    ],
  ],
  3: [
    [
      [0, 0],
      [1, 0],
      [1, 1],
    ],
    [
      [0, 1],
      [1, 0],
      [1, 1],
    ],
    [
      [0, 0],
      [0, 1],
      [1, 0],
    ],
    [
      [0, 0],
      [0, 1],
      [1, 1],
    ],
    [
      [0, 0],
      [0, 1],
      [0, 2],
    ],
    [
      [0, 0],
      [1, 0],
      [2, 0],
    ],
  ],
  4: [
    [
      [0, 0],
      [1, 0],
      [2, 0],
      [2, 1],
    ],
    [
      [0, 1],
      [1, 1],
      [2, 0],
      [2, 1],
    ],
    [
      [0, 0],
      [0, 1],
      [0, 2],
      [1, 1],
    ],
    [
      [0, 1],
      [1, 0],
      [1, 1],
      [1, 2],
    ],
    [
      [0, 0],
      [0, 1],
      [1, 1],
      [1, 2],
    ],
    [
      [0, 1],
      [0, 2],
      [1, 0],
      [1, 1],
    ],
    [
      [0, 0],
      [0, 1],
      [1, 0],
      [2, 0],
    ],
    [
      [0, 0],
      [1, 0],
      [1, 1],
      [1, 2],
    ],
  ],
};

const SLIDE_DELTA: Record<PathDir, readonly [number, number]> = {
  up: [-1, 0],
  right: [0, 1],
  down: [1, 0],
  left: [0, -1],
};

function normalizeRel(cells: readonly RelCell[]): RelCell[] {
  const minR = Math.min(...cells.map(([r]) => r));
  const minC = Math.min(...cells.map(([, c]) => c));
  return cells
    .map(([r, c]): RelCell => [r - minR, c - minC])
    .sort((a, b) => a[0] - b[0] || a[1] - b[1]);
}

function rotateRel90(cells: readonly RelCell[]): RelCell[] {
  return normalizeRel(cells.map(([r, c]): RelCell => [c, -r]));
}

function placeCells(size: number, cells: readonly RelCell[], r0: number, c0: number): number[] | null {
  const out: number[] = [];
  for (const [r, c] of cells) {
    const nr = r + r0;
    const nc = c + c0;
    if (nr < 0 || nr >= size || nc < 0 || nc >= size) return null;
    out.push(nr * size + nc);
  }
  return out.sort((a, b) => a - b);
}

function slidePathInBounds(size: number, startLit: readonly number[], arrows: readonly PathDir[]): number[] | null {
  let cells = startLit.map((idx): RelCell => [Math.floor(idx / size), idx % size]);
  for (const dir of arrows) {
    const [dr, dc] = SLIDE_DELTA[dir];
    const next: RelCell[] = [];
    for (const [r, c] of cells) {
      const nr = r + dr;
      const nc = c + dc;
      if (nr < 0 || nr >= size || nc < 0 || nc >= size) return null;
      next.push([nr, nc]);
    }
    cells = next;
  }
  return cells.map(([r, c]) => r * size + c).sort((a, b) => a - b);
}

const litKey = (lit: readonly number[]) => lit.join(',');

export function generateRotationSlide(rng: Rng, d: number): Question {
  const size = d <= 3 ? 4 : 5;
  const cellCount: 2 | 3 | 4 = d <= 1 ? 2 : d <= 3 ? 3 : 4;
  const arrowCount = d <= 1 ? 2 : d === 2 ? 2 : d === 3 ? 3 : d === 4 ? 4 : 5;
  const color = pick(rng, LETTER_COLORS);

  let chosenShape: readonly RelCell[] = SLIDE_SHAPES[cellCount][0];
  let startLit: number[] = [];
  let arrows: PathDir[] = [];
  let correctLit: number[] = [];
  let distractors: number[][] = [];

  const buildDistractors = (
    shape: readonly RelCell[],
    sLit: readonly number[],
    arr: readonly PathDir[],
    cLit: readonly number[],
  ): { list: number[][]; hasDirFlip: boolean; hasRotated: boolean } => {
    const seen = new Set<string>([litKey(cLit)]);
    const out: number[][] = [];
    const add = (lit: number[] | null): boolean => {
      if (!lit || out.length >= 3) return false;
      const k = litKey(lit);
      if (seen.has(k)) return false;
      seen.add(k);
      out.push(lit);
      return true;
    };

    // 1. Oku yanlış sayan (bir eksik veya bir fazla)
    const offByOneCands: (number[] | null)[] = [];
    if (arr.length >= 2) {
      offByOneCands.push(slidePathInBounds(size, sLit, arr.slice(0, -1)));
      offByOneCands.push(slidePathInBounds(size, sLit, arr.slice(1)));
    }
    const lastDir = arr[arr.length - 1];
    const firstDir = arr[0];
    offByOneCands.push(slidePathInBounds(size, sLit, [...arr, lastDir]));
    offByOneCands.push(slidePathInBounds(size, sLit, [...arr, firstDir]));
    for (const c of shuffle(rng, offByOneCands)) {
      if (add(c)) break;
    }

    // 2. Yönü karıştıran (sağ↔sol veya yukarı↔aşağı)
    const flipLR = (dir: PathDir): PathDir => (dir === 'left' ? 'right' : dir === 'right' ? 'left' : dir);
    const flipUD = (dir: PathDir): PathDir => (dir === 'up' ? 'down' : dir === 'down' ? 'up' : dir);
    const dirFlipCands: (number[] | null)[] = [
      slidePathInBounds(size, sLit, arr.map(flipLR)),
      slidePathInBounds(size, sLit, arr.map(flipUD)),
      slidePathInBounds(size, sLit, arr.map((x) => flipLR(flipUD(x)))),
      // Yalnız son oku ters yöne çevirme (kısmi yön karışıklığı)
      slidePathInBounds(size, sLit, [...arr.slice(0, -1), flipLR(flipUD(lastDir))]),
    ];
    let hasDirFlip = false;
    for (const c of shuffle(rng, dirFlipCands)) {
      if (add(c)) {
        hasDirFlip = true;
        break;
      }
    }

    // 3. Şekli döndürülmüş ama doğru konumda
    const cMinR = Math.min(...cLit.map((i) => Math.floor(i / size)));
    const cMinC = Math.min(...cLit.map((i) => i % size));
    let rotShape = shape;
    let hasRotated = false;
    const rotCands: number[][] = [];
    for (let k = 1; k <= 3; k++) {
      rotShape = rotateRel90(rotShape);
      const maxR = Math.max(...rotShape.map(([r]) => r));
      const maxC = Math.max(...rotShape.map(([, c]) => c));
      const ar = Math.min(cMinR, size - 1 - maxR);
      const ac = Math.min(cMinC, size - 1 - maxC);
      const placed = placeCells(size, rotShape, Math.max(0, ar), Math.max(0, ac));
      if (placed) rotCands.push(placed);
    }
    for (const c of shuffle(rng, rotCands)) {
      if (add(c)) {
        hasRotated = true;
        break;
      }
    }

    // Yedek doldurma: yakın kaydırmalar veya diğer döndürmeler
    for (const c of offByOneCands) add(c);
    for (const c of dirFlipCands) add(c);
    for (const c of rotCands) add(c);
    const shapeMaxR = Math.max(...shape.map(([r]) => r));
    const shapeMaxC = Math.max(...shape.map(([, c]) => c));
    for (let r0 = 0; r0 <= size - 1 - shapeMaxR && out.length < 3; r0++) {
      for (let c0 = 0; c0 <= size - 1 - shapeMaxC && out.length < 3; c0++) {
        add(placeCells(size, shape, r0, c0));
      }
    }

    return { list: out, hasDirFlip, hasRotated };
  };

  let found = false;
  for (let tries = 0; tries < 150; tries++) {
    const shape = pick(rng, SLIDE_SHAPES[cellCount]);
    const h = Math.max(...shape.map(([r]) => r)) + 1;
    const w = Math.max(...shape.map(([, c]) => c)) + 1;
    const maxR0 = size - h;
    const maxC0 = size - w;
    if (maxR0 < 0 || maxC0 < 0) continue;

    const r0 = randInt(rng, 0, maxR0);
    const c0 = randInt(rng, 0, maxC0);
    const sLit = placeCells(size, shape, r0, c0);
    if (!sLit) continue;

    const hDir: PathDir = rng() < 0.5 ? 'right' : 'left';
    const vDir: PathDir = rng() < 0.5 ? 'down' : 'up';
    const maxH = hDir === 'right' ? maxC0 - c0 : c0;
    const maxV = vDir === 'down' ? maxR0 - r0 : r0;

    // İki eksene de pay ver (d=1'de tek eksen de olabilir, d>=2'de mümkünse iki eksen)
    const minH = Math.max(d >= 2 ? 1 : 0, arrowCount - maxV);
    const hiH = Math.min(maxH, d >= 2 ? arrowCount - 1 : arrowCount);
    if (minH > hiH) continue;
    const hSteps = randInt(rng, minH, hiH);
    const vSteps = arrowCount - hSteps;
    if (vSteps < 0 || vSteps > maxV) continue;

    const arr: PathDir[] =
      rng() < 0.5
        ? [...Array<PathDir>(hSteps).fill(hDir), ...Array<PathDir>(vSteps).fill(vDir)]
        : [...Array<PathDir>(vSteps).fill(vDir), ...Array<PathDir>(hSteps).fill(hDir)];
    const cLit = slidePathInBounds(size, sLit, arr);
    if (!cLit || litKey(cLit) === litKey(sLit)) continue;

    const dist = buildDistractors(shape, sLit, arr, cLit);
    if (dist.list.length === 3 && dist.hasDirFlip && dist.hasRotated) {
      chosenShape = shape;
      startLit = sLit;
      arrows = arr;
      correctLit = cLit;
      distractors = dist.list;
      found = true;
      break;
    }
  }

  if (!found) {
    // Deterministik yedek: tüm zorluklarda ızgara içinde ve 3 farklı çeldiricili
    chosenShape =
      cellCount === 2
        ? [
            [0, 0],
            [0, 1],
          ]
        : cellCount === 3
          ? [
              [0, 0],
              [1, 0],
              [1, 1],
            ]
          : [
              [0, 0],
              [1, 0],
              [1, 1],
              [1, 2],
            ];
    const fb: Record<number, { r0: number; c0: number; arr: PathDir[] }> = {
      1: { r0: 1, c0: 0, arr: ['right', 'down'] },
      2: { r0: 1, c0: 0, arr: ['right', 'down'] },
      3: { r0: 1, c0: 0, arr: ['right', 'right', 'down'] },
      4: { r0: 1, c0: 0, arr: ['right', 'right', 'down', 'down'] },
      5: { r0: 0, c0: 0, arr: ['right', 'right', 'down', 'down', 'down'] },
    };
    const spec = fb[d] ?? fb[3];
    startLit = placeCells(size, chosenShape, spec.r0, spec.c0)!;
    arrows = spec.arr;
    correctLit = slidePathInBounds(size, startLit, arrows)!;
    distractors = buildDistractors(chosenShape, startLit, arrows, correctLit).list;
  }

  return assemble(
    rng,
    'rotation',
    d,
    'Şekil oklar kadar kayınca nereye gelir?',
    { type: 'rotationSlide', size, lit: startLit, color, arrows },
    correctLit,
    distractors,
    (lit) => ({ type: 'colorGrid', grid: { size, lit }, color }),
    'slide',
  );
}
