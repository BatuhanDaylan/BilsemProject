import { generateQuestion } from '../generators';
import { mulberry32 } from '../random';
import type { ColorKey, PuzzlePoint } from '../types';
import { closureFits } from './solvers/closure';

const SEEDS = 200;
const EPS = 0.5;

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

function cleanPoly(points: readonly PuzzlePoint[]): PuzzlePoint[] {
  const dedup: PuzzlePoint[] = [];
  for (const p of points) {
    const prev = dedup[dedup.length - 1];
    if (!prev || Math.hypot(p[0] - prev[0], p[1] - prev[1]) >= 0.4) dedup.push([p[0], p[1]]);
  }
  if (
    dedup.length > 1 &&
    Math.hypot(dedup[0][0] - dedup[dedup.length - 1][0], dedup[0][1] - dedup[dedup.length - 1][1]) < 0.4
  ) {
    dedup.pop();
  }
  if (dedup.length < 3) return dedup;
  if (signedArea(dedup) < 0) dedup.reverse();

  const out: PuzzlePoint[] = [];
  for (let i = 0; i < dedup.length; i++) {
    const prev = dedup[(i - 1 + dedup.length) % dedup.length];
    const cur = dedup[i];
    const next = dedup[(i + 1) % dedup.length];
    const edge = Math.hypot(next[0] - prev[0], next[1] - prev[1]);
    if (edge > 1e-6 && Math.abs(cross(prev, cur, next)) / edge >= 0.35) out.push(cur);
  }
  return out;
}

function isAxisAlignedRect(poly: readonly PuzzlePoint[]): boolean {
  if (poly.length !== 4) return false;
  for (let i = 0; i < 4; i++) {
    const [x1, y1] = poly[i];
    const [x2, y2] = poly[(i + 1) % 4];
    if (Math.abs(x2 - x1) > EPS && Math.abs(y2 - y1) > EPS) return false;
  }
  return true;
}

function shapeKind(poly: readonly PuzzlePoint[]): string {
  if (poly.length === 3) return 'triangle';
  if (poly.length === 4) return isAxisAlignedRect(poly) ? 'rect' : 'quad';
  return `poly${poly.length}`;
}

function aspectRatio(poly: readonly PuzzlePoint[]): number {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const [x, y] of poly) {
    if (x < minX) minX = x;
    if (y < minY) minY = y;
    if (x > maxX) maxX = x;
    if (y > maxY) maxY = y;
  }
  return (maxX - minX) / (maxY - minY);
}

function triangleEdgeAngles(tri: readonly PuzzlePoint[]): number[] {
  const angles: number[] = [];
  for (let i = 0; i < 3; i++) {
    const [x1, y1] = tri[i];
    const [x2, y2] = tri[(i + 1) % 3];
    let ang = Math.atan2(y2 - y1, x2 - x1);
    if (ang < 0) ang += Math.PI * 2;
    angles.push(ang);
  }
  return angles.sort((u, v) => u - v);
}

function circularAngleDiff(a: number, b: number): number {
  const diff = Math.abs(a - b) % (Math.PI * 2);
  return Math.min(diff, Math.PI * 2 - diff);
}

function trianglesDifferInAngleOrOrientation(a: readonly PuzzlePoint[], b: readonly PuzzlePoint[]): boolean {
  const aa = triangleEdgeAngles(a);
  const bb = triangleEdgeAngles(b);
  let bestMaxDiff = Infinity;
  for (let shift = 0; shift < 3; shift++) {
    let maxDiff = 0;
    for (let i = 0; i < 3; i++) {
      const diff = circularAngleDiff(aa[i], bb[(i + shift) % 3]);
      if (diff > maxDiff) maxDiff = diff;
    }
    if (maxDiff < bestMaxDiff) bestMaxDiff = maxDiff;
  }
  return bestMaxDiff >= (8 * Math.PI) / 180;
}

