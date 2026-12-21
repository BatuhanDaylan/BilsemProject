import { generateQuestion } from '../generators';
import { shapeKey } from '../gridShapes';
import { mulberry32 } from '../random';
import type { DotCluster, Figure, Grid, OverlapFigure } from '../types';

function gridHamming(a: Grid, b: Grid): number {
  const setA = new Set(a.lit);
  const setB = new Set(b.lit);
  let diff = 0;
  for (const x of setA) if (!setB.has(x)) diff++;
  for (const x of setB) if (!setA.has(x)) diff++;
  return diff;
}

function isConnected4(g: Grid): boolean {
  if (g.lit.length <= 1) return true;
  const n = g.size;
  const set = new Set(g.lit);
  const seen = new Set<number>([g.lit[0]]);
  const stack = [g.lit[0]];
  while (stack.length > 0) {
    const cur = stack.pop()!;
    const r = Math.floor(cur / n);
    const c = cur % n;
    for (const [nr, nc] of [
      [r - 1, c],
      [r + 1, c],
      [r, c - 1],
      [r, c + 1],
    ]) {
      if (nr >= 0 && nr < n && nc >= 0 && nc < n) {
        const idx = nr * n + nc;
        if (set.has(idx) && !seen.has(idx)) {
          seen.add(idx);
          stack.push(idx);
        }
      }
    }
  }
  return seen.size === g.lit.length;
}

function hasDegreeThree(g: Grid): boolean {
  const n = g.size;
  const set = new Set(g.lit);
  for (const idx of g.lit) {
    const r = Math.floor(idx / n);
    const c = idx % n;
    let deg = 0;
    if (r > 0 && set.has((r - 1) * n + c)) deg++;
    if (r + 1 < n && set.has((r + 1) * n + c)) deg++;
    if (c > 0 && set.has(r * n + c - 1)) deg++;
    if (c + 1 < n && set.has(r * n + c + 1)) deg++;
    if (deg >= 3) return true;
  }
  return false;
}

function overlapAttrDiff(a: OverlapFigure, b: OverlapFigure): number {
  return (a.shape !== b.shape ? 1 : 0) + (a.color !== b.color ? 1 : 0) + (a.fill !== b.fill ? 1 : 0);
}

const figKey = (f: Figure) => `${f.shape}:${f.color}:${f.rotation}`;

