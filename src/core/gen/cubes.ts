import { pick, randInt, shuffle } from '../random';
import type { Choice, Question, Rng } from '../types';

const ASK_CUBES = 'Kaç küp var?';

type CubeSpec = {
  rows: number;
  cols: number;
  maxH: number;
  minSum: number;
  maxSum: number;
  minCols: number;
  minDistinctPos: number;
  requireMax: boolean;
  fallback: number[][];
};

const SPECS: Record<number, CubeSpec> = {
  1: {
    rows: 2,
    cols: 2,
    maxH: 2,
    minSum: 3,
    maxSum: 6,
    minCols: 3,
    minDistinctPos: 1,
    requireMax: false,
    fallback: [
      [2, 1],
      [1, 0],
    ],
  },
  2: {
    rows: 2,
    cols: 2,
    maxH: 3,
    minSum: 6,
    maxSum: 9,
    minCols: 4,
    minDistinctPos: 2,
    requireMax: false,
    fallback: [
      [3, 2],
      [2, 1],
    ],
  },
  3: {
    rows: 3,
    cols: 3,
    maxH: 2,
    minSum: 7,
    maxSum: 11,
    minCols: 5,
    minDistinctPos: 2,
    requireMax: true,
    fallback: [
      [2, 2, 1],
      [2, 1, 0],
      [1, 0, 0],
    ],
  },
  4: {
    rows: 3,
    cols: 3,
    maxH: 3,
    minSum: 10,
    maxSum: 15,
    minCols: 6,
    minDistinctPos: 2,
    requireMax: true,
    fallback: [
      [3, 2, 1],
      [2, 2, 1],
      [1, 1, 0],
    ],
  },
  5: {
    rows: 3,
    cols: 3,
    maxH: 3,
    minSum: 13,
    maxSum: 20,
    minCols: 7,
    minDistinctPos: 3,
    requireMax: true,
    fallback: [
      [3, 3, 2],
      [3, 2, 1],
      [2, 1, 1],
    ],
  },
};

function sumMap(h: number[][]): number {
  return h.reduce((acc, row) => acc + row.reduce((s, v) => s + v, 0), 0);
}

function countVisibleCubes(h: number[][]): number {
  const rows = h.length;
  const cols = h[0].length;
  let visible = 0;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      for (let z = 0; z < h[r][c]; z++) {
        const topFree = z === h[r][c] - 1;
        const frontRowFree = r === rows - 1 || z >= h[r + 1][c];
        const frontColFree = c === cols - 1 || z >= h[r][c + 1];
        if (topFree || frontRowFree || frontColFree) visible++;
      }
    }
  }
  return visible;
}

function sampleHeights(rng: Rng, spec: CubeSpec): number[][] {
  for (let tries = 0; tries < 200; tries++) {
    const h: number[][] = Array.from({ length: spec.rows }, () => new Array(spec.cols).fill(0));
    for (let r = 0; r < spec.rows; r++) {
      for (let c = 0; c < spec.cols; c++) {
        const upLimit = r > 0 ? h[r - 1][c] : spec.maxH;
        const leftLimit = c > 0 ? h[r][c - 1] : spec.maxH;
        const upper = Math.min(spec.maxH, upLimit, leftLimit);
        const isEdge = (r === spec.rows - 1 && c === 0) || (r === 0 && c === spec.cols - 1);
        const lower = r === 0 && c === 0 ? 1 : isEdge && upper >= 1 ? 1 : 0;
        h[r][c] = lower <= upper ? randInt(rng, lower, upper) : upper;
      }
    }

    if (h[spec.rows - 1][0] < 1 || h[0][spec.cols - 1] < 1) continue;
    const total = sumMap(h);
    if (total < spec.minSum || total > spec.maxSum) continue;
    const pos = h.flat().filter((v) => v > 0);
    if (pos.length < spec.minCols) continue;
    if (new Set(pos).size < spec.minDistinctPos) continue;
    if (spec.requireMax && Math.max(...pos) < spec.maxH) continue;
    return h;
  }

  return spec.fallback.map((row) => [...row]);
}

function pickDistractors(rng: Rng, total: number, visible: number, d: number): number[] {
  const minStart = Math.max(1, total - 3);
  const maxStart = total;
  const starts: number[] = [];
  for (let s = minStart; s <= maxStart; s++) starts.push(s);

  const trapStarts = starts.filter((s) => visible >= s && visible <= s + 3);
  const start =
    d >= 3 && visible < total && trapStarts.length > 0 && rng() < 0.6 ? pick(rng, trapStarts) : pick(rng, starts);

  return [start, start + 1, start + 2, start + 3].filter((v) => v !== total);
}

/** Kuşbakışı da aynı yapıları kullanır: izleyiciden uzaklaştıkça yükseklik azalmaz, her üst yüz görünür. */
export function sampleCubeHeights(rng: Rng, level: number): number[][] {
  return sampleHeights(rng, SPECS[Math.max(1, Math.min(5, Math.round(level)))]);
}

export function generateCubes(rng: Rng, d: number): Question {
  const level = Math.max(1, Math.min(5, Math.round(d)));
  const spec = SPECS[level];
  const heights = sampleHeights(rng, spec);
  const total = sumMap(heights);
  const visible = countVisibleCubes(heights);
  const distractors = pickDistractors(rng, total, visible, level);
  const options = shuffle(rng, [total, ...distractors]);

  return {
    id: `cubes-${level}-${Math.floor(rng() * 1e9)}`,
    skill: 'cubes',
    difficulty: level,
    prompt: ASK_CUBES,
    stimulus: { type: 'cubes', heights },
    options: options.map((value): Choice => ({ type: 'number', value })),
    answerIndex: options.indexOf(total),
    variant: 'stack-count',
  };
}