describe('çeldirici kalitesi (fold, closure, assemble, puzzle)', () => {
  test('fold: doğru delik sayısı ≥2 iken en az 2 çeldirici aynı delik sayısında (d1-5, d5=3)', () => {
    let doubleFoldCount = 0;
    let diagonalFoldCount = 0;

    for (const d of [1, 2, 3, 4, 5]) {
      for (let seed = 1; seed <= SEEDS; seed++) {
        const q = generateQuestion(mulberry32(seed), 'fold', d);
        if (!['single-fold', 'double-fold', 'diagonal-fold'].includes(q.variant ?? '')) continue;

        if (d >= 4 && q.variant === 'double-fold') doubleFoldCount++;
        if (d >= 4 && q.variant === 'diagonal-fold') diagonalFoldCount++;

        const papers = q.options.map((o) => {
          if (o.type !== 'foldPaper') throw new Error('foldPaper seçeneği bekleniyordu');
          return o.paper;
        });
        const correctCount = papers[q.answerIndex].holes.length;
        const distractors = papers.filter((_, i) => i !== q.answerIndex);

        if (correctCount >= 2) {
          const sameCount = distractors.filter((p) => p.holes.length === correctCount).length;
          expect(sameCount).toBeGreaterThanOrEqual(d >= 5 ? 3 : 2);
        }
      }
    }

    expect(doubleFoldCount).toBeGreaterThan(0);
    expect(diagonalFoldCount).toBeGreaterThan(0);
  });

  test('closure (masked-figure): tüm seçeneklerin ana rengi uyaranla aynı ve tek seçenek uyar', () => {
    for (const d of [1, 2, 3, 4, 5]) {
      for (let seed = 1; seed <= SEEDS; seed++) {
        const q = generateQuestion(mulberry32(seed), 'closure', d);
        if (q.variant === 'wallpaper' || q.variant === 'missing-part') continue;
        expect(q.variant).toBe('masked-figure');
        expect(q.stimulus.type).toBe('closure');
        if (q.stimulus.type !== 'closure') continue;

        const stim = q.stimulus;
        const fitting: number[] = [];
        q.options.forEach((o, idx) => {
          if (o.type !== 'closureFigure') throw new Error('closureFigure seçeneği bekleniyordu');
          expect(o.figure.color).toBe(stim.figure.color);
          if (closureFits(stim, o.figure)) fitting.push(idx);
        });
        expect(fitting).toEqual([q.answerIndex]);
      }
    }
  });

  test('assemble: her seçeneğin renk kümesi uyaran parçalarının renk kümesinin alt kümesidir', () => {
    for (const d of [1, 2, 3, 4, 5]) {
      for (let seed = 1; seed <= SEEDS; seed++) {
        const q = generateQuestion(mulberry32(seed), 'assemble', d);
        if (q.variant === 'which-pieces' || q.variant === 'scrambled-picture') continue;
        expect(q.stimulus.type).toBe('assemble');
        if (q.stimulus.type !== 'assemble') continue;

        const stimColors = new Set<ColorKey>(
          q.stimulus.pieces.flatMap((p) => p.cells).filter((c): c is ColorKey => c !== null),
        );
        expect(stimColors.size).toBeGreaterThan(0);

        for (const o of q.options) {
          if (o.type !== 'assembleGrid') throw new Error('assembleGrid seçeneği bekleniyordu');
          const optColors = o.grid.cells.filter((c): c is ColorKey => c !== null);
          for (const c of optColors) {
            expect(stimColors.has(c)).toBe(true);
          }
        }
      }
    }
  });

  test('puzzle rect-cut: çeldiriciler en-boy oranında ≥%30 farklı veya farklı şekil türünde', () => {
    const rectCutCounts: Record<number, number> = { 1: 0, 2: 0 };

    for (const d of [1, 2, 3, 4, 5]) {
      for (let seed = 1; seed <= SEEDS; seed++) {
        const q = generateQuestion(mulberry32(seed), 'puzzle', d);
        if (d <= 2 && !['jigsaw', 'picture-jigsaw', 'piece-place'].includes(q.variant)) rectCutCounts[d] += q.variant === 'rect-cut' ? 1 : -SEEDS;
        if (q.variant !== 'rect-cut') continue;

        const polys = q.options.map((o) => {
          if (o.type !== 'puzzlePiece') throw new Error('puzzlePiece seçeneği bekleniyordu');
          return cleanPoly(o.piece.points);
        });
        const correct = polys[q.answerIndex];
        const correctKind = shapeKind(correct);
        const r1 = aspectRatio(correct);

        polys.forEach((dist, idx) => {
          if (idx === q.answerIndex) return;
          const distKind = shapeKind(dist);
          if (distKind === correctKind) {
            const r2 = aspectRatio(dist);
            const ratioDiff = Math.max(r1 / r2, r2 / r1);
            expect(ratioDiff).toBeGreaterThanOrEqual(1.3);
          }
        });
      }
    }

    // Kolay düzeyde klasik yapboz yalnız dik kesimlidir (başka klasik tip sayacı eksiye düşürür).
    expect(rectCutCounts[1]).toBeGreaterThan(SEEDS / 4);
    expect(rectCutCounts[2]).toBeGreaterThan(SEEDS / 4);
  });

  test('puzzle angled-cut d5: üçgen boşlukta tüm çeldiriciler üçgen ve açı/yönelimle ayrışır', () => {
    let triangleTargets = 0;

    for (let seed = 1; seed <= SEEDS; seed++) {
      const q = generateQuestion(mulberry32(seed), 'puzzle', 5);
      if (['jigsaw', 'picture-jigsaw', 'piece-place'].includes(q.variant)) continue;
      expect(q.variant).toBe('angled-cut');
      expect(q.stimulus.type).toBe('puzzle');
      if (q.stimulus.type !== 'puzzle') continue;

      const polys = q.options.map((o) => {
        if (o.type !== 'puzzlePiece') throw new Error('puzzlePiece seçeneği bekleniyordu');
        return cleanPoly(o.piece.points);
      });
      const correct = polys[q.answerIndex];
      if (correct.length !== 3) continue;

      triangleTargets++;
      polys.forEach((dist, idx) => {
        if (idx === q.answerIndex) return;
        expect(dist).toHaveLength(3);
        expect(trianglesDifferInAngleOrOrientation(correct, dist)).toBe(true);
      });
    }

    expect(triangleTargets).toBeGreaterThan(0);
  });
});
