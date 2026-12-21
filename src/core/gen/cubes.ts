import { pick, randInt, shuffle } from '../random';
import { assemble } from '../generators';
import type { Choice, ColorKey, Question, Rng } from '../types';
import { cubeKey, cubesOf, fullyReadable, visibleParts } from './cubeSight';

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

const numberOption = (value: number): Choice => ({ type: 'number', value });

/** Doğru sayıya en yakın 3 yanlış sayı; `traps` (bilinen yanılgılar) önce gelir. */
function nearNumbers(rng: Rng, correct: number, min: number, traps: number[] = []): number[] {
  const near = [1, -1, 2, -2, 3, 4].map((k) => correct + k);
  const all = [...new Set([...traps, ...shuffle(rng, near.slice(0, 4)), ...near])];
  return all.filter((v) => v !== correct && v >= min).slice(0, 3);
}

/** Görünmeyen küpler: arkada kalan ama üsttekileri taşıdığı için var olduğu kesin küpler. */
function hiddenCubes(rng: Rng, level: number): Question {
  const spec = SPECS[Math.max(2, level)];
  let heights = spec.fallback.map((row) => [...row]);
  const hiddenOf = (h: number[][]) => [...visibleParts(cubesOf(h)).values()].filter((n) => n === 0).length;
  for (let t = 0; t < 60; t++) {
    const h = sampleHeights(rng, spec);
    const n = hiddenOf(h);
    if (n >= 1 && n <= level + 1 && ![...visibleParts(cubesOf(h)).values()].includes(1)) {
      heights = h;
      break;
    }
  }
  const correct = hiddenOf(heights);
  return assemble(rng, 'cubes', level, 'Hiç görünmeyen kaç küp var?', { type: 'cubes', heights }, correct,
    nearNumbers(rng, correct, 0), numberOption, 'hidden-cubes');
}

/** Büyük küpü (n×n×n) tamamlamak için gereken küp sayısı. */
function fillBox(rng: Rng, level: number): Question {
  const n = level <= 2 ? 2 : 3;
  const [minMissing, maxMissing] = [[1, 3], [2, 4], [3, 7], [5, 10], [8, 13]][level - 1];
  let heights = n === 2 ? [[2, 2], [2, 0]] : level === 3 ? [[3, 3, 3], [3, 3, 3], [3, 2, 1]] : [[3, 3, 3], [3, 2, 1], [3, 1, 0]];
  for (let t = 0; t < 200; t++) {
    const h: number[][] = Array.from({ length: n }, () => new Array<number>(n).fill(n));
    for (let r = 0; r < n; r++)
      for (let c = 0; c < n; c++) {
        const top = Math.min(r > 0 ? h[r - 1][c] : n, c > 0 ? h[r][c - 1] : n);
        h[r][c] = r + c === 0 ? n : randInt(rng, Math.max(0, top - 1), top);
      }
    const missing = n ** 3 - sumMap(h);
    if (missing >= minMissing && missing <= maxMissing) {
      heights = h;
      break;
    }
  }
  const sum = sumMap(heights);
  const correct = n ** 3 - sum;
  // Yanılgı: eksik yerine var olan küpleri saymak.
  const traps = Math.abs(sum - correct) <= 6 ? [sum] : [];
  return assemble(rng, 'cubes', level, 'Büyük küpün tamamlanması için kaç küp daha gerekir?',
    { type: 'cubes', heights, box: n }, correct, nearNumbers(rng, correct, 1, traps), numberOption, 'fill-box');
}

const CUBE_COLORS: { key: ColorKey; name: string }[] = [
  { key: 'red', name: 'kırmızı' },
  { key: 'green', name: 'yeşil' },
  { key: 'orange', name: 'turuncu' },
];

