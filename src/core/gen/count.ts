import { pick, randInt, sample, shuffle } from '../random';
import type {
  Choice,
  ColorKey,
  CountSegment,
  CountTarget,
  EmojiItem,
  PictureShapeTarget,
  Question,
  Rng,
  VectorPicture,
  VectorShape,
} from '../types';
import { PICTURE_POOL } from './picturePool';

const ASK_SQUARES = 'Resimde kaç tane kare var?';
const ASK_TRIANGLES = 'Resimde kaç tane üçgen var?';
const ASK_OBJECTS = 'Bu resimden kaç tane var?';
const ASK_PICTURE_SHAPES: Record<PictureShapeTarget, string> = {
  triangle: 'Bu resimde kaç tane üçgen kullanılmış?',
  circle: 'Bu resimde kaç tane daire kullanılmış?',
  rect: 'Bu resimde kaç tane dikdörtgen kullanılmış?',
};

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

type GeometricScene = {
  id: string;
  label: string;
  bg: string;
  /** Her kategori 7 adet birbirini örtmeyen şekil içerir (dikdörtgenlerin en-boy oranı >= 1.55). */
  rects: readonly VectorShape[];
  triangles: readonly VectorShape[];
  circles: readonly VectorShape[];
};

const GEOMETRIC_SCENES: readonly GeometricScene[] = [
  {
    id: 'geo-house',
    label: 'Ev',
    bg: '#E8F4FD',
    rects: [
      { kind: 'rect', x: 16, y: 50, w: 48, h: 30, fill: '#F6C445' },
      { kind: 'rect', x: 35, y: 63, w: 10, h: 17, fill: '#8D5524' },
      { kind: 'rect', x: 52, y: 20, w: 8, h: 16, fill: '#B83A2E' },
      { kind: 'rect', x: 78, y: 68, w: 7, h: 20, fill: '#8D5524' },
      { kind: 'rect', x: 18, y: 86, w: 34, h: 7, fill: '#94A3B8' },
      { kind: 'rect', x: 56, y: 86, w: 18, h: 7, fill: '#C68642' },
      { kind: 'rect', x: 4, y: 66, w: 8, h: 22, fill: '#C68642' },
    ],
    triangles: [
      { kind: 'polygon', points: [[12, 50], [40, 22], [68, 50]], fill: '#D93829' },
      { kind: 'polygon', points: [[69, 68], [81.5, 46], [94, 68]], fill: '#187A4F' },
      { kind: 'polygon', points: [[72, 49], [81.5, 31], [91, 49]], fill: '#2BB673' },
      { kind: 'polygon', points: [[4, 48], [11, 32], [18, 48]], fill: '#009E73' },
      { kind: 'polygon', points: [[34, 21], [40, 9], [46, 21]], fill: '#F29F05' },
      { kind: 'polygon', points: [[64, 24], [74, 14], [74, 24]], fill: '#6A4BE0' },
      { kind: 'polygon', points: [[86, 88], [92, 74], [98, 88]], fill: '#009E73' },
    ],
    circles: [
      { kind: 'circle', cx: 14, cy: 14, r: 8, fill: '#FACC15' },
      { kind: 'circle', cx: 25, cy: 61, r: 4.5, fill: '#38BDF8' },
      { kind: 'circle', cx: 55, cy: 61, r: 4.5, fill: '#38BDF8' },
      { kind: 'circle', cx: 88, cy: 14, r: 6.5, fill: '#FFFFFF' },
      { kind: 'circle', cx: 76, cy: 12, r: 5.5, fill: '#FFFFFF' },
      { kind: 'circle', cx: 26, cy: 16, r: 4.5, fill: '#FF6B8B' },
      { kind: 'circle', cx: 40, cy: 40, r: 4.5, fill: '#BAE6FD' },
    ],
  },
  {
    id: 'geo-train',
    label: 'Tren',
    bg: '#FFF8EC',
    rects: [
      { kind: 'rect', x: 18, y: 46, w: 40, h: 22, fill: '#1B75BC' },
      { kind: 'rect', x: 58, y: 30, w: 22, h: 38, fill: '#D93829' },
      { kind: 'rect', x: 22, y: 28, w: 9, h: 18, fill: '#1F1A33' },
      { kind: 'rect', x: 55, y: 23, w: 28, h: 7, fill: '#F29F05' },
      { kind: 'rect', x: 8, y: 86, w: 38, h: 6, fill: '#8D5524' },
      { kind: 'rect', x: 52, y: 86, w: 40, h: 6, fill: '#8D5524' },
      { kind: 'rect', x: 82, y: 50, w: 12, h: 18, fill: '#009E73' },
    ],
    triangles: [
      { kind: 'polygon', points: [[4, 68], [18, 52], [18, 68]], fill: '#F29F05' },
      { kind: 'polygon', points: [[4, 34], [12, 16], [20, 34]], fill: '#009E73' },
      { kind: 'polygon', points: [[34, 44], [43, 28], [52, 44]], fill: '#6A4BE0' },
      { kind: 'polygon', points: [[84, 46], [91, 28], [98, 46]], fill: '#187A4F' },
      { kind: 'polygon', points: [[56, 21], [66, 8], [76, 21]], fill: '#FF6B8B' },
      { kind: 'polygon', points: [[4, 82], [11, 70], [18, 82]], fill: '#2BB673' },
      { kind: 'polygon', points: [[84, 82], [91, 70], [98, 82]], fill: '#2BB673' },
    ],
    circles: [
      { kind: 'circle', cx: 28, cy: 76, r: 7.5, fill: '#1F1A33' },
      { kind: 'circle', cx: 48, cy: 76, r: 7.5, fill: '#1F1A33' },
      { kind: 'circle', cx: 69, cy: 76, r: 7.5, fill: '#1F1A33' },
      { kind: 'circle', cx: 26, cy: 16, r: 6, fill: '#CBD5E1' },
      { kind: 'circle', cx: 40, cy: 12, r: 5.5, fill: '#E2E8F0' },
      { kind: 'circle', cx: 69, cy: 42, r: 5.5, fill: '#BAE6FD' },
      { kind: 'circle', cx: 88, cy: 14, r: 7, fill: '#FACC15' },
    ],
  },
  {
    id: 'geo-rocket',
    label: 'Roket',
    bg: '#ECE6FF',
    rects: [
      { kind: 'rect', x: 38, y: 28, w: 24, h: 44, fill: '#FFFFFF' },
      { kind: 'rect', x: 26, y: 88, w: 48, h: 7, fill: '#64748B' },
      { kind: 'rect', x: 8, y: 40, w: 8, h: 20, fill: '#6A4BE0' },
      { kind: 'rect', x: 84, y: 40, w: 8, h: 20, fill: '#6A4BE0' },
      { kind: 'rect', x: 6, y: 80, w: 16, h: 8, fill: '#1B75BC' },
      { kind: 'rect', x: 78, y: 80, w: 16, h: 8, fill: '#1B75BC' },
      { kind: 'rect', x: 25, y: 77, w: 12, h: 6, fill: '#009E73' },
    ],
    triangles: [
      { kind: 'polygon', points: [[38, 28], [50, 6], [62, 28]], fill: '#D93829' },
      { kind: 'polygon', points: [[22, 72], [38, 52], [38, 72]], fill: '#D93829' },
      { kind: 'polygon', points: [[62, 52], [78, 72], [62, 72]], fill: '#D93829' },
      { kind: 'polygon', points: [[42, 74], [50, 87], [58, 74]], fill: '#F29F05' },
      { kind: 'polygon', points: [[6, 26], [14, 12], [22, 26]], fill: '#FACC15' },
      { kind: 'polygon', points: [[78, 26], [86, 12], [94, 26]], fill: '#FACC15' },
      { kind: 'polygon', points: [[22, 34], [29, 20], [36, 34]], fill: '#FF6B8B' },
    ],
    circles: [
      { kind: 'circle', cx: 50, cy: 40, r: 6.5, fill: '#38BDF8' },
      { kind: 'circle', cx: 50, cy: 55, r: 5, fill: '#FACC15' },
      { kind: 'circle', cx: 28, cy: 12, r: 5.5, fill: '#F29F05' },
      { kind: 'circle', cx: 72, cy: 12, r: 5.5, fill: '#009E73' },
      { kind: 'circle', cx: 14, cy: 70, r: 5, fill: '#FF6B8B' },
      { kind: 'circle', cx: 86, cy: 70, r: 5, fill: '#FF6B8B' },
      { kind: 'circle', cx: 72, cy: 36, r: 5.5, fill: '#38BDF8' },
    ],
  },
  {
    id: 'geo-boat',
    label: 'Tekne',
    bg: '#E0F5F6',
    rects: [
      { kind: 'rect', x: 18, y: 66, w: 64, h: 18, fill: '#D93829' },
      { kind: 'rect', x: 47, y: 18, w: 6, h: 48, fill: '#8D5524' },
      { kind: 'rect', x: 8, y: 88, w: 38, h: 6, fill: '#1B75BC' },
      { kind: 'rect', x: 54, y: 88, w: 38, h: 6, fill: '#1B75BC' },
      { kind: 'rect', x: 6, y: 42, w: 10, h: 20, fill: '#F29F05' },
      { kind: 'rect', x: 84, y: 42, w: 10, h: 20, fill: '#009E73' },
      { kind: 'rect', x: 24, y: 6, w: 20, h: 7, fill: '#FFFFFF' },
    ],
    triangles: [
      { kind: 'polygon', points: [[54, 24], [82, 62], [54, 62]], fill: '#F29F05' },
      { kind: 'polygon', points: [[46, 26], [18, 62], [46, 62]], fill: '#FFFFFF' },
      { kind: 'polygon', points: [[53, 14], [70, 19], [53, 24]], fill: '#D93829' },
      { kind: 'polygon', points: [[4, 38], [11, 24], [18, 38]], fill: '#6A4BE0' },
      { kind: 'polygon', points: [[82, 38], [89, 24], [96, 38]], fill: '#FF6B8B' },
      { kind: 'polygon', points: [[6, 82], [12, 70], [18, 82]], fill: '#009E73' },
      { kind: 'polygon', points: [[82, 82], [88, 70], [94, 82]], fill: '#009E73' },
    ],
    circles: [
      { kind: 'circle', cx: 14, cy: 14, r: 7.5, fill: '#FACC15' },
      { kind: 'circle', cx: 32, cy: 75, r: 4.5, fill: '#E0F5F6' },
      { kind: 'circle', cx: 50, cy: 75, r: 4.5, fill: '#E0F5F6' },
      { kind: 'circle', cx: 68, cy: 75, r: 4.5, fill: '#E0F5F6' },
      { kind: 'circle', cx: 84, cy: 14, r: 6, fill: '#FFFFFF' },
      { kind: 'circle', cx: 72, cy: 12, r: 5, fill: '#FFFFFF' },
      { kind: 'circle', cx: 34, cy: 24, r: 5, fill: '#FF6B8B' },
    ],
  },
];

