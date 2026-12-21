import { generateFold } from '../gen/fold';
import { mulberry32 } from '../random';
import { foldChoiceVisualKey, foldFits } from './solvers/fold';

const CLASSIC = ['single-fold', 'double-fold', 'diagonal-fold'];
const isDiagonalStep = (step: string) => step.startsWith('diag');

describe('fold (Kağıt Katlama) üreteci', () => {
  test.each([1, 2, 3, 4, 5])('zorluk %i: 200 tohumda tek doğru cevap ve katlama kuralları', (d) => {
    let sawDiagonal = false;
    let sawOrtho = false;
    let classic = 0;

    for (let seed = 1; seed <= 200; seed++) {
      const q = generateFold(mulberry32(seed), d);
      expect(q.skill).toBe('fold');
      expect(q.difficulty).toBe(d);
      // Bu dosya klasik tipi denetler; yeni tipler generators.test.ts'teki bağımsız çözücüyle denetlenir.
      if (!CLASSIC.includes(q.variant ?? '')) continue;
      classic++;
      if (q.stimulus.type !== 'fold') throw new Error('fold bekleniyordu');

      const stim = q.stimulus;
      if (d <= 3) {
        expect(stim.folds).toHaveLength(1);
        expect(isDiagonalStep(stim.folds[0])).toBe(false);
        expect(stim.size).toBe(d <= 2 ? 4 : 6);
        expect(stim.punches).toHaveLength(d === 1 ? 1 : 2);
      } else {
        expect(stim.folds).toHaveLength(2);
        expect([4, 6]).toContain(stim.size);
        if (stim.folds.some(isDiagonalStep)) sawDiagonal = true;
        else sawOrtho = true;
      }

      expect(q.options).toHaveLength(4);
      const papers = q.options.map((o) => {
        if (o.type !== 'foldPaper') throw new Error('foldPaper seçeneği bekleniyordu');
        expect(o.paper.size).toBe(stim.size);
        expect(o.paper.holes.length).toBeGreaterThan(0);
        return o.paper;
      });

      expect(new Set(papers.map(foldChoiceVisualKey)).size).toBe(4);
      const fitting = papers.map((p, i) => (foldFits(stim, p) ? i : -1)).filter((i) => i >= 0);
      expect(fitting).toEqual([q.answerIndex]);
    }

    expect(classic).toBeGreaterThan(50);
    if (d === 5) {
      expect(sawDiagonal).toBe(true);
      expect(sawOrtho).toBe(true);
    }
  });

  test('sabit RNG ile sonlanır ve geçerli soru üretir', () => {
    for (const val of [0.6, 0.8, 0.99]) {
      const stuck = () => val;
      for (const d of [1, 2, 3, 4, 5]) {
        const q = generateFold(stuck, d);
        expect(q.skill).toBe('fold');
        expect(q.options).toHaveLength(4);
        if (q.stimulus.type !== 'fold') throw new Error('fold bekleniyordu');
        const stim = q.stimulus;
        const papers = q.options.map((o) => {
          if (o.type !== 'foldPaper') throw new Error('foldPaper bekleniyordu');
          return o.paper;
        });
        expect(new Set(papers.map(foldChoiceVisualKey)).size).toBe(4);
        const fitting = papers.map((p, i) => (foldFits(stim, p) ? i : -1)).filter((i) => i >= 0);
        expect(fitting).toEqual([q.answerIndex]);
      }
    }
  });
});
