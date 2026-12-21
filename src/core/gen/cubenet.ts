import { assemble } from '../generators';
import { generateNetToCube, generateRollingCube } from './cube3d';
import { pick, randInt, sample, shuffle } from '../random';
import type {
  CubeFaceColor,
  CubeFaceSymbol,
  CubeNetCell,
  CubeNetFace,
  Grid,
  Question,
  Rng,
} from '../types';

type Coord = readonly [number, number];
type Poly6 = readonly Coord[];

const PROMPT_VALID_NET = 'Hangisi katlanınca küp olur?';
const PROMPT_OPPOSITE = 'Katlanınca ★ (yıldızlı) yüzün karşısına hangisi gelir?';

const FACE_COLORS: readonly CubeFaceColor[] = ['red', 'blue', 'green', 'orange', 'purple', 'gray'];
const FACE_SYMBOLS: readonly CubeFaceSymbol[] = ['star', 'circle', 'triangle', 'square', 'plus', 'heart'];

/** 11 geçerli küp açınımı: 0-5 (1-4-1), 6-8 (2-3-1), 9 (2-2-2 merdiven), 10 (3-3 kayık). */
export const VALID_NETS: readonly Poly6[] = [
  // 1-4-1 ailesi (6 açınım)
  [[0, 1], [1, 0], [1, 1], [1, 2], [1, 3], [2, 1]],
  [[0, 0], [1, 0], [1, 1], [1, 2], [1, 3], [2, 0]],
  [[0, 0], [1, 0], [1, 1], [1, 2], [1, 3], [2, 1]],
  [[0, 0], [1, 0], [1, 1], [1, 2], [1, 3], [2, 2]],
  [[0, 0], [1, 0], [1, 1], [1, 2], [1, 3], [2, 3]],
  [[0, 1], [1, 0], [1, 1], [1, 2], [1, 3], [2, 2]],
  // 2-3-1 ailesi (3 açınım)
  [[0, 0], [0, 1], [1, 1], [1, 2], [1, 3], [2, 1]],
  [[0, 0], [0, 1], [1, 1], [1, 2], [1, 3], [2, 2]],
  [[0, 0], [0, 1], [1, 1], [1, 2], [1, 3], [2, 3]],
  // 2-2-2 merdiven
  [[0, 0], [0, 1], [1, 1], [1, 2], [2, 2], [2, 3]],
  // 3-3 kayık sıra
  [[0, 0], [0, 1], [0, 2], [1, 2], [1, 3], [1, 4]],
];

const NETS_CLASSIC = VALID_NETS.slice(0, 6);
const NETS_FAMILIAR = VALID_NETS.slice(0, 9);
const NETS_UNUSUAL = VALID_NETS.slice(6);

/** d1: bariz geçersiz 6 karelik şekiller (düz 6'lı, 2×3 blok, 5+1, 2×2+kuyruk). */
export const INVALID_OBVIOUS: readonly Poly6[] = [
  [[0, 0], [0, 1], [0, 2], [0, 3], [0, 4], [0, 5]], // düz 6'lı sıra
  [[0, 0], [0, 1], [0, 2], [1, 0], [1, 1], [1, 2]], // 2×3 dikdörtgen blok
  [[0, 0], [1, 0], [1, 1], [1, 2], [1, 3], [1, 4]], // 5+1 L
  [[0, 2], [1, 0], [1, 1], [1, 2], [1, 3], [1, 4]], // 5+1 T
  [[0, 0], [0, 1], [1, 0], [1, 1], [1, 2], [1, 3]], // 2×2 + 2 düz kuyruk
  [[0, 0], [0, 1], [1, 0], [1, 1], [2, 1], [2, 2]], // 2×2 + basamak
];

/** d2: orta zorlukta geçersizler (4'lü sıra + aynı tarafta iki, yanlış T, büyük L vb.). */
export const INVALID_MEDIUM: readonly Poly6[] = [
  [[0, 1], [0, 2], [1, 0], [1, 1], [1, 2], [1, 3]], // 4'lü + ortada yan yana iki
  [[0, 0], [0, 2], [1, 0], [1, 1], [1, 2], [1, 3]], // 4'lü + aynı tarafta aralıklı iki
  [[0, 0], [0, 3], [1, 0], [1, 1], [1, 2], [1, 3]], // 4'lü + iki uçta aynı tarafta (U)
  [[0, 1], [1, 1], [2, 0], [2, 1], [2, 2], [2, 3]], // yanlış T (tek tarafta 2'li sap)
  [[0, 0], [1, 0], [2, 0], [2, 1], [2, 2], [2, 3]], // büyük L
  [[0, 1], [1, 0], [1, 1], [1, 2], [2, 1], [2, 2]], // 2×2 + iki çıkıntı
  [[0, 1], [1, 0], [1, 1], [1, 2], [1, 3], [1, 4]], // 5+1 (2. karede çıkıntı)
];

