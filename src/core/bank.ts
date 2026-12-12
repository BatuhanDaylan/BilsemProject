import type { BankItem } from './bankValidation';
import { shuffle } from './random';
import { BANK_SKILLS, type Question, type Rng, type Skill } from './types';

/** Sunucudan gelen onaylı soru (id ile). */
export type BankQuestion = BankItem & { id: string };

/**
 * Havuzdan hedef zorluğa en yakın, yakın zamanda görülmemiş soruyu seç.
 * Görülmemiş kalmadıysa yine en yakını ver (havuz küçükken soru tekrar edebilir).
 */
export function pickBankQuestion(
  rng: Rng,
  pool: BankQuestion[],
  difficulty: number,
  recent: ReadonlySet<string>,
): Question | null {
  if (!pool.length) return null;
  const fresh = pool.filter((q) => !recent.has(q.id));
  const candidates = fresh.length ? fresh : pool;
  const best = Math.min(...candidates.map((q) => Math.abs(q.difficulty - difficulty)));
  const near = candidates.filter((q) => Math.abs(q.difficulty - difficulty) === best);
  return toQuestion(rng, near[Math.floor(rng() * near.length)]);
}

/** Seçenekleri karıştır (cevap hep aynı konumda olmasın), cevap indeksini yeniden hesapla. */
export function toQuestion(rng: Rng, q: BankQuestion): Question {
  const order = shuffle(rng, [0, 1, 2, 3]);
  return {
    id: `bank-${q.id}`,
    skill: q.skill,
    difficulty: q.difficulty,
    prompt: q.instruction,
    stimulus: { type: 'text', text: q.content },
    options: order.map((i) => ({ type: 'text', value: q.options[i] })),
    answerIndex: order.indexOf(q.answerIndex),
    variant: 'genel',
  };
}

/** Banka becerisi ancak bankada soru varsa veya daha önce cevap verildiyse gösterilir (boşsa hep "henüz yok" kalırdı). */
export const isSkillVisible = (skill: Skill, bankSize: number, attempts: number) =>
  !(BANK_SKILLS as readonly Skill[]).includes(skill) || bankSize > 0 || attempts > 0;

/** Banka sorusunun sunucu id'si (prosedürel soruda null). */
export const bankId = (questionId: string) => (questionId.startsWith('bank-') ? questionId.slice(5) : null);
