import { ODD_CHIRAL_SHAPES, ODD_POLYGON_SIDES, generateOdd } from '../gen/odd';
import { mulberry32 } from '../random';
import type { OddItem } from '../types';
import { oddChoiceVisualKey, oddFits } from './solvers/odd';

describe('odd (Farklı Olanı Bul) üreteci', () => {
  test.each([1, 2, 3, 4, 5])('zorluk %i: 200 tohumda tek doğru cevap ve görsel benzersizlik', (d) => {
    const expectedCount = d >= 5 ? 5 : 4;
    for (let seed = 1; seed <= 200; seed++) {
      const q = generateOdd(mulberry32(seed), d);
      expect(q.skill).toBe('odd');
      expect(q.difficulty).toBe(d);
      expect(q.prompt).toBe('Hangisi diğerlerinden farklı?');
      expect(q.stimulus).toEqual({ type: 'odd' });
      expect(q.options).toHaveLength(expectedCount);

      const items = q.options.map((o) => {
        if (o.type !== 'oddItem') throw new Error('odd seçeneği oddItem olmalı');
        return o.item;
      });
      expect(new Set(items.map(oddChoiceVisualKey)).size).toBe(expectedCount);

      const fitting = q.options.map((o, i) => (oddFits(q, o) ? i : -1)).filter((i) => i >= 0);
      expect(fitting).toEqual([q.answerIndex]);
    }
  });

  test('zorluk kuralları çeşitliliği: şekil, renk, nokta, kiral ayna ve bileşik kurallar üretilir', () => {
    let d1Shape = 0;
    let d1Color = 0;
    let d2Dots = 0;
    let d2Sides = 0;
    let d3Mirror = 0;
    let d4DotsSides = 0;
    let d4Inner = 0;
    let d5DotsSides = 0;
    let d5Inner = 0;
    let d5Mirror = 0;

    const itemsOf = (q: ReturnType<typeof generateOdd>): OddItem[] =>
      q.options.map((o) => {
        if (o.type !== 'oddItem') throw new Error('oddItem bekleniyordu');
        return o.item;
      });

    for (let seed = 1; seed <= 200; seed++) {
      const q1 = itemsOf(generateOdd(mulberry32(seed), 1));
      if (new Set(q1.map((x) => x.shape)).size === 2) d1Shape++;
      if (new Set(q1.map((x) => x.color)).size === 2) d1Color++;

      const q2 = itemsOf(generateOdd(mulberry32(seed), 2));
      if (q2.some((x) => x.dots > 0)) d2Dots++;
      else d2Sides++;

      const q3 = itemsOf(generateOdd(mulberry32(seed), 3));
      expect(ODD_CHIRAL_SHAPES).toContain(q3[0].shape);
      expect(q3.filter((x) => x.mirrored).length === 1 || q3.filter((x) => !x.mirrored).length === 1).toBe(true);
      d3Mirror++;

      const q4 = itemsOf(generateOdd(mulberry32(seed), 4));
      if (q4.some((x) => x.dots > 0)) {
        d4DotsSides++;
        const valid = q4.filter((x) => ODD_POLYGON_SIDES[x.shape] === x.dots);
        expect(valid).toHaveLength(3);
      } else {
        d4Inner++;
        const valid = q4.filter((x) => x.innerShape === x.shape);
        expect(valid).toHaveLength(3);
      }

      const q5 = itemsOf(generateOdd(mulberry32(seed), 5));
      if (q5.some((x) => x.dots > 0)) {
        d5DotsSides++;
        const valid = q5.filter((x) => ODD_POLYGON_SIDES[x.shape] === x.dots);
        expect(valid).toHaveLength(4);
      } else if (q5.some((x) => x.innerShape !== undefined)) {
        d5Inner++;
        const valid = q5.filter((x) => x.innerShape === x.shape);
        expect(valid).toHaveLength(4);
      } else {
        d5Mirror++;
        expect(ODD_CHIRAL_SHAPES).toContain(q5[0].shape);
      }
    }

    expect(d1Shape).toBeGreaterThan(0);
    expect(d1Color).toBeGreaterThan(0);
    expect(d2Dots).toBeGreaterThan(0);
    expect(d2Sides).toBeGreaterThan(0);
    expect(d3Mirror).toBe(200);
    expect(d4DotsSides).toBeGreaterThan(0);
    expect(d4Inner).toBeGreaterThan(0);
    expect(d5DotsSides).toBeGreaterThan(0);
    expect(d5Inner).toBeGreaterThan(0);
    expect(d5Mirror).toBeGreaterThan(0);
  });

  test('aynı tohum aynı soruyu üretir', () => {
    expect(generateOdd(mulberry32(19), 4)).toEqual(generateOdd(mulberry32(19), 4));
  });

  test('sabit RNG ile de sonlanır ve geçerli tek cevap üretir', () => {
    for (const val of [0, 0.1, 0.5, 0.99]) {
      const stuck = () => val;
      for (const d of [1, 2, 3, 4, 5]) {
        const q = generateOdd(stuck, d);
        expect(q.options).toHaveLength(d >= 5 ? 5 : 4);
        const fitting = q.options.map((o, i) => (oddFits(q, o) ? i : -1)).filter((i) => i >= 0);
        expect(fitting).toEqual([q.answerIndex]);
      }
    }
  });
});