/** d3: geçerli açınıma benzeyen geçersizler (2×2 blok ve 5'li sıra içermez). */
export const INVALID_TRICKY: readonly Poly6[] = [
  [[0, 0], [0, 2], [1, 0], [1, 1], [1, 2], [1, 3]], // 4'lü + aynı tarafta 0 ve 2
  [[0, 0], [0, 3], [1, 0], [1, 1], [1, 2], [1, 3]], // 4'lü + aynı tarafta 0 ve 3 (U)
  [[0, 1], [1, 1], [2, 0], [2, 1], [2, 2], [2, 3]], // yanlış T
  [[0, 0], [1, 0], [2, 0], [2, 1], [2, 2], [2, 3]], // büyük L
  [[0, 1], [1, 0], [1, 1], [2, 1], [2, 2], [2, 3]], // T+L çakışan
  [[0, 0], [0, 1], [0, 2], [1, 0], [1, 2], [2, 0]], // C-kanca
  [[0, 1], [1, 0], [1, 1], [1, 2], [2, 0], [2, 2]], // H + üst çıkıntı
  [[0, 0], [0, 1], [1, 1], [2, 0], [2, 1], [2, 2]], // çift sol + alt sağ
  [[0, 0], [0, 1], [1, 1], [2, 0], [2, 1], [3, 0]], // S-kıvrım
];

export function transformPoly(poly: Poly6, rot: number, flip: boolean): [number, number][] {
  let pts: [number, number][] = poly.map(([r, c]) => [r, flip ? -c : c]);
  for (let k = 0; k < rot; k++) {
    pts = pts.map(([r, c]) => [c, -r]);
  }
  const minR = Math.min(...pts.map(([r]) => r));
  const minC = Math.min(...pts.map(([, c]) => c));
  return pts
    .map(([r, c]): [number, number] => [r - minR, c - minC])
    .sort((a, b) => a[0] - b[0] || a[1] - b[1]);
}

function spanOf(pts: readonly [number, number][]): { rows: number; cols: number } {
  const rows = Math.max(...pts.map(([r]) => r)) + 1;
  const cols = Math.max(...pts.map(([, c]) => c)) + 1;
  return { rows, cols };
}

function toCenteredGrid(pts: readonly [number, number][], size: number): Grid {
  const { rows, cols } = spanOf(pts);
  const offR = Math.floor((size - rows) / 2);
  const offC = Math.floor((size - cols) / 2);
  const lit = pts.map(([r, c]) => (r + offR) * size + (c + offC)).sort((a, b) => a - b);
  return { size, lit };
}

type Die = { b: number; t: number; n: number; s: number; e: number; w: number };

function rollDie(d: Die, dr: number, dc: number): Die {
  if (dc === 1) return { b: d.e, t: d.w, e: d.t, w: d.b, n: d.n, s: d.s };
  if (dc === -1) return { b: d.w, t: d.e, w: d.t, e: d.b, n: d.n, s: d.s };
  if (dr === 1) return { b: d.s, t: d.n, n: d.b, s: d.t, e: d.e, w: d.w };
  return { b: d.n, t: d.s, s: d.b, n: d.t, e: d.e, w: d.w };
}

/** Açınımdaki her kareye küp yüzü numarası (0-5, karşı yüzler f ^ 1) atar. */
function assignCubeFaces(coords: readonly [number, number][]): number[] {
  const indexByCoord = new Map<string, number>();
  coords.forEach(([r, c], i) => indexByCoord.set(`${r},${c}`, i));

  const faceOf = new Array<number>(coords.length).fill(-1);
  const init: Die = { b: 0, t: 1, n: 2, s: 3, e: 4, w: 5 };
  faceOf[0] = init.b;
  const queue: { idx: number; die: Die }[] = [{ idx: 0, die: init }];

  const dirs: readonly [number, number][] = [
    [-1, 0],
    [1, 0],
    [0, -1],
    [0, 1],
  ];

  for (let head = 0; head < queue.length; head++) {
    const { idx, die } = queue[head];
    const [r, c] = coords[idx];
    for (const [dr, dc] of dirs) {
      const nb = indexByCoord.get(`${r + dr},${c + dc}`);
      if (nb === undefined || faceOf[nb] !== -1) continue;
      const nextDie = rollDie(die, dr, dc);
      faceOf[nb] = nextDie.b;
      queue.push({ idx: nb, die: nextDie });
    }
  }
  return faceOf;
}