/** Renkli küp sayma: her küpün rengi görünsün diye yalnız tamamı okunabilen yapılar. */
function colorCount(rng: Rng, level: number): Question {
  const n = level <= 1 ? 2 : 3;
  const maxH = level <= 2 ? 2 : 3;
  const target = pick(rng, [[3, 4, 5], [4, 5, 6], [6, 7, 8], [7, 8, 9], [8, 9, 10]][level - 1]);
  // Yedek: tek katlı L (hepsi görünür).
  let heights = n === 2 ? [[1, 1], [1, 0]] : [[1, 1, 1], [1, 1, 1], [1, 0, 0]];
  for (let t = 0; t < 40; t++) {
    // Küpleri tek tek ekle; ekleyince bir küp kapanıyorsa o sütunu atla.
    const h = Array.from({ length: n }, () => new Array<number>(n).fill(0));
    for (let k = 0; k < target * 4 && sumMap(h) < target; k++) {
      const r = randInt(rng, 0, n - 1);
      const c = randInt(rng, 0, n - 1);
      if (h[r][c] >= maxH) continue;
      h[r][c]++;
      if ([...visibleParts(cubesOf(h)).values()].some((v) => v < 2)) h[r][c]--;
    }
    if (sumMap(h) === target && Math.max(...h.flat()) > 1 && footprintConnected(h) && fullyReadable(h)) {
      heights = h;
      break;
    }
  }
  const palette = shuffle(rng, CUBE_COLORS).slice(0, level <= 2 ? 2 : 3);
  const cubes = shuffle(rng, cubesOf(heights));
  const count = randInt(rng, 2, Math.max(2, Math.min(6, cubes.length - palette.length + 1)));
  const colors: Record<string, ColorKey> = {};
  cubes.forEach((cube, i) => {
    colors[cubeKey(cube)] = i < count ? palette[0].key : palette[1 + ((i - count) % (palette.length - 1))].key;
  });
  return assemble(rng, 'cubes', level, `Yapıda kaç tane ${palette[0].name} küp var?`,
    { type: 'cubes', heights, colors }, count, nearNumbers(rng, count, 1), numberOption, 'color-count');
}

function footprintConnected(h: number[][]): boolean {
  const cells = h.flatMap((row, r) => row.flatMap((v, c) => (v > 0 ? [[r, c]] : [])));
  if (cells.length < 2) return false;
  const seen = [cells[0]];
  for (let i = 0; i < seen.length; i++)
    for (const cell of cells)
      if (!seen.includes(cell) && Math.abs(cell[0] - seen[i][0]) + Math.abs(cell[1] - seen[i][1]) === 1) seen.push(cell);
  return seen.length === cells.length;
}

/** Kırmızı küpe yüz yüze değen küpler (alt, üst, dört yan). */
function neighborCubes(rng: Rng, level: number): Question {
  const heights = sampleHeights(rng, SPECS[level]);
  const cubes = cubesOf(heights);
  const parts = visibleParts(cubes);
  const all = new Set(cubes.map(cubeKey));
  const touching = ([r, c, z]: (typeof cubes)[number]) =>
    [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]].filter(([a, b, d]) =>
      all.has(cubeKey([r + a, c + b, z + d])),
    ).length;
  // Boyalı küp net görünsün; önce cevabı seç ki hep aynı sayı çıkmasın.
  const seen = cubes.filter((c) => parts.get(cubeKey(c))! >= (level <= 2 ? 4 : 2));
  const want = pick(rng, [...new Set(seen.map(touching))]);
  const target = pick(rng, seen.filter((c) => touching(c) === want));
  const correct = touching(target);
  return assemble(rng, 'cubes', level, 'Kırmızı küpe yüz yüze değen kaç küp var?',
    { type: 'cubes', heights, colors: { [cubeKey(target)]: 'red' } }, correct, nearNumbers(rng, correct, 1), numberOption, 'neighbors');
}

/** Dört yapıdan küp sayısı sorulana eşit olanı bulma. */
function compareCubes(rng: Rng, level: number): Question {
  const spec = SPECS[level];
  const structures: number[][][] = [sampleHeights(rng, spec)];
  const sums = () => structures.map(sumMap);
  const total = sumMap(structures[0]);
  for (let t = 0; t < 200 && structures.length < 4; t++) {
    const h = sampleHeights(rng, spec);
    const s = sumMap(h);
    if (!sums().includes(s) && Math.abs(s - total) <= (level <= 2 ? 3 : 4)) structures.push(h);
  }
  // Yedek: taban sırasına tek tek küp ekleyerek farklı sayıda yapı kur.
  for (let k = 3; structures.length < 4; k++) {
    if (sums().includes(k)) continue;
    const n = spec.rows;
    const h = Array.from({ length: n }, () => new Array<number>(n).fill(0));
    for (let i = 0; i < k; i++) h[Math.floor((i % (n * n)) / n)][i % n]++;
    structures.push(h);
  }
  return assemble(rng, 'cubes', level, `Hangi yapı tam ${total} küpten oluşur?`, { type: 'odd' }, structures[0],
    structures.slice(1), (heights) => ({ type: 'cubes', heights }), 'compare');
}

export function generateCubes(rng: Rng, d: number): Question {
  const level = Math.max(1, Math.min(5, Math.round(d)));
  const roll = rng();
  if (roll < 0.14) return hiddenCubes(rng, level);
  if (roll < 0.28) return fillBox(rng, level);
  if (roll < 0.42) return colorCount(rng, level);
  if (roll < 0.56) return neighborCubes(rng, level);
  if (roll < 0.7) return compareCubes(rng, level);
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
