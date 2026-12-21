import { generateQuestion } from '../generators';
import { mulberry32 } from '../random';
import { hiddenFits } from './solvers/hidden';

const FORBIDDEN = /[I1O0]/;

const VISUAL_PAIRS = new Set([
  'E:F', 'F:E',
  'B:8', '8:B',
  'S:5', '5:S',
  'Z:2', '2:Z',
  'P:R', 'R:P',
  'C:G', 'G:C',
  '6:G', 'G:6',
]);

function hammingDistance(a: string, b: string): number {
  if (a.length !== b.length) return -1;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) diff++;
  }
  return diff;
}

describe('hidden (Gizli Şifre) üreteci', () => {
  test('200 tohum × zorluk 1-5: klasik tiplerde tek doğru seçenek, I/1/O/0 yok, d1-2 yalnızca rakam, gürültü ≤ 0.45', () => {
    let sawMixedVisualPair = false;
    let classicCount = 0;

    for (let seed = 1; seed <= 200; seed++) {
      for (const d of [1, 2, 3, 4, 5]) {
        const q = generateQuestion(mulberry32(seed), 'hidden', d);
        expect(q.skill).toBe('hidden');
        if (q.variant !== 'digits' && q.variant !== 'mixed') continue;
        classicCount++;
        expect(q.prompt).toBe('Resmin içinde hangi şifre saklı?');
        expect(q.stimulus.type).toBe('hidden');
        if (q.stimulus.type !== 'hidden') continue;

        const { code, glyphs, bands, blobs } = q.stimulus;
        const expectedLen = d === 1 ? 3 : d <= 3 ? 4 : 5;
        const expectedBands = d + 1;

        expect(code).toHaveLength(expectedLen);
        expect(glyphs.map((g) => g.char).join('')).toBe(code);
        expect(bands).toHaveLength(expectedBands);
        expect(FORBIDDEN.test(code)).toBe(false);

        for (const band of bands) {
          expect(band.opacity).toBeGreaterThan(0);
          expect(band.opacity).toBeLessThanOrEqual(0.45);
        }
        for (const blob of blobs) {
          expect(blob.opacity).toBeGreaterThan(0);
          expect(blob.opacity).toBeLessThanOrEqual(0.45);
        }

        if (d <= 2) {
          expect(/^[2-9]+$/.test(code)).toBe(true);
        } else {
          expect(/[A-Z]/.test(code)).toBe(true);
          expect(/[2-9]/.test(code)).toBe(true);
        }

        expect(q.options).toHaveLength(4);
        const values = q.options.map((o) => {
          if (o.type !== 'text') throw new Error('hidden seçeneği text olmalı');
          expect(FORBIDDEN.test(o.value)).toBe(false);
          if (d <= 2) expect(/^[2-9]+$/.test(o.value)).toBe(true);
          return o.value;
        });

        expect(new Set(values).size).toBe(4);
        const fitting = values.map((v, i) => (hiddenFits(q.stimulus.type === 'hidden' ? q.stimulus : null!, v) ? i : -1)).filter((i) => i >= 0);
        expect(fitting).toEqual([q.answerIndex]);

        for (let i = 0; i < values.length; i++) {
          if (i === q.answerIndex) continue;
          const dist = hammingDistance(code, values[i]);
          expect(dist).toBe(1);
          for (let pos = 0; pos < code.length; pos++) {
            if (code[pos] !== values[i][pos]) {
              const pair = `${code[pos]}:${values[i][pos]}`;
              expect(pair).not.toBe('D:O');
              expect(pair).not.toBe('O:D');
              if (VISUAL_PAIRS.has(pair)) sawMixedVisualPair = true;
            }
          }
        }
      }
    }

    expect(classicCount).toBeGreaterThan(0);
    expect(sawMixedVisualPair).toBe(true);
  });

  test('sabit RNG ile de sonlanır ve geçerli soru üretir', () => {
    for (const val of [0, 0.1, 0.5, 0.99]) {
      const stuck = () => val;
      for (const d of [1, 2, 3, 4, 5]) {
        const q = generateQuestion(stuck, 'hidden', d);
        expect(q.skill).toBe('hidden');
        expect(q.options).toHaveLength(4);
        const values = q.options.map((o) => {
          if (o.type !== 'text') throw new Error('hidden seçeneği text olmalı');
          return o.value;
        });
        expect(new Set(values).size).toBe(4);
        if (q.stimulus.type === 'hidden') {
          for (const v of values) expect(FORBIDDEN.test(v)).toBe(false);
          const stim = q.stimulus;
          const fitting = values.map((v, i) => (hiddenFits(stim, v) ? i : -1)).filter((i) => i >= 0);
          expect(fitting).toEqual([q.answerIndex]);
        }
      }
    }
  });
});
