import { generateQuestion } from '../generators';
import { mulberry32 } from '../random';
import { cubesFits, isUnambiguousHeightMap, sumHeights } from './solvers/cubes';

describe('cubes (Küp Sayma) üreteci', () => {
  test('400 tohum × zorluk 1-5: tek doğru seçenek, belirsizlik yok ve zorluk artar', () => {
    // Klasik "Kaç küp var?" tipi; diğer küp tipleri solvers/cubeKinds.ts ile generators.test'te denetlenir.
    const avgByDiff: Record<number, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    const count: Record<number, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };

    for (let seed = 1; seed <= 400; seed++) {
      for (const d of [1, 2, 3, 4, 5]) {
        const q = generateQuestion(mulberry32(seed), 'cubes', d);
        if (q.variant !== 'stack-count') continue;
        count[d]++;
        expect(q.skill).toBe('cubes');
        expect(q.stimulus.type).toBe('cubes');
        if (q.stimulus.type !== 'cubes') continue;

        const { heights } = q.stimulus;
        expect(isUnambiguousHeightMap(heights)).toBe(true);
        const rows = heights.length;
        const cols = heights[0].length;
        if (d <= 2) {
          expect(rows).toBe(2);
          expect(cols).toBe(2);
        } else {
          expect(rows).toBe(3);
          expect(cols).toBe(3);
        }
        expect(heights[rows - 1][0]).toBeGreaterThanOrEqual(1);
        expect(heights[0][cols - 1]).toBeGreaterThanOrEqual(1);

        const total = sumHeights(heights);
        avgByDiff[d] += total;

        expect(q.options).toHaveLength(4);
        const values = q.options.map((o) => {
          if (o.type !== 'number') throw new Error('cubes seçeneği number olmalı');
          expect(Number.isInteger(o.value)).toBe(true);
          expect(o.value).toBeGreaterThanOrEqual(1);
          expect(Math.abs(o.value - total)).toBeLessThanOrEqual(3);
          return o.value;
        });

        expect(new Set(values).size).toBe(4);
        const fitting = values.map((v, i) => (cubesFits(heights, v) ? i : -1)).filter((i) => i >= 0);
        expect(fitting).toEqual([q.answerIndex]);
      }
    }

    for (const d of [1, 2, 3, 4, 5]) {
      expect(count[d]).toBeGreaterThan(30);
      avgByDiff[d] /= count[d];
    }
    expect(avgByDiff[2]).toBeGreaterThan(avgByDiff[1]);
    expect(avgByDiff[4]).toBeGreaterThan(avgByDiff[3]);
    expect(avgByDiff[5]).toBeGreaterThan(avgByDiff[4]);
  });

  test('sabit RNG ile de sonlanır ve geçerli soru üretir', () => {
    for (const val of [0.71, 0.8, 0.9, 0.99]) {
      const stuck = () => val;
      for (const d of [1, 2, 3, 4, 5]) {
        const q = generateQuestion(stuck, 'cubes', d);
        expect(q.skill).toBe('cubes');
        expect(q.stimulus.type).toBe('cubes');
        if (q.stimulus.type !== 'cubes') continue;
        expect(isUnambiguousHeightMap(q.stimulus.heights)).toBe(true);
        expect(q.options).toHaveLength(4);

        const values = q.options.map((o) => {
          if (o.type !== 'number') throw new Error('cubes seçeneği number olmalı');
          expect(o.value).toBeGreaterThanOrEqual(1);
          return o.value;
        });
        expect(new Set(values).size).toBe(4);
        const fitting = values
          .map((v, i) => (cubesFits(q.stimulus.type === 'cubes' ? q.stimulus.heights : [], v) ? i : -1))
          .filter((i) => i >= 0);
        expect(fitting).toEqual([q.answerIndex]);
      }
    }
  });
});
