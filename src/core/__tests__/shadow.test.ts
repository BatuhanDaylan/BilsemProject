import { generateShadow } from '../gen/shadow';
import { mulberry32 } from '../random';
import { shadowChoiceVisualKey, shadowFits, shadowSilhouetteKey } from './solvers/shadow';

describe('shadow (Gölge Eşleştirme) üreteci', () => {
  test.each([1, 2, 3, 4, 5])('zorluk %i: 200 tohumda tek doğru cevap ve 4 farklı dış silüet', (d) => {
    for (let seed = 1; seed <= 200; seed++) {
      const q = generateShadow(mulberry32(seed), d);
      expect(q.skill).toBe('shadow');
      expect(q.difficulty).toBe(d);
      expect(q.stimulus.type).toBe('shadow');
      if (q.stimulus.type !== 'shadow') continue;
      expect(q.options).toHaveLength(4);

      const figures = q.options.map((o) => {
        if (o.type !== 'shadowFigure') throw new Error('shadow seçeneği shadowFigure olmalı');
        return o.figure;
      });

      // Yalnızca renk farkı olan çeldirici yasak: 4 seçeneğin de dış kontur maskesi benzersiz olmalı.
      const silhouettes = figures.map((fig) => shadowSilhouetteKey(fig.parts, false));
      expect(new Set(silhouettes).size).toBe(4);
      expect(new Set(figures.map(shadowChoiceVisualKey)).size).toBe(4);

      const stim = q.stimulus;
      const fitting = q.options
        .map((o, i) => (o.type === 'shadowFigure' && shadowFits(stim, o) ? i : -1))
        .filter((i) => i >= 0);
      expect(fitting).toEqual([q.answerIndex]);
    }
  });

  test('tüm temalar üretilir ve d5 aynalı/aynasız kuralları çalışır', () => {
    const themes = new Set<string>();
    let d5Mirrored = 0;
    let d5Plain = 0;

    for (let seed = 1; seed <= 200; seed++) {
      for (const d of [1, 2, 3, 4]) {
        const q = generateShadow(mulberry32(seed), d);
        if (q.stimulus.type !== 'shadow') continue;
        expect(q.stimulus.mirrored).toBeUndefined();
        expect(q.prompt).toBe('Bu gölge hangisinin?');
        const opt = q.options[q.answerIndex];
        if (opt.type === 'shadowFigure') themes.add(opt.figure.theme);
      }

      const q5 = generateShadow(mulberry32(seed), 5);
      if (q5.stimulus.type !== 'shadow') continue;
      if (q5.stimulus.mirrored) {
        d5Mirrored++;
        expect(q5.prompt).toMatch(/ayna|ters/i);
        const ans = q5.options[q5.answerIndex];
        if (ans.type === 'shadowFigure') {
          expect(shadowSilhouetteKey(q5.stimulus.parts, false)).not.toBe(
            shadowSilhouetteKey(ans.figure.parts, false),
          );
        }
      } else {
        d5Plain++;
        expect(q5.prompt).toBe('Bu gölge hangisinin?');
      }
    }

    expect(themes).toEqual(new Set(['robot', 'house', 'vehicle']));
    expect(d5Mirrored).toBeGreaterThan(0);
    expect(d5Plain).toBeGreaterThan(0);
  });

  test('aynı tohum aynı soruyu üretir', () => {
    expect(generateShadow(mulberry32(23), 5)).toEqual(generateShadow(mulberry32(23), 5));
  });

  test('sabit RNG ile de sonlanır ve geçerli tek cevap üretir', () => {
    for (const val of [0, 0.1, 0.5, 0.99]) {
      const stuck = () => val;
      for (const d of [1, 2, 3, 4, 5]) {
        const q = generateShadow(stuck, d);
        expect(q.options).toHaveLength(4);
        expect(q.stimulus.type).toBe('shadow');
        if (q.stimulus.type !== 'shadow') continue;
        const stim = q.stimulus;
        const fitting = q.options
          .map((o, i) => (o.type === 'shadowFigure' && shadowFits(stim, o) ? i : -1))
          .filter((i) => i >= 0);
        expect(fitting).toEqual([q.answerIndex]);
      }
    }
  });
});
