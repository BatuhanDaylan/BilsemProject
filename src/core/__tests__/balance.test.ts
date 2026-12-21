import { generateBalance } from '../gen/balance';
import { mulberry32 } from '../random';
import {
  balanceChoiceVisualKey,
  balanceEquationFits,
  balanceFits,
  balanceWeightsProportional,
  solveBalanceWeights,
} from './solvers/balance';

describe('balance (Figürsel Eşitlik) üreteci', () => {
  test.each([1, 2, 3, 4, 5])('zorluk %i: 200 tohumda tek doğru cevap ve tek türlü ağırlık oranı', (d) => {
    for (let seed = 1; seed <= 200; seed++) {
      const q = generateBalance(mulberry32(seed), d);
      expect(q.skill).toBe('balance');
      expect(q.difficulty).toBe(d);
      expect(['balance', 'balanceEquation']).toContain(q.stimulus.type);
      if (q.stimulus.type === 'balanceEquation') {
        const stim = q.stimulus;
        expect(q.options).toHaveLength(4);
        const vals = q.options.map((o) => {
          if (o.type !== 'number') throw new Error('balanceEquation seçeneği number olmalı');
          return o.value;
        });
        expect(new Set(vals).size).toBe(4);
        const fitting = vals.map((v, i) => (balanceEquationFits(stim, v) ? i : -1)).filter((i) => i >= 0);
        expect(fitting).toEqual([q.answerIndex]);
        continue;
      }
      if (q.stimulus.type !== 'balance') continue;

      const stim = q.stimulus;
      if (d <= 2) {
        expect(stim.scales).toHaveLength(1);
      } else {
        expect(stim.scales.length).toBeGreaterThanOrEqual(2);
      }

      const { symbols, valid } = solveBalanceWeights(stim);
      expect(symbols.length).toBe(d <= 2 ? 2 : 3);
      expect(valid.length).toBeGreaterThan(0);
      expect(balanceWeightsProportional(valid)).toBe(true);

      expect(q.options).toHaveLength(4);
      const pans = q.options.map((o) => {
        if (o.type !== 'balancePan') throw new Error('balancePan seçeneği bekleniyordu');
        expect(o.items.length).toBeGreaterThanOrEqual(1);
        expect(o.items.length).toBeLessThanOrEqual(5);
        return o.items;
      });

      const keys = pans.map(balanceChoiceVisualKey);
      expect(new Set(keys).size).toBe(4);
      expect(keys).not.toContain(balanceChoiceVisualKey(stim.queryLeft));

      const fitting = pans.map((items, i) => (balanceFits(stim, items) ? i : -1)).filter((i) => i >= 0);
      expect(fitting).toEqual([q.answerIndex]);
    }
  });

  test('sabit RNG ile sonlanır ve geçerli soru üretir', () => {
    for (const val of [0, 0.5, 0.99]) {
      const stuck = () => val;
      for (const d of [1, 2, 3, 4, 5]) {
        const q = generateBalance(stuck, d);
        expect(q.skill).toBe('balance');
        expect(q.options).toHaveLength(4);
        if (q.stimulus.type === 'balanceEquation') {
          const stim = q.stimulus;
          const vals = q.options.map((o) => {
            if (o.type !== 'number') throw new Error('number bekleniyordu');
            return o.value;
          });
          expect(new Set(vals).size).toBe(4);
          const fitting = vals.map((v, i) => (balanceEquationFits(stim, v) ? i : -1)).filter((i) => i >= 0);
          expect(fitting).toEqual([q.answerIndex]);
          continue;
        }
        if (q.stimulus.type !== 'balance') throw new Error('balance bekleniyordu');
        const stim = q.stimulus;
        const pans = q.options.map((o) => {
          if (o.type !== 'balancePan') throw new Error('balancePan bekleniyordu');
          return o.items;
        });
        expect(new Set(pans.map(balanceChoiceVisualKey)).size).toBe(4);
        const fitting = pans.map((items, i) => (balanceFits(stim, items) ? i : -1)).filter((i) => i >= 0);
        expect(fitting).toEqual([q.answerIndex]);
      }
    }
  });
});
