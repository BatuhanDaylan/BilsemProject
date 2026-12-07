import type { CountSegment, CountTarget, Stimulus } from '../../types';

type Interval = [number, number];

const EPS = 1e-5;

function mergeIntervals(intervals: Interval[], eps = 0): Interval[] {
  if (intervals.length === 0) return [];
  const sorted = [...intervals].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const out: Interval[] = [[sorted[0][0], sorted[0][1]]];
  for (let i = 1; i < sorted.length; i++) {
    const prev = out[out.length - 1];
    const [s, e] = sorted[i];
    if (s <= prev[1] + eps) {
      prev[1] = Math.max(prev[1], e);
    } else {
      out.push([s, e]);
    }
  }
  return out;
}

/** İzole çizgi parçalarından oluşan şekildeki tüm eksen-hizalı kareleri sayar (sabit tablo yok). */
export function countSquaresFromSegments(segments: readonly CountSegment[]): number {
  const horiz = new Map<number, Interval[]>();
  const vert = new Map<number, Interval[]>();

  for (const s of segments) {
    if (Math.abs(s.y1 - s.y2) < EPS && Math.abs(s.x1 - s.x2) > EPS) {
      const y = Math.round(s.y1 * 1000) / 1000;
      const list = horiz.get(y) ?? [];
      list.push([Math.min(s.x1, s.x2), Math.max(s.x1, s.x2)]);
      horiz.set(y, list);
    } else if (Math.abs(s.x1 - s.x2) < EPS && Math.abs(s.y1 - s.y2) > EPS) {
      const x = Math.round(s.x1 * 1000) / 1000;
      const list = vert.get(x) ?? [];
      list.push([Math.min(s.y1, s.y2), Math.max(s.y1, s.y2)]);
      vert.set(x, list);
    }
  }

  for (const [y, ivs] of horiz) horiz.set(y, mergeIntervals(ivs, EPS));
  for (const [x, ivs] of vert) vert.set(x, mergeIntervals(ivs, EPS));

  const xs = [...vert.keys()].sort((a, b) => a - b);
  const ys = [...horiz.keys()].sort((a, b) => a - b);
  const covers = (ivs: readonly Interval[] | undefined, a: number, b: number) =>
    Boolean(ivs?.some(([s, e]) => s <= a + EPS && e >= b - EPS));

  let count = 0;
  for (let i = 0; i < xs.length; i++) {
    for (let j = i + 1; j < xs.length; j++) {
      const x1 = xs[i];
      const x2 = xs[j];
      const side = x2 - x1;
      for (const y1 of ys) {
        const y2 = y1 + side;
        const y2Key = ys.find((y) => Math.abs(y - y2) < EPS);
        if (y2Key === undefined) continue;
        if (
          covers(horiz.get(y1), x1, x2) &&
          covers(horiz.get(y2Key), x1, x2) &&
          covers(vert.get(x1), y1, y2) &&
          covers(vert.get(x2), y1, y2)
        ) {
          count++;
        }
      }
    }
  }
  return count;
}

type MaxSeg = {
  ux: number;
  uy: number;
  d: number;
  tMin: number;
  tMax: number;
};

function mergeCollinearSegments(segments: readonly CountSegment[]): MaxSeg[] {
  type RawLineSeg = { ux: number; uy: number; d: number; tMin: number; tMax: number };
  const raw: RawLineSeg[] = [];

  for (const s of segments) {
    const dx = s.x2 - s.x1;
    const dy = s.y2 - s.y1;
    const len = Math.hypot(dx, dy);
    if (len < EPS) continue;
    let ux = dx / len;
    let uy = dy / len;
    if (ux < -EPS || (Math.abs(ux) <= EPS && uy < 0)) {
      ux = -ux;
      uy = -uy;
    }
    const d = -uy * s.x1 + ux * s.y1;
    const t1 = ux * s.x1 + uy * s.y1;
    const t2 = ux * s.x2 + uy * s.y2;
    raw.push({ ux, uy, d, tMin: Math.min(t1, t2), tMax: Math.max(t1, t2) });
  }

  const groups: { ux: number; uy: number; d: number; intervals: Interval[] }[] = [];
  for (const r of raw) {
    const g = groups.find(
      (grp) =>
        Math.abs(grp.ux - r.ux) < 1e-4 &&
        Math.abs(grp.uy - r.uy) < 1e-4 &&
        Math.abs(grp.d - r.d) < 1e-4,
    );
    if (g) g.intervals.push([r.tMin, r.tMax]);
    else groups.push({ ux: r.ux, uy: r.uy, d: r.d, intervals: [[r.tMin, r.tMax]] });
  }

  const out: MaxSeg[] = [];
  for (const g of groups) {
    for (const [tMin, tMax] of mergeIntervals(g.intervals, 1e-4)) {
      out.push({ ux: g.ux, uy: g.uy, d: g.d, tMin, tMax });
    }
  }
  return out;
}

