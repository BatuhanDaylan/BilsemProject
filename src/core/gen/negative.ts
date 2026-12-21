import { assemble } from '../generators';
import { mirror as mirrorH, randomPolyomino } from '../gridShapes';
import { pick, sample, shuffle } from '../random';
import type { ColorKey, CompletePiece, Grid, Question, Rng } from '../types';

/** Negatif Şekil: renk tersleme, kesilen parça ve ters renkli yarım. */
const SIZE = [3, 3, 4, 4, 5];
const COLORS: readonly ColorKey[] = ['red', 'blue', 'green', 'orange', 'purple'];
const key = (g: Grid) => `${g.size}:${[...g.lit].sort((a, b) => a - b).join(',')}`;
const sorted = (size: number, lit: number[]): Grid => ({ size, lit: [...lit].sort((a, b) => a - b) });

type Coord = readonly [number, number];

function normalizePiece(size: number, indices: readonly number[], color: ColorKey): CompletePiece {
  const coords: Coord[] = indices.map((i) => [Math.floor(i / size), i % size]);
  const minR = Math.min(...coords.map(([r]) => r));
  const maxR = Math.max(...coords.map(([r]) => r));
  const minC = Math.min(...coords.map(([, c]) => c));
  const maxC = Math.max(...coords.map(([, c]) => c));
  const rows = maxR - minR + 1;
  const cols = maxC - minC + 1;
  const cells = coords.map(([r, c]) => (r - minR) * cols + (c - minC)).sort((a, b) => a - b);
  return { rows, cols, cells, color };
}

function pieceKey(p: CompletePiece): string {
  const coords = p.cells.map((idx) => [Math.floor(idx / p.cols), idx % p.cols] as const);
  const minR = Math.min(...coords.map(([r]) => r));
  const minC = Math.min(...coords.map(([, c]) => c));
  return coords
    .map(([r, c]) => `${r - minR},${c - minC}`)
    .sort()
    .join(';');
}

function isConnectedIndices(size: number, indices: readonly number[]): boolean {
  if (indices.length <= 1) return indices.length === 1;
  const set = new Set(indices);
  const seen = new Set<number>([indices[0]]);
  const stack = [indices[0]];
  while (stack.length > 0) {
    const cur = stack.pop()!;
    const r = Math.floor(cur / size);
    const c = cur % size;
    for (const [nr, nc] of [
      [r - 1, c],
      [r + 1, c],
      [r, c - 1],
      [r, c + 1],
    ]) {
      if (nr >= 0 && nr < size && nc >= 0 && nc < size) {
        const idx = nr * size + nc;
        if (set.has(idx) && !seen.has(idx)) {
          seen.add(idx);
          stack.push(idx);
        }
      }
    }
  }
  return seen.size === indices.length;
}

function generateNegativeCutout(rng: Rng, d: number): Question {
  const size = d <= 1 ? 3 : d <= 3 ? 4 : 5;
  const count = [4, 4, 5, 6, 7][Math.max(0, Math.min(4, d - 1))];
  const color = pick(rng, COLORS);

  let cutout = randomPolyomino(rng, size, count).lit;
  for (let t = 0; t < 100; t++) {
    const g = randomPolyomino(rng, size, count);
    if (pieceKey(normalizePiece(size, g.lit, color)) !== pieceKey(normalizePiece(size, mirrorH(g).lit, color))) {
      cutout = g.lit;
      break;
    }
  }

  const correct = normalizePiece(size, cutout, color);
  const correctKey = pieceKey(correct);
  const cands: CompletePiece[] = [normalizePiece(size, mirrorH({ size, lit: cutout }).lit, color)];

  // Tek kare kaydırma / ekleme / çıkarma çeldiricileri
  const cutoutSet = new Set(cutout);
  for (const from of cutout) {
    const rest = cutout.filter((i) => i !== from);
    if (!isConnectedIndices(size, rest)) continue;
    if (rest.length >= 2) cands.push(normalizePiece(size, rest, color));
    for (const i of rest) {
      const r = Math.floor(i / size);
      const c = i % size;
      for (const [nr, nc] of [
        [r - 1, c],
        [r + 1, c],
        [r, c - 1],
        [r, c + 1],
      ]) {
        if (nr >= 0 && nr < size && nc >= 0 && nc < size) {
          const to = nr * size + nc;
          if (!cutoutSet.has(to)) {
            cands.push(normalizePiece(size, [...rest, to], color));
          }
        }
      }
    }
  }

  const distractors: CompletePiece[] = [];
  const seen = new Set<string>([correctKey]);
  const tryAdd = (p: CompletePiece) => {
    if (distractors.length >= 3) return;
    const k = pieceKey(p);
    if (seen.has(k)) return;
    seen.add(k);
    distractors.push(p);
  };
  shuffle(rng, cands).forEach(tryAdd);
  for (let t = 0; distractors.length < 3 && t < 100; t++) {
    tryAdd(normalizePiece(size, randomPolyomino(rng, size, count).lit, color));
  }
  // Deterministik yedek
  for (let len = 2; distractors.length < 3 && len <= size; len++) {
    tryAdd({ rows: 1, cols: len, cells: Array.from({ length: len }, (_, i) => i), color });
  }

  return assemble(
    rng,
    'negative',
    d,
    'Kareden kesilip çıkarılan parça hangisi?',
    { type: 'negativeCutout', size, cutout, color },
    correct,
    distractors,
    (piece) => ({ type: 'completePiece', piece }),
    'cutout',
  );
}

