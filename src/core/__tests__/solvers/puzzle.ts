import type { PuzzlePiece, PuzzlePoint, Stimulus } from '../../types';

function signedArea(poly: readonly PuzzlePoint[]): number {
  let sum = 0;
  for (let i = 0; i < poly.length; i++) {
    const [x1, y1] = poly[i];
    const [x2, y2] = poly[(i + 1) % poly.length];
    sum += x1 * y2 - x2 * y1;
  }
  return sum / 2;
}

function cross(a: PuzzlePoint, b: PuzzlePoint, c: PuzzlePoint): number {
  return (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
}

function normalizePoly(points: readonly PuzzlePoint[]): PuzzlePoint[] {
  const dedup: PuzzlePoint[] = [];
  for (const p of points) {
    const prev = dedup[dedup.length - 1];
    if (!prev || Math.hypot(p[0] - prev[0], p[1] - prev[1]) >= 0.4) dedup.push([p[0], p[1]]);
  }
  if (dedup.length > 1 && Math.hypot(dedup[0][0] - dedup[dedup.length - 1][0], dedup[0][1] - dedup[dedup.length - 1][1]) < 0.4) {
    dedup.pop();
  }
  if (dedup.length < 3) return [];
  if (signedArea(dedup) < 0) dedup.reverse();

  const clean: PuzzlePoint[] = [];
  for (let i = 0; i < dedup.length; i++) {
    const prev = dedup[(i - 1 + dedup.length) % dedup.length];
    const cur = dedup[i];
    const next = dedup[(i + 1) % dedup.length];
    const edge = Math.hypot(next[0] - prev[0], next[1] - prev[1]);
    if (edge > 1e-6 && Math.abs(cross(prev, cur, next)) / edge >= 0.35) {
      clean.push(cur);
    }
  }
  if (clean.length < 3) return [];

  let minX = Infinity;
  let minY = Infinity;
  for (const [x, y] of clean) {
    if (x < minX) minX = x;
    if (y < minY) minY = y;
  }
  const shifted: PuzzlePoint[] = clean.map(([x, y]) => [x - minX, y - minY]);
  let startIdx = 0;
  for (let i = 1; i < shifted.length; i++) {
    if (
      shifted[i][0] < shifted[startIdx][0] - 0.1 ||
      (Math.abs(shifted[i][0] - shifted[startIdx][0]) <= 0.1 && shifted[i][1] < shifted[startIdx][1])
    ) {
      startIdx = i;
    }
  }
  return [...shifted.slice(startIdx), ...shifted.slice(0, startIdx)];
}

export function puzzlePolygonKey(points: readonly PuzzlePoint[]): string {
  return normalizePoly(points)
    .map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`)
    .join(';');
}

export function puzzleChoiceVisualKey(piece: PuzzlePiece): string {
  return `puzzlePiece:${puzzlePolygonKey(piece.points)}`;
}

/** Bağımsız çözücü: ötelemeyle işaretli bölgedeki poligona eşitse true döner (döndürme yok). */
export function puzzleFits(stimulus: Extract<Stimulus, { type: 'puzzle' }>, piece: PuzzlePiece): boolean {
  const target = stimulus.regions[stimulus.targetIndex];
  if (!target) return false;
  const normTarget = normalizePoly(target);
  const normPiece = normalizePoly(piece.points);
  if (normTarget.length < 3 || normTarget.length !== normPiece.length) return false;
  for (let i = 0; i < normTarget.length; i++) {
    if (Math.hypot(normTarget[i][0] - normPiece[i][0], normTarget[i][1] - normPiece[i][1]) > 0.25) {
      return false;
    }
  }
  return true;
}

export function hasDiagonalEdge(regions: readonly PuzzlePoint[][]): boolean {
  for (const poly of regions) {
    for (let i = 0; i < poly.length; i++) {
      const [x1, y1] = poly[i];
      const [x2, y2] = poly[(i + 1) % poly.length];
      if (Math.abs(x2 - x1) >= 1 && Math.abs(y2 - y1) >= 1) return true;
    }
  }
  return false;
}

test('puzzleFits: ötelenmiş eş parçayı kabul eder, döndürülmüş veya bozulmuşu reddeder', () => {
  const regions: PuzzlePoint[][] = [
    [
      [10, 10],
      [50, 10],
      [50, 40],
      [10, 40],
    ],
    [
      [50, 10],
      [90, 10],
      [90, 90],
      [50, 90],
    ],
  ];
  const stim: Extract<Stimulus, { type: 'puzzle' }> = { type: 'puzzle', regions, targetIndex: 0 };
  expect(
    puzzleFits(stim, {
      color: 'red',
      points: [
        [0, 0],
        [40, 0],
        [40, 30],
        [0, 30],
      ],
    }),
  ).toBe(true);
  // 90° döndürülmüş (30x40) reddedilmeli
  expect(
    puzzleFits(stim, {
      color: 'blue',
      points: [
        [0, 0],
        [30, 0],
        [30, 40],
        [0, 40],
      ],
    }),
  ).toBe(false);
  // 1 köşesi oynatılmış reddedilmeli
  expect(
    puzzleFits(stim, {
      color: 'green',
      points: [
        [0, 0],
        [40, 0],
        [52, 30],
        [0, 30],
      ],
    }),
  ).toBe(false);
});