/** Çizgi parçalarının kesişim noktaları ve kenar kapsama ilişkisi üzerinden tüm üçgenleri sayar (sabit tablo yok). */
export function countTrianglesFromSegments(segments: readonly CountSegment[]): number {
  const lines = mergeCollinearSegments(segments);
  const vertices: { x: number; y: number }[] = [];

  const addVertex = (x: number, y: number) => {
    if (!vertices.some((v) => Math.hypot(v.x - x, v.y - y) < 1e-3)) {
      vertices.push({ x, y });
    }
  };

  for (let i = 0; i < lines.length; i++) {
    for (let j = i + 1; j < lines.length; j++) {
      const a = lines[i];
      const b = lines[j];
      const det = a.ux * b.uy - a.uy * b.ux;
      if (Math.abs(det) < 1e-5) continue;
      const x = (a.d * b.ux - a.ux * b.d) / det;
      const y = (-a.uy * b.d + a.d * b.uy) / det;
      const ta = a.ux * x + a.uy * y;
      const tb = b.ux * x + b.uy * y;
      if (ta >= a.tMin - 1e-4 && ta <= a.tMax + 1e-4 && tb >= b.tMin - 1e-4 && tb <= b.tMax + 1e-4) {
        addVertex(x, y);
      }
    }
  }

  const n = vertices.length;
  const onLine = (vIdx: number, l: MaxSeg) => {
    const v = vertices[vIdx];
    const dist = Math.abs(-l.uy * v.x + l.ux * v.y - l.d);
    if (dist > 1e-3) return false;
    const t = l.ux * v.x + l.uy * v.y;
    return t >= l.tMin - 1e-3 && t <= l.tMax + 1e-3;
  };

  const adj: boolean[][] = Array.from({ length: n }, () => new Array(n).fill(false));
  for (const l of lines) {
    const onThis: number[] = [];
    for (let v = 0; v < n; v++) {
      if (onLine(v, l)) onThis.push(v);
    }
    for (let a = 0; a < onThis.length; a++) {
      for (let b = a + 1; b < onThis.length; b++) {
        adj[onThis[a]][onThis[b]] = true;
        adj[onThis[b]][onThis[a]] = true;
      }
    }
  }

  let count = 0;
  for (let u = 0; u < n; u++) {
    for (let v = u + 1; v < n; v++) {
      if (!adj[u][v]) continue;
      for (let w = v + 1; w < n; w++) {
        if (!adj[u][w] || !adj[v][w]) continue;
        const area2 = Math.abs(
          (vertices[v].x - vertices[u].x) * (vertices[w].y - vertices[u].y) -
            (vertices[v].y - vertices[u].y) * (vertices[w].x - vertices[u].x),
        );
        if (area2 > 1e-2) count++;
      }
    }
  }
  return count;
}

export function countShapesFromSegments(target: CountTarget, segments: readonly CountSegment[]): number {
  return target === 'square' ? countSquaresFromSegments(segments) : countTrianglesFromSegments(segments);
}

export function countFits(stimulus: Extract<Stimulus, { type: 'count' }>, value: number): boolean {
  return countShapesFromSegments(stimulus.target, stimulus.segments) === value;
}

if (typeof test === 'function') {
  test('countSquaresFromSegments: 2x1, 2x2, 3x2, 3x3 ve alt-bölmeli ızgara karelerini sayar', () => {
    const gridSegs = (rows: number, cols: number): CountSegment[] => {
      const segs: CountSegment[] = [];
      for (let r = 0; r <= rows; r++) segs.push({ x1: 0, y1: r * 10, x2: cols * 10, y2: r * 10 });
      for (let c = 0; c <= cols; c++) segs.push({ x1: c * 10, y1: 0, x2: c * 10, y2: rows * 10 });
      return segs;
    };
    expect(countSquaresFromSegments(gridSegs(1, 2))).toBe(2);
    expect(countSquaresFromSegments(gridSegs(2, 2))).toBe(5);
    expect(countSquaresFromSegments(gridSegs(2, 3))).toBe(8);
    expect(countSquaresFromSegments(gridSegs(3, 3))).toBe(14);
    expect(
      countSquaresFromSegments([
        ...gridSegs(2, 2),
        { x1: 5, y1: 0, x2: 5, y2: 10 },
        { x1: 0, y1: 5, x2: 10, y2: 5 },
      ]),
    ).toBe(9);
  });

  test('countTrianglesFromSegments: bölünmüş üçgen ve köşegenli karedeki üçgenleri sayar', () => {
    const baseTri: CountSegment[] = [
      { x1: 70, y1: 10, x2: 10, y2: 100 },
      { x1: 70, y1: 10, x2: 130, y2: 100 },
      { x1: 10, y1: 100, x2: 130, y2: 100 },
    ];
    expect(countTrianglesFromSegments([...baseTri, { x1: 70, y1: 10, x2: 70, y2: 100 }])).toBe(3);
    expect(
      countTrianglesFromSegments([
        ...baseTri,
        { x1: 70, y1: 10, x2: 50, y2: 100 },
        { x1: 70, y1: 10, x2: 90, y2: 100 },
      ]),
    ).toBe(6);
    expect(
      countTrianglesFromSegments([
        ...baseTri,
        { x1: 70, y1: 10, x2: 70, y2: 100 },
        { x1: 40, y1: 55, x2: 100, y2: 55 },
      ]),
    ).toBe(6);
    expect(
      countTrianglesFromSegments([
        ...baseTri,
        { x1: 40, y1: 55, x2: 100, y2: 55 },
        { x1: 40, y1: 55, x2: 70, y2: 100 },
        { x1: 100, y1: 55, x2: 70, y2: 100 },
      ]),
    ).toBe(5);
    expect(
      countTrianglesFromSegments([
        ...baseTri,
        { x1: 40, y1: 55, x2: 100, y2: 55 },
        { x1: 40, y1: 55, x2: 70, y2: 100 },
        { x1: 100, y1: 55, x2: 70, y2: 100 },
        { x1: 70, y1: 10, x2: 70, y2: 100 },
      ]),
    ).toBe(13);
    expect(
      countTrianglesFromSegments([
        { x1: 0, y1: 0, x2: 10, y2: 0 },
        { x1: 10, y1: 0, x2: 10, y2: 10 },
        { x1: 0, y1: 10, x2: 10, y2: 10 },
        { x1: 0, y1: 0, x2: 0, y2: 10 },
        { x1: 0, y1: 0, x2: 10, y2: 10 },
        { x1: 10, y1: 0, x2: 0, y2: 10 },
      ]),
    ).toBe(8);
  });
}
