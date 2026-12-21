import { pick, randInt, sample, shuffle } from '../random';
import type { Choice, ColorKey, CountSegment, CountTarget, EmojiItem, Question, Rng } from '../types';
import { PICTURE_POOL } from './picturePool';

const ASK_SQUARES = 'Resimde kaç tane kare var?';
const ASK_TRIANGLES = 'Resimde kaç tane üçgen var?';
const ASK_OBJECTS = 'Bu resimden kaç tane var?';

const COLORS: readonly ColorKey[] = ['blue', 'purple', 'green', 'red', 'orange'];

type FigureSpec = {
  target: CountTarget;
  width: number;
  height: number;
  segments: CountSegment[];
  count: number;
};

type Interval = [number, number];

function mergeIntervals(intervals: Interval[]): Interval[] {
  if (intervals.length === 0) return [];
  const sorted = [...intervals].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const out: Interval[] = [sorted[0]];
  for (let i = 1; i < sorted.length; i++) {
    const prev = out[out.length - 1];
    const cur = sorted[i];
    if (cur[0] <= prev[1]) {
      prev[1] = Math.max(prev[1], cur[1]);
    } else {
      out.push([cur[0], cur[1]]);
    }
  }
  return out;
}

function covers(intervals: readonly Interval[] | undefined, a: number, b: number): boolean {
  if (!intervals) return false;
  return intervals.some(([s, e]) => s <= a && e >= b);
}

function countAxisSquares(segments: readonly CountSegment[]): number {
  const horiz = new Map<number, Interval[]>();
  const vert = new Map<number, Interval[]>();
  for (const s of segments) {
    if (s.y1 === s.y2 && s.x1 !== s.x2) {
      const list = horiz.get(s.y1) ?? [];
      list.push([Math.min(s.x1, s.x2), Math.max(s.x1, s.x2)]);
      horiz.set(s.y1, list);
    } else if (s.x1 === s.x2 && s.y1 !== s.y2) {
      const list = vert.get(s.x1) ?? [];
      list.push([Math.min(s.y1, s.y2), Math.max(s.y1, s.y2)]);
      vert.set(s.x1, list);
    }
  }
  for (const [y, ivs] of horiz) horiz.set(y, mergeIntervals(ivs));
  for (const [x, ivs] of vert) vert.set(x, mergeIntervals(ivs));

  const xs = [...vert.keys()].sort((a, b) => a - b);
  const ys = [...horiz.keys()].sort((a, b) => a - b);
  let total = 0;
  for (let i = 0; i < xs.length; i++) {
    for (let j = i + 1; j < xs.length; j++) {
      const x1 = xs[i];
      const x2 = xs[j];
      const side = x2 - x1;
      for (const y1 of ys) {
        const y2 = y1 + side;
        if (
          covers(horiz.get(y1), x1, x2) &&
          covers(horiz.get(y2), x1, x2) &&
          covers(vert.get(x1), y1, y2) &&
          covers(vert.get(x2), y1, y2)
        ) {
          total++;
        }
      }
    }
  }
  return total;
}

function addSeg(map: Map<string, CountSegment>, x1: number, y1: number, x2: number, y2: number) {
  const forward = x1 < x2 || (x1 === x2 && y1 <= y2);
  const seg: CountSegment = forward ? { x1, y1, x2, y2 } : { x1: x2, y1: y2, x2: x1, y2: y1 };
  const key = `${seg.x1},${seg.y1},${seg.x2},${seg.y2}`;
  if (!map.has(key)) map.set(key, seg);
}