type HalfSide = 'left' | 'right' | 'top' | 'bottom';

export function inNegativeHalf(size: number, half: HalfSide, idx: number): boolean {
  const r = Math.floor(idx / size);
  const c = idx % size;
  const mid = size / 2;
  if (half === 'left') return c < mid;
  if (half === 'right') return c >= mid;
  if (half === 'top') return r < mid;
  return r >= mid;
}

export function invertHalfGrid(g: Grid, half: HalfSide): Grid {
  const litSet = new Set(g.lit);
  const out: number[] = [];
  for (let i = 0; i < g.size * g.size; i++) {
    const isLit = litSet.has(i);
    const inverted = inNegativeHalf(g.size, half, i) ? !isLit : isLit;
    if (inverted) out.push(i);
  }
  return { size: g.size, lit: out };
}

const OPPOSITE_HALF: Record<HalfSide, HalfSide> = {
  left: 'right',
  right: 'left',
  top: 'bottom',
  bottom: 'top',
};

const HALF_PROMPT: Record<HalfSide, string> = {
  left: 'Sol yarıdaki boyalı kutular boşalır, boşlar boyanır. Hangisi olur?',
  right: 'Sağ yarıdaki boyalı kutular boşalır, boşlar boyanır. Hangisi olur?',
  top: 'Üst yarıdaki boyalı kutular boşalır, boşlar boyanır. Hangisi olur?',
  bottom: 'Alt yarıdaki boyalı kutular boşalır, boşlar boyanır. Hangisi olur?',
};

function generateNegativeHalf(rng: Rng, d: number): Question {
  const size = d <= 4 ? 4 : 6;
  const half: HalfSide =
    d <= 2
      ? pick(rng, ['left', 'right'] as const)
      : d === 3
        ? pick(rng, ['top', 'bottom'] as const)
        : pick(rng, ['left', 'right', 'top', 'bottom'] as const);

  const all = Array.from({ length: size * size }, (_, i) => i);
  const halfCount = Math.round((size * size) / 2);
  const original = sorted(size, sample(rng, all, pick(rng, [halfCount - 1, halfCount, halfCount + 1])));

  const correct = invertHalfGrid(original, half);
  const fullInvert = sorted(
    size,
    all.filter((i) => !original.lit.includes(i)),
  );
  const wrongHalf = invertHalfGrid(original, OPPOSITE_HALF[half]);
  const toggle = (g: Grid, i: number) =>
    sorted(size, g.lit.includes(i) ? g.lit.filter((x) => x !== i) : [...g.lit, i]);

  const seen = new Set<string>([key(correct)]);
  const pool: Grid[] = [];
  const add = (g: Grid) => {
    if (pool.length < 3 && g.lit.length > 0 && !seen.has(key(g))) {
      seen.add(key(g));
      pool.push(g);
    }
  };
  add(fullInvert);
  add(wrongHalf);
  if (d <= 3) add(original);
  for (const i of sample(rng, all, all.length)) add(toggle(correct, i));

  return assemble(
    rng,
    'negative',
    d,
    HALF_PROMPT[half],
    { type: 'negativeHalf', grid: original, half },
    correct,
    pool,
    (grid) => ({ type: 'grid', grid }),
    'invert-half',
  );
}

export function generateNegative(rng: Rng, d: number): Question {
  const roll = rng();
  if (roll < 0.34) return generateNegativeCutout(rng, d);
  if (roll < 0.68) return generateNegativeHalf(rng, d);

  const size = SIZE[d - 1];
  const all = Array.from({ length: size * size }, (_, i) => i);
  const half = Math.round((size * size) / 2);
  const original = sorted(size, sample(rng, all, pick(rng, [half - 1, half, half + 1])));
  const invert = (g: Grid) => sorted(size, all.filter((i) => !g.lit.includes(i)));
  const toggle = (g: Grid, i: number) => sorted(size, g.lit.includes(i) ? g.lit.filter((x) => x !== i) : [...g.lit, i]);
  const flip = (g: Grid) => sorted(size, g.lit.map((i) => Math.floor(i / size) * size + (size - 1 - (i % size))));

  const correct = invert(original);
  const seen = new Set([key(correct)]);
  const pool: Grid[] = [];
  const add = (g: Grid) => {
    if (pool.length < 3 && g.lit.length && !seen.has(key(g))) {
      seen.add(key(g));
      pool.push(g);
    }
  };
  // Zorlukla çeldiriciler incelir: d1-2 aslı ve aynası; d3+ tek kutu hatalı terslerin ağırlığı artar.
  if (d <= 3) add(original);
  add(flip(correct));
  for (const i of sample(rng, all, all.length)) add(toggle(correct, i));
  return assemble(rng, 'negative', d, 'Boyalı kutular boşalır, boş kutular boyanır. Hangisi olur?',
    { type: 'negative', grid: original }, correct, pool, (grid) => ({ type: 'grid', grid }), 'invert-grid');
}