const TARGET_SHAPES: readonly PictureShapeTarget[] = ['triangle', 'circle', 'rect'];

export function generatePictureShapes(rng: Rng, level: number): Question {
  const scene = pick(rng, GEOMETRIC_SCENES);
  const target = pick(rng, TARGET_SHAPES);

  // Cevap 2-7 arası, tüm zorluklar toplamında dengeli dağılır.
  const [minC, maxC] =
    level === 1 ? [2, 4] : level === 2 ? [2, 5] : level === 3 ? [3, 6] : level === 4 ? [4, 7] : [5, 7];
  const targetCount = randInt(rng, minC, maxC);
  const otherCount = () => randInt(rng, 2, 5);

  const nRects = target === 'rect' ? targetCount : otherCount();
  const nTris = target === 'triangle' ? targetCount : otherCount();
  const nCircles = target === 'circle' ? targetCount : otherCount();

  // Katman sırası: büyük dikdörtgen gövdeler altta, üçgen ve daire ayrıntılar üstte (tümü görünür kalır).
  const shapes: VectorShape[] = [
    ...scene.rects.slice(0, nRects),
    ...scene.triangles.slice(0, nTris),
    ...scene.circles.slice(0, nCircles),
  ];

  const picture: VectorPicture = {
    id: `${scene.id}-${target}-${targetCount}`,
    label: scene.label,
    bg: scene.bg,
    shapes,
  };

  const distractors = pickCountDistractors(rng, targetCount);
  const options = shuffle(rng, [targetCount, ...distractors]);

  return {
    id: `count-pic-${level}-${Math.floor(rng() * 1e9)}`,
    skill: 'count',
    difficulty: level,
    prompt: ASK_PICTURE_SHAPES[target],
    stimulus: { type: 'pictureShapes', picture, target },
    options: options.map((value): Choice => ({ type: 'number', value })),
    answerIndex: options.indexOf(targetCount),
    variant: 'picture-shapes',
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
