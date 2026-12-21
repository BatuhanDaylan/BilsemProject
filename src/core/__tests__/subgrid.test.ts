import { generateSubgrid } from '../gen/subgrid';
import { mulberry32 } from '../random';
import type { SubgridPatch } from '../types';
import { subgridChoiceVisualKey, subgridFits } from './solvers/subgrid';

const CLASSIC = ['color-only', 'symbol'];

describe('subgrid (Desen Tarama) üreteci', () => {
  test.each([1, 2, 3, 4, 5])('zorluk %i: 200 tohumda tek doğru cevap ve görsel benzersizlik', (d) => {
    const expectedSize = [3, 4, 4, 5, 6][d - 1];
    let classic = 0;

    for (let seed = 1; seed <= 200; seed++) {
      const q = generateSubgrid(mulberry32(seed), d);
      expect(q.skill).toBe('subgrid');
      expect(q.difficulty).toBe(d);
      // Bu dosya klasik tipi denetler; yeni tipler generators.test.ts'teki bağımsız çözücüyle denetlenir.
      if (!CLASSIC.includes(q.variant ?? '')) continue;
      classic++;
      if (q.stimulus.type !== 'subgrid') throw new Error('subgrid bekleniyordu');
      const stim = q.stimulus;

      expect(stim.size).toBe(expectedSize);
      expect(stim.cells).toHaveLength(expectedSize * expectedSize);
      expect(q.options).toHaveLength(4);

      const patches = q.options.map((o) => {
        if (o.type !== 'subgridPatch') throw new Error('subgridPatch seçeneği bekleniyordu');
        return o.cells;
      });
      expect(new Set(patches.map(subgridChoiceVisualKey)).size).toBe(4);

      const fitting = patches.map((p, i) => (subgridFits(stim, p) ? i : -1)).filter((i) => i >= 0);
      expect(fitting).toEqual([q.answerIndex]);

      if (d <= 2) {
        expect(stim.cells.every((c) => c.symbol === undefined)).toBe(true);
      } else {
        expect(stim.cells.some((c) => c.symbol !== undefined)).toBe(true);
      }
    }
    expect(classic).toBeGreaterThan(50);
  });

  test('yüksek zorlukta (4-5) doğru cevap büyük ızgaradaki bir pencerenin renklerini koruyup sembolünü değiştirir', () => {
    const patchColors = (p: SubgridPatch) => p.map((c) => c.color).join(',');
    for (const d of [4, 5]) {
      for (let seed = 1; seed <= 100; seed++) {
        const q = generateSubgrid(mulberry32(seed), d);
        if (!CLASSIC.includes(q.variant ?? '')) continue;
        if (q.stimulus.type !== 'subgrid') throw new Error('subgrid bekleniyordu');
        const ans = q.options[q.answerIndex];
        if (ans.type !== 'subgridPatch') throw new Error('subgridPatch bekleniyordu');

        const { size, cells } = q.stimulus;
        const windowColors = new Set<string>();
        for (let r = 0; r <= size - 2; r++) {
          for (let c = 0; c <= size - 2; c++) {
            windowColors.add(
              [
                cells[r * size + c].color,
                cells[r * size + c + 1].color,
                cells[(r + 1) * size + c].color,
                cells[(r + 1) * size + c + 1].color,
              ].join(','),
            );
          }
        }
        expect(windowColors.has(patchColors(ans.cells))).toBe(true);
      }
    }
  });

  test('sabit RNG ile sonlanır ve geçerli soru üretir', () => {
    for (const val of [0.6, 0.8, 0.99]) {
      const stuck = () => val;
      for (const d of [1, 2, 3, 4, 5]) {
        const q = generateSubgrid(stuck, d);
        expect(q.skill).toBe('subgrid');
        expect(q.options).toHaveLength(4);
        if (q.stimulus.type !== 'subgrid') throw new Error('subgrid bekleniyordu');
        const stim = q.stimulus;
        const patches = q.options.map((o) => {
          if (o.type !== 'subgridPatch') throw new Error('subgridPatch bekleniyordu');
          return o.cells;
        });
        expect(new Set(patches.map(subgridChoiceVisualKey)).size).toBe(4);
        const fitting = patches.map((p, i) => (subgridFits(stim, p) ? i : -1)).filter((i) => i >= 0);
        expect(fitting).toEqual([q.answerIndex]);
      }
    }
  });
});
