import { generateQuestion } from '../generators';
import { mulberry32 } from '../random';
import { assembleChoiceKey, assembleFits, splitQuadrants } from './solvers/assemble';

describe('assemble (Parçaları Birleştir) üreteci', () => {
  test('200 tohum × zorluk 1-5: tek doğru seçenek, benzersiz seçenekler ve permütasyon != özdeşlik', () => {
    for (let seed = 1; seed <= 200; seed++) {
      for (const d of [1, 2, 3, 4, 5]) {
        const q = generateQuestion(mulberry32(seed), 'assemble', d);
        expect(q.skill).toBe('assemble');
        expect(q.stimulus.type).toBe('assemble');
        if (q.stimulus.type !== 'assemble') continue;

        expect(q.stimulus.pieces).toHaveLength(4);
        expect(q.stimulus.allowRotation).toBe(d >= 4);
        expect(q.options).toHaveLength(4);

        const grids = q.options.map((o) => {
          if (o.type !== 'assembleGrid') throw new Error('assemble seçeneği assembleGrid olmalı');
          return o.grid;
        });

        expect(new Set(grids.map(assembleChoiceKey)).size).toBe(4);

        const fitting = grids
          .map((g, i) => (assembleFits(q.stimulus.type === 'assemble' ? q.stimulus.pieces : [], q.stimulus.type === 'assemble' ? q.stimulus.allowRotation : false, g) ? i : -1))
          .filter((i) => i >= 0);
        expect(fitting).toEqual([q.answerIndex]);

        const correctQuads = splitQuadrants(grids[q.answerIndex]);
        const sameOrder = q.stimulus.pieces.every(
          (p, idx) => assembleChoiceKey(p) === assembleChoiceKey(correctQuads[idx]),
        );
        expect(sameOrder).toBe(false);

        if (d >= 4) {
          expect(assembleFits(q.stimulus.pieces, false, grids[q.answerIndex])).toBe(false);
        }
      }
    }
  });

  test('sabit RNG ile de sonlanır ve geçerli soru üretir', () => {
    for (const val of [0, 0.1, 0.5, 0.99]) {
      const stuck = () => val;
      for (const d of [1, 2, 3, 4, 5]) {
        const q = generateQuestion(stuck, 'assemble', d);
        expect(q.skill).toBe('assemble');
        expect(q.stimulus.type).toBe('assemble');
        if (q.stimulus.type !== 'assemble') continue;
        expect(q.options).toHaveLength(4);

        const grids = q.options.map((o) => {
          if (o.type !== 'assembleGrid') throw new Error('assemble seçeneği assembleGrid olmalı');
          return o.grid;
        });
        expect(new Set(grids.map(assembleChoiceKey)).size).toBe(4);
        const fitting = grids
          .map((g, i) => (assembleFits(q.stimulus.type === 'assemble' ? q.stimulus.pieces : [], q.stimulus.type === 'assemble' ? q.stimulus.allowRotation : false, g) ? i : -1))
          .filter((i) => i >= 0);
        expect(fitting).toEqual([q.answerIndex]);
      }
    }
  });
});