function buildCellGrid(
  cells: readonly (readonly [number, number])[],
  subdivided: readonly (readonly [number, number])[] = [],
): FigureSpec {
  const rows = Math.max(...cells.map(([r]) => r)) + 1;
  const cols = Math.max(...cells.map(([, c]) => c)) + 1;
  const maxDim = Math.max(rows, cols);
  const step = maxDim <= 2 ? 48 : maxDim === 3 ? 36 : 30;
  const half = step / 2;
  const margin = 12;

  const segs = new Map<string, CountSegment>();
  for (const [r, c] of cells) {
    const x0 = margin + c * step;
    const y0 = margin + r * step;
    const x1 = x0 + step;
    const y1 = y0 + step;
    addSeg(segs, x0, y0, x1, y0);
    addSeg(segs, x0, y1, x1, y1);
    addSeg(segs, x0, y0, x0, y1);
    addSeg(segs, x1, y0, x1, y1);
  }
  for (const [r, c] of subdivided) {
    const x0 = margin + c * step;
    const y0 = margin + r * step;
    addSeg(segs, x0 + half, y0, x0 + half, y0 + step);
    addSeg(segs, x0, y0 + half, x0 + step, y0 + half);
  }

  const segments = [...segs.values()];
  return {
    target: 'square',
    width: cols * step + margin * 2,
    height: rows * step + margin * 2,
    segments,
    count: countAxisSquares(segments),
  };
}

function rectCells(rows: number, cols: number): [number, number][] {
  const out: [number, number][] = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) out.push([r, c]);
  }
  return out;
}

function orientRect(rng: Rng, a: number, b: number): [number, number] {
  return a !== b && rng() < 0.5 ? [b, a] : [a, b];
}

function makeApexFan(k: number, h: number): FigureSpec {
  const segs = new Map<string, CountSegment>();
  // A(70,10), B(10,100), C(130,100)
  addSeg(segs, 70, 10, 10, 100);
  addSeg(segs, 70, 10, 130, 100);
  addSeg(segs, 10, 100, 130, 100);

  for (let i = 1; i <= k; i++) {
    const x = 10 + (120 * i) / (k + 1);
    addSeg(segs, 70, 10, x, 100);
  }
  for (let j = 1; j <= h; j++) {
    const t = j / (h + 1);
    const y = 10 + 90 * t;
    const xl = 70 - 60 * t;
    const xr = 70 + 60 * t;
    addSeg(segs, xl, y, xr, y);
  }

  return {
    target: 'triangle',
    width: 140,
    height: 110,
    segments: [...segs.values()],
    count: (h + 1) * (((k + 2) * (k + 1)) / 2),
  };
}

function makeMidpointInscribed(withMedian: boolean): FigureSpec {
  const segs = new Map<string, CountSegment>();
  addSeg(segs, 70, 10, 10, 100);
  addSeg(segs, 70, 10, 130, 100);
  addSeg(segs, 10, 100, 130, 100);
  addSeg(segs, 40, 55, 100, 55);
  addSeg(segs, 40, 55, 70, 100);
  addSeg(segs, 100, 55, 70, 100);
  if (withMedian) addSeg(segs, 70, 10, 70, 100);

  return {
    target: 'triangle',
    width: 140,
    height: 110,
    segments: [...segs.values()],
    count: withMedian ? 13 : 5,
  };
}

function makeTwoVertexCevians(fromB: 1 | 2): FigureSpec {
  const segs = new Map<string, CountSegment>();
  addSeg(segs, 70, 10, 10, 100);
  addSeg(segs, 70, 10, 130, 100);
  addSeg(segs, 10, 100, 130, 100);
  // C(130,100) -> AB orta noktası (40,55)
  addSeg(segs, 130, 100, 40, 55);
  if (fromB === 1) {
    addSeg(segs, 10, 100, 100, 55);
  } else {
    addSeg(segs, 10, 100, 90, 40);
    addSeg(segs, 10, 100, 110, 70);
  }

  return {
    target: 'triangle',
    width: 140,
    height: 110,
    segments: [...segs.values()],
    count: fromB === 1 ? 8 : 15,
  };
}