function generateValidNet(rng: Rng, d: number): Question {
  const validPool = d <= 1 ? NETS_CLASSIC : d === 2 ? NETS_FAMILIAR : VALID_NETS;
  const validBase = pick(rng, validPool);

  let invalidBases: Poly6[];
  if (d <= 1) {
    // d1'de en az bir tane çok bariz (düz 6'lı sıra veya 2×3 blok) çeldirici bulunsun.
    const anchorIdx = randInt(rng, 0, 1);
    const rest = INVALID_OBVIOUS.filter((_, i) => i !== anchorIdx);
    invalidBases = [INVALID_OBVIOUS[anchorIdx], ...sample(rng, rest, 2)];
  } else if (d === 2) {
    invalidBases = sample(rng, INVALID_MEDIUM, 3);
  } else {
    invalidBases = sample(rng, INVALID_TRICKY, 3);
  }

  const allTransformed = [validBase, ...invalidBases].map((poly) =>
    transformPoly(poly, randInt(rng, 0, 3), rng() < 0.5),
  );
  const maxSpan = Math.max(...allTransformed.map((pts) => Math.max(spanOf(pts).rows, spanOf(pts).cols)));
  const gridSize = Math.max(4, maxSpan);

  const grids = allTransformed.map((pts) => toCenteredGrid(pts, gridSize));
  const [correct, ...distractors] = grids;

  return assemble(
    rng,
    'cubenet',
    d,
    PROMPT_VALID_NET,
    { type: 'cubeNet', mode: 'valid' },
    correct,
    distractors,
    (grid) => ({ type: 'grid', grid }),
    'valid-net',
  );
}

function generateOpposite(rng: Rng, d: number): Question {
  const pool = d <= 3 ? NETS_CLASSIC : d === 4 ? NETS_FAMILIAR : NETS_UNUSUAL;
  const base = pick(rng, pool);
  const coords = transformPoly(base, randInt(rng, 0, 3), rng() < 0.5);

  const colors = shuffle(rng, FACE_COLORS);
  const symbols = shuffle(rng, FACE_SYMBOLS);
  const cells: CubeNetCell[] = coords.map(([row, col], i) => ({
    row,
    col,
    face: { color: colors[i], symbol: symbols[i] },
  }));

  const targetIndex = cells.findIndex((c) => c.face.symbol === 'star');
  const faceOf = assignCubeFaces(coords);
  const oppositeFaceId = faceOf[targetIndex] ^ 1;
  const oppositeIndex = faceOf.indexOf(oppositeFaceId);

  const correct: CubeNetFace = cells[oppositeIndex].face;
  const adjacentFaces = cells
    .filter((_, i) => i !== targetIndex && i !== oppositeIndex)
    .map((c) => c.face);
  const distractors = sample(rng, adjacentFaces, 3);

  return assemble(
    rng,
    'cubenet',
    d,
    PROMPT_OPPOSITE,
    { type: 'cubeNet', mode: 'opposite', cells, targetIndex },
    correct,
    distractors,
    (face) => ({ type: 'cubeFace', face }),
    'opposite',
  );
}

/** Küp Açınımı: d1-3 geçerli açınım, d2-5 yuvarlanan küp, d3-5 karşı yüz ve açınımdan küpe. */
export function generateCubenet(rng: Rng, d: number): Question {
  const level = Math.max(1, Math.min(5, Math.round(d)));
  const roll = rng();
  if (level >= 2 && roll < 0.3) return generateRollingCube(rng, level);
  if (level >= 3 && roll < 0.6) return generateNetToCube(rng, level);
  if (level <= 2) return generateValidNet(rng, level);
  if (level === 3) return rng() < 0.5 ? generateValidNet(rng, level) : generateOpposite(rng, level);
  return generateOpposite(rng, level);
}
