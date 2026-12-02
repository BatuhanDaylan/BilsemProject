import { checkGateAnswer, makeGateQuestion } from '../parentGate';
import { mulberry32 } from '../random';

describe('veli kapısı: iki basamaklı × iki basamaklı çarpma', () => {
  test('iki çarpan da iki basamaklı ve 10\'un katı değil (zihinden kolay olmasın), cevap doğru', () => {
    for (let seed = 1; seed <= 300; seed++) {
      const q = makeGateQuestion(mulberry32(seed));
      for (const n of [q.a, q.b]) {
        expect(n).toBeGreaterThanOrEqual(12);
        expect(n).toBeLessThanOrEqual(29);
        expect(n % 10).not.toBe(0);
        expect(n).not.toBe(11);
      }
      expect(q.answer).toBe(q.a * q.b);
      expect(q.text).toBe(`${q.a} × ${q.b} = ?`);
    }
  });

  test('cevap: boşluklu yazım kabul, yanlış/boş ret', () => {
    const q = makeGateQuestion(mulberry32(7));
    expect(checkGateAnswer(q, ` ${q.answer} `)).toBe(true);
    expect(checkGateAnswer(q, String(q.answer + 1))).toBe(false);
    expect(checkGateAnswer(q, '')).toBe(false);
    expect(checkGateAnswer(q, 'abc')).toBe(false);
  });
});