function makeSquareDiagonals(rng: Rng, midlines: 0 | 1 | 2): FigureSpec {
  const segs = new Map<string, CountSegment>();
  addSeg(segs, 25, 10, 115, 10);
  addSeg(segs, 115, 10, 115, 100);
  addSeg(segs, 25, 100, 115, 100);
  addSeg(segs, 25, 10, 25, 100);
  addSeg(segs, 25, 10, 115, 100);
  addSeg(segs, 115, 10, 25, 100);
  if (midlines === 1) {
    if (rng() < 0.5) addSeg(segs, 70, 10, 70, 100);
    else addSeg(segs, 25, 55, 115, 55);
  } else if (midlines === 2) {
    addSeg(segs, 70, 10, 70, 100);
    addSeg(segs, 25, 55, 115, 55);
  }

  return {
    target: 'triangle',
    width: 140,
    height: 110,
    segments: [...segs.values()],
    count: midlines === 0 ? 8 : midlines === 1 ? 12 : 16,
  };
}

function sampleFigure(rng: Rng, d: number): FigureSpec {
  if (d === 1) {
    const builders: (() => FigureSpec)[] = [
      () => {
        const [r, c] = orientRect(rng, 1, 2);
        return buildCellGrid(rectCells(r, c));
      },
      () => {
        const [r, c] = orientRect(rng, 1, 2);
        return buildCellGrid(rectCells(r, c));
      },
      () => {
        const [r, c] = orientRect(rng, 1, 3);
        return buildCellGrid(rectCells(r, c));
      },
      () => {
        const skip = pick(rng, [
          [0, 0],
          [0, 1],
          [1, 0],
          [1, 1],
        ] as const);
        return buildCellGrid(
          rectCells(2, 2).filter(([r, c]) => !(r === skip[0] && c === skip[1])),
        );
      },
    ];
    return pick(rng, builders)();
  }

  if (d === 2) {
    const builders: (() => FigureSpec)[] = [
      () => buildCellGrid(rectCells(2, 2)),
      () => buildCellGrid(rectCells(2, 2)),
      () => {
        const [r, c] = orientRect(rng, 1, 4);
        return buildCellGrid(rectCells(r, c));
      },
      () => {
        const extra = pick(rng, [
          [0, 2],
          [1, 2],
          [2, 0],
          [2, 1],
        ] as const);
        return buildCellGrid([...rectCells(2, 2), extra]);
      },
    ];
    return pick(rng, builders)();
  }

  if (d === 3) {
    const builders: (() => FigureSpec)[] = [
      () => {
        const [r, c] = orientRect(rng, 2, 3);
        return buildCellGrid(rectCells(r, c));
      },
      () => {
        const skip = pick(rng, [
          [0, 0],
          [0, 2],
          [1, 0],
          [1, 2],
        ] as const);
        return buildCellGrid(
          rectCells(2, 3).filter(([r, c]) => !(r === skip[0] && c === skip[1])),
        );
      },
      () => makeApexFan(1, 0),
      () => makeApexFan(2, 0),
      () => makeApexFan(1, 1),
      () => makeMidpointInscribed(false),
    ];
    return pick(rng, builders)();
  }

  if (d === 4) {
    const builders: (() => FigureSpec)[] = [
      () => buildCellGrid(rectCells(3, 3)),
      () => {
        const [r, c] = orientRect(rng, 2, 4);
        return buildCellGrid(rectCells(r, c));
      },
      () => {
        const skip = pick(rng, [
          [0, 0],
          [0, 2],
          [2, 0],
          [2, 2],
        ] as const);
        return buildCellGrid(
          rectCells(3, 3).filter(([r, c]) => !(r === skip[0] && c === skip[1])),
        );
      },
      () => {
        const sub = pick(rng, [
          [0, 0],
          [0, 1],
          [1, 0],
          [1, 1],
        ] as const);
        return buildCellGrid(rectCells(2, 2), [sub]);
      },
      () => makeApexFan(3, 0),
      () => makeApexFan(1, 2),
      () => makeApexFan(2, 1),
      () => makeTwoVertexCevians(1),
      () => makeSquareDiagonals(rng, 0),
    ];
    return pick(rng, builders)();
  }

  const builders: (() => FigureSpec)[] = [
    () => buildCellGrid(rectCells(3, 3)),
    () => {
      const [r, c] = orientRect(rng, 3, 4);
      return buildCellGrid(rectCells(r, c));
    },
    () => {
      const sub: readonly [number, number] = [randInt(rng, 0, 2), randInt(rng, 0, 2)];
      return buildCellGrid(rectCells(3, 3), [sub]);
    },
    () => {
      const subs: readonly [number, number][] =
        rng() < 0.5
          ? [
              [0, 0],
              [1, 1],
            ]
          : [
              [0, 1],
              [1, 0],
            ];
      return buildCellGrid(rectCells(2, 2), subs);
    },
    () => makeApexFan(4, 0),
    () => makeApexFan(2, 2),
    () => makeApexFan(3, 1),
    () => makeMidpointInscribed(true),
    () => makeTwoVertexCevians(2),
    () => makeSquareDiagonals(rng, 1),
    () => makeSquareDiagonals(rng, 2),
  ];
  return pick(rng, builders)();
}

