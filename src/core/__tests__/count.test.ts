import { generateQuestion } from '../generators';
import { mulberry32 } from '../random';
import { countFits, countShapesFromSegments } from './solvers/count';

describe('count (Şekil Sayma) üreteci', () => {
  test('300 tohum × zorluk 1-5: bağımsız çözücüyle tek doğru cevap ve artan zorluk', () => {
    const avgByDiff: Record<number, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    const n: Record<number, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    const seen = {
      d1Count2: false,
      d2Count5: false,
      d3Square8: false,
      d3Triangle: false,
      d4Square14: false,
      d4Triangle: false,
      d5Square14: false,
      d5Triangle: false,
    };

    for (let seed = 1; seed <= 300; seed++) {
      for (const d of [1, 2, 3, 4, 5]) {
        const q = generateQuestion(mulberry32(seed), 'count', d);
        expect(q.skill).toBe('count');
        if (q.variant === 'objects' || q.variant === 'picture-shapes') continue; // nesne ve resimdeki şekil sayma: generators.test'te bağımsız çözücüyle
        if (q.stimulus.type !== 'count') throw new Error('count uyaranı bekleniyordu');

        const stim = q.stimulus;
        expect(q.prompt).toBe(
          stim.target === 'square' ? 'Resimde kaç tane kare var?' : 'Resimde kaç tane üçgen var?',
        );
        expect(stim.segments.length).toBeGreaterThanOrEqual(3);

        const expected = countShapesFromSegments(stim.target, stim.segments);
        expect(expected).toBeGreaterThanOrEqual(1);
        avgByDiff[d] += expected;
        n[d]++;

        if (d === 1 && stim.target === 'square' && expected === 2) seen.d1Count2 = true;
        if (d === 2 && stim.target === 'square' && expected === 5) seen.d2Count5 = true;
        if (d === 3 && stim.target === 'square' && expected === 8) seen.d3Square8 = true;
        if (d === 3 && stim.target === 'triangle') seen.d3Triangle = true;
        if (d === 4 && stim.target === 'square' && expected === 14) seen.d4Square14 = true;
        if (d === 4 && stim.target === 'triangle') seen.d4Triangle = true;
        if (d === 5 && stim.target === 'square' && expected === 14) seen.d5Square14 = true;
        if (d === 5 && stim.target === 'triangle') seen.d5Triangle = true;

        expect(q.options).toHaveLength(4);
        const values = q.options.map((o) => {
          if (o.type !== 'number') throw new Error('count seçeneği number olmalı');
          expect(Number.isInteger(o.value)).toBe(true);
          expect(o.value).toBeGreaterThanOrEqual(1);
          expect(Math.abs(o.value - expected)).toBeLessThanOrEqual(3);
          return o.value;
        });

        expect(new Set(values).size).toBe(4);
        const fitting = values.map((v, i) => (countFits(stim, v) ? i : -1)).filter((i) => i >= 0);
        expect(fitting).toEqual([q.answerIndex]);
      }
    }

    expect(seen.d1Count2).toBe(true);
    expect(seen.d2Count5).toBe(true);
    expect(seen.d3Square8).toBe(true);
    expect(seen.d3Triangle).toBe(true);
    expect(seen.d4Square14).toBe(true);
    expect(seen.d4Triangle).toBe(true);
    expect(seen.d5Square14).toBe(true);
    expect(seen.d5Triangle).toBe(true);

    for (const d of [1, 2, 3, 4, 5]) avgByDiff[d] /= n[d];
    expect(avgByDiff[2]).toBeGreaterThan(avgByDiff[1]);
    expect(avgByDiff[3]).toBeGreaterThan(avgByDiff[2]);
    expect(avgByDiff[4]).toBeGreaterThan(avgByDiff[3]);
    expect(avgByDiff[5]).toBeGreaterThan(avgByDiff[4]);
  });

  test('sabit RNG ile de sonlanır ve geçerli soru üretir', () => {
    for (const val of [0.36, 0.5, 0.75, 0.99]) {
      const stuck = () => val;
      for (const d of [1, 2, 3, 4, 5]) {
        const q = generateQuestion(stuck, 'count', d);
        expect(q.skill).toBe('count');
        if (q.variant === 'objects' || q.variant === 'picture-shapes') continue; // nesne ve resimdeki şekil sayma: generators.test'te bağımsız çözücüyle
        if (q.stimulus.type !== 'count') throw new Error('count uyaranı bekleniyordu');

        const stim = q.stimulus;
        expect(q.options).toHaveLength(4);
        const values = q.options.map((o) => {
          if (o.type !== 'number') throw new Error('count seçeneği number olmalı');
          expect(o.value).toBeGreaterThanOrEqual(1);
          return o.value;
        });
        expect(new Set(values).size).toBe(4);
        const fitting = values.map((v, i) => (countFits(stim, v) ? i : -1)).filter((i) => i >= 0);
        expect(fitting).toEqual([q.answerIndex]);
      }
    }
  });
});
