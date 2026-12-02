import { pick } from './random';
import type { Rng } from './types';

/*
 * Veli kapısı: veli paneli, çıkış ve silme gibi yetişkin işlemlerinden önce sorulan çarpma.
 * Hedef kitle hızlı düşünen 1-3. sınıf çocukları → çarpım tablosunun dışında kalsın: iki basamaklı × iki basamaklı,
 * 10'un katı ve 11 yok (zihinden kısayolu var).
 */
const FACTORS = [12, 13, 14, 15, 16, 17, 18, 19, 21, 22, 23, 24, 25, 26, 27, 28, 29] as const;

export type GateQuestion = { a: number; b: number; answer: number; text: string };

export function makeGateQuestion(rng: Rng): GateQuestion {
  const a = pick(rng, FACTORS);
  const b = pick(rng, FACTORS);
  return { a, b, answer: a * b, text: `${a} × ${b} = ?` };
}

export const checkGateAnswer = (q: GateQuestion, input: string) => {
  const digits = input.trim();
  return /^\d+$/.test(digits) && Number(digits) === q.answer;
};