function pickCountDistractors(rng: Rng, total: number): number[] {
  const minStart = Math.max(1, total - 3);
  const maxStart = total;
  const starts: number[] = [];
  for (let s = minStart; s <= maxStart; s++) starts.push(s);
  const start = pick(rng, starts);
  return [start, start + 1, start + 2, start + 3].filter((v) => v !== total);
}

function generateCountObjects(rng: Rng, level: number): Question {
  const cfg = [
    { rows: 3, cols: 3, kinds: 2, min: 3, max: 5 },
    { rows: 3, cols: 4, kinds: 3, min: 3, max: 6 },
    { rows: 4, cols: 4, kinds: 3, min: 4, max: 7 },
    { rows: 4, cols: 4, kinds: 4, min: 4, max: 8 },
    { rows: 4, cols: 5, kinds: 4, min: 5, max: 9 },
  ][level - 1];

  const totalCells = cfg.rows * cfg.cols;
  const chosen = sample(rng, PICTURE_POOL, cfg.kinds);
  const target = chosen[0];
  const others = chosen.slice(1);
  const targetCount = randInt(rng, cfg.min, cfg.max);

  const items: EmojiItem[] = Array.from({ length: targetCount }, () => target);
  const restCount = totalCells - targetCount;
  for (let i = 0; i < restCount; i++) {
    items.push(others[i % others.length]);
  }
  const mixed = shuffle(rng, items);
  const jitter = () => Math.round((rng() * 0.32 - 0.16) * 100) / 100;
  const cells = mixed.map((item) => ({ item, dx: jitter(), dy: jitter() }));

  // ±1, ±2 şıkları: targetCount >= 3 olduğundan tüm adaylar pozitif.
  const distractors = sample(rng, [targetCount - 2, targetCount - 1, targetCount + 1, targetCount + 2], 3);
  const options = shuffle(rng, [targetCount, ...distractors]);

  return {
    id: `count-${level}-${Math.floor(rng() * 1e9)}`,
    skill: 'count',
    difficulty: level,
    prompt: ASK_OBJECTS,
    stimulus: {
      type: 'countObjects',
      target,
      rows: cfg.rows,
      cols: cfg.cols,
      cells,
    },
    options: options.map((value): Choice => ({ type: 'number', value })),
    answerIndex: options.indexOf(targetCount),
    variant: 'objects',
  };
}

export function generateCount(rng: Rng, d: number): Question {
  const level = Math.max(1, Math.min(5, Math.round(d)));
  if (rng() < 0.35) return generateCountObjects(rng, level);
  const fig = sampleFigure(rng, level);
  const color = pick(rng, COLORS);
  const distractors = pickCountDistractors(rng, fig.count);
  const options = shuffle(rng, [fig.count, ...distractors]);

  return {
    id: `count-${level}-${Math.floor(rng() * 1e9)}`,
    skill: 'count',
    difficulty: level,
    prompt: fig.target === 'square' ? ASK_SQUARES : ASK_TRIANGLES,
    stimulus: {
      type: 'count',
      target: fig.target,
      width: fig.width,
      height: fig.height,
      segments: fig.segments,
      color,
    },
    options: options.map((value): Choice => ({ type: 'number', value })),
    answerIndex: options.indexOf(fig.count),
    variant: fig.target,
  };
}