describe('çeldirici ve zorluk kalitesi (generators.ts)', () => {
  test.each([1, 2, 3, 4, 5])('1. sayı örüntüsü (d=%i): gösterilen terim yok ve ≥2 çeldirici doğru yönde', (d) => {
    for (let seed = 1; seed <= 200; seed++) {
      const q = generateQuestion(mulberry32(seed), 'number', d);
      expect(['numbers', 'numberTable', 'numberMachine', 'shapeNumber']).toContain(q.stimulus.type);
      if (q.stimulus.type !== 'numbers') continue;

      const items = q.stimulus.items;
      const missing = items.findIndex((x) => x === null);
      expect(missing).toBeGreaterThan(0);

      const shown = items.filter((x): x is number => x !== null);
      const shownSet = new Set(shown);
      const prev = items[missing - 1]!;

      const values = q.options.map((o) => {
        if (o.type !== 'number') throw new Error('number seçeneği bekleniyordu');
        return o.value;
      });
      const correct = values[q.answerIndex];
      const distractors = values.filter((_, i) => i !== q.answerIndex);

      for (const val of distractors) {
        expect(shownSet.has(val)).toBe(false);
        expect(val).toBeGreaterThan(0);
      }

      if (correct > prev) {
        expect(distractors.filter((v) => v > prev).length).toBeGreaterThanOrEqual(2);
      } else {
        expect(distractors.filter((v) => v < prev).length).toBeGreaterThanOrEqual(2);
      }
    }
  });

  test.each([1, 2, 3, 4, 5])('2. ayna grid (d=%i): ≥2 çeldirici doğruya Hamming ≤2, en fazla 1 orijinal', (d) => {
    let checked = 0;
    for (let seed = 1; seed <= 200; seed++) {
      const q = generateQuestion(mulberry32(seed), 'mirror', d);
      if (q.variant !== 'grid' || q.stimulus.type !== 'shape') continue;
      checked++;

      const origKey = shapeKey(q.stimulus.grid);
      const grids = q.options.map((o) => {
        if (o.type !== 'grid') throw new Error('grid seçeneği bekleniyordu');
        return o.grid;
      });
      const correct = grids[q.answerIndex];
      const distractors = grids.filter((_, i) => i !== q.answerIndex);

      const nearCount = distractors.filter((g) => gridHamming(g, correct) <= 2).length;
      expect(nearCount).toBeGreaterThanOrEqual(2);

      const origCount = distractors.filter((g) => shapeKey(g) === origKey).length;
      expect(origCount).toBeLessThanOrEqual(1);
    }
    expect(checked).toBeGreaterThan(0);
  });

  test('3. ayna compound (d=5): en az bir çeldiricide üst katman doğru yansıtılmış, başka katman yansıtılmamış', () => {
    let checked = 0;
    for (let seed = 1; seed <= 200; seed++) {
      const q = generateQuestion(mulberry32(seed), 'mirror', 5);
      if (q.variant !== 'compound' || q.stimulus.type !== 'compoundShape') continue;
      checked++;

      const base = q.stimulus.shape;
      expect(base.layers).toHaveLength(3);
      const shapes = q.options.map((o) => {
        if (o.type !== 'compoundShape') throw new Error('compoundShape seçeneği bekleniyordu');
        return o.shape;
      });
      const distractors = shapes.filter((_, i) => i !== q.answerIndex);

      const hasTopMirroredOtherUnmirrored = distractors.some((s) => {
        const sameMeta = s.layers.every(
          (l, i) => l.piece === base.layers[i].piece && l.color === base.layers[i].color && l.flipY === base.layers[i].flipY,
        );
        if (!sameMeta) return false;
        const topCorrect = s.layers[0].flipX === !base.layers[0].flipX;
        const someOtherUnmirrored = s.layers.slice(1).some((l, idx) => l.flipX === base.layers[idx + 1].flipX);
        return topCorrect && someOtherUnmirrored;
      });
      expect(hasTopMirroredOtherUnmirrored).toBe(true);
    }
    expect(checked).toBeGreaterThan(0);
  });

  test.each([1, 2, 3, 4, 5])('4. döndürme grid-rotate (d=%i): tüm seçenekler aynı kare sayısı ve 4-bağlı', (d) => {
    for (let seed = 1; seed <= 200; seed++) {
      const q = generateQuestion(mulberry32(seed), 'rotation', d);
      if (q.variant !== 'grid-rotate') continue; // diğer döndürme tipleri generators.test'te çözücüyle denetlenir
      expect(q.stimulus.type).toBe('shape');
      if (q.stimulus.type !== 'shape') continue;

      const targetCount = q.stimulus.grid.lit.length;
      const grids = q.options.map((o) => {
        if (o.type !== 'grid') throw new Error('grid seçeneği bekleniyordu');
        return o.grid;
      });
      for (let i = 0; i < grids.length; i++) {
        expect(grids[i].lit.length).toBe(targetCount);
        expect(isConnected4(grids[i])).toBe(true);
        if (d <= 2 && i !== q.answerIndex) {
          expect(hasDegreeThree(grids[i])).toBe(false);
        }
      }
    }
  });

  test('5. şekil örüntüsü zorluk sırası: rotate d2≠d3 ve d4 ortada ?, block d3 şablonu d2 (AABB) ile aynı değil', () => {
    const rotSteps: Record<number, Set<number>> = { 2: new Set(), 3: new Set(), 4: new Set() };
    let d4MiddleMissing = 0;
    const blockSignatures: Record<number, Set<string>> = { 2: new Set(), 3: new Set() };

    for (let seed = 1; seed <= 200; seed++) {
      for (const d of [2, 3, 4]) {
        const q = generateQuestion(mulberry32(seed), 'pattern', d);
        if (q.stimulus.type !== 'sequence') continue;
        const opt = q.options[q.answerIndex];
        if (opt.type !== 'figure') continue;
        const missing = q.stimulus.items.findIndex((x) => x === null);
        const full = q.stimulus.items.map((f) => f ?? opt.figure);

        if (q.variant === 'rotate') {
          const step = (full[1].rotation - full[0].rotation + 360) % 360;
          rotSteps[d].add(step);
          if (d === 4 && missing < full.length - 1) d4MiddleMissing++;
        }

        if (q.variant === 'block' && (d === 2 || d === 3)) {
          const firstIds = new Map<string, number>();
          const norm = full
            .map((f) => {
              const k = figKey(f);
              if (!firstIds.has(k)) firstIds.set(k, firstIds.size);
              return firstIds.get(k)!;
            })
            .join('');
          blockSignatures[d].add(norm);
        }
      }
    }

    expect([...rotSteps[2]]).toEqual([90]);
    expect([...rotSteps[3]]).toEqual([270]);
    expect(d4MiddleMissing).toBeGreaterThan(0);

    expect([...blockSignatures[2]]).toEqual(['0011001']);
    expect(blockSignatures[3].size).toBeGreaterThan(0);
    expect([...blockSignatures[3]]).not.toEqual(['0011001']);
    expect(blockSignatures[3].has('00100100') || blockSignatures[3].has('01101101')).toBe(true);
  });

  test('6. matris dots (d=5): d4 tek renk iken d5 ek renk boyutu (latin kare) ve renk çeldiricisi içerir', () => {
    let d4Count = 0;
    let d5Count = 0;
    for (let seed = 1; seed <= 200; seed++) {
      const q4 = generateQuestion(mulberry32(seed), 'matrix', 4);
      if (q4.variant === 'dots' && q4.stimulus.type === 'dotMatrix') {
        d4Count++;
        const shown4 = q4.stimulus.cells.filter((c): c is DotCluster => c !== null);
        expect(new Set(shown4.map((c) => c.color)).size).toBe(1);
      }

      const q5 = generateQuestion(mulberry32(seed), 'matrix', 5);
      if (q5.variant === 'dots' && q5.stimulus.type === 'dotMatrix') {
        d5Count++;
        const cells = q5.stimulus.cells;
        const shown5 = cells.filter((c): c is DotCluster => c !== null);
        expect(new Set(shown5.map((c) => c.color)).size).toBe(3);
        expect(new Set([cells[0]!.color, cells[1]!.color, cells[2]!.color]).size).toBe(3);
        expect(new Set([cells[3]!.color, cells[4]!.color, cells[5]!.color]).size).toBe(3);
        expect(new Set([cells[0]!.color, cells[3]!.color, cells[6]!.color]).size).toBe(3);
        expect(new Set([cells[1]!.color, cells[4]!.color, cells[7]!.color]).size).toBe(3);

        const clusters = q5.options.map((o) => {
          if (o.type !== 'dotCluster') throw new Error('dotCluster seçeneği bekleniyordu');
          return o.cluster;
        });
        const correct = clusters[q5.answerIndex];
        const distractors = clusters.filter((_, i) => i !== q5.answerIndex);
        expect(
          distractors.some((x) => x.count === correct.count && x.corner === correct.corner && x.color !== correct.color),
        ).toBe(true);
      }
    }
    expect(d4Count).toBeGreaterThan(0);
    expect(d5Count).toBeGreaterThan(0);
  });

  test('7. benzetme overlap (d=5): ek renk dönüşümü içerir ve en az bir çeldirici doğruya tek farkla yakın', () => {
    let d23Count = 0;
    let d5Count = 0;
    for (let seed = 1; seed <= 200; seed++) {
      for (const d of [2, 3, 5]) {
        const q = generateQuestion(mulberry32(seed), 'analogy', d);
        if (q.variant !== 'overlap' || q.stimulus.type !== 'overlapAnalogy') continue;

        const { a, b } = q.stimulus;
        const figs = q.options.map((o) => {
          if (o.type !== 'overlapFigure') throw new Error('overlapFigure seçeneği bekleniyordu');
          return o.figure;
        });
        const correct = figs[q.answerIndex];
        const distractors = figs.filter((_, i) => i !== q.answerIndex);

        if (d <= 3) {
          d23Count++;
          expect(b.color).toBe(a.color);
        } else {
          d5Count++;
          expect(b.color).not.toBe(a.color);
          expect(correct.color).toBe(b.color);
          expect(distractors.some((f) => overlapAttrDiff(f, correct) === 1)).toBe(true);
          expect(
            distractors.some((f) => f.shape === correct.shape && f.fill === correct.fill && f.color !== correct.color),
          ).toBe(true);
          expect(
            distractors.some((f) => f.shape === correct.shape && f.color === correct.color && f.fill !== correct.fill),
          ).toBe(true);
        }
      }
    }
    expect(d23Count).toBeGreaterThan(0);
    expect(d5Count).toBeGreaterThan(0);
  });
});
