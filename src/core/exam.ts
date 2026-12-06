import { bankId, pickBankQuestion, type BankQuestion } from './bank';
import { generateQuestion } from './generators';
import { shuffle } from './random';
import { PROCEDURAL_SKILLS, type Question, type Rng } from './types';

// 14 prosedürel beceri × 3 = 42 soru (+5 sözel) → 30 dk, soru başına ~40 sn.
export const EXAM_SECONDS = 30 * 60;
const LEVELS = [1, 2, 3, 4, 5];
/** Beceri başına üç soru: kolay (1-2), orta (3), zor (4-5); beceri sayısı arttıkça deneme uzamasın. */
const EXAM_BANDS: readonly (readonly number[])[] = [[1, 2], [3], [4, 5]];

/** Gerçek saatten kalan saniye (arka planda geçen süre sayılır; 0..totalSeconds arası). */
export function remainingSeconds(startMs: number, nowMs: number, totalSeconds: number): number {
  const elapsed = Math.max(0, Math.floor((nowMs - startMs) / 1000));
  return Math.max(0, totalSeconds - elapsed);
}

/**
 * Deneme: her prosedürel beceriden kolay/orta/zor birer soru; soru bankasında en az 5 farklı soru varsa
 * sözelden de 5 soru. Karışık sırada.
 */
export function buildExam(rng: Rng, bank: BankQuestion[] = []): Question[] {
  const questions = PROCEDURAL_SKILLS.flatMap((skill) =>
    EXAM_BANDS.map((band) => generateQuestion(rng, skill, band[Math.floor(rng() * band.length)])),
  );
  if (bank.length >= LEVELS.length) {
    const used = new Set<string>();
    for (const d of LEVELS) {
      const q = pickBankQuestion(rng, bank, d, used)!;
      used.add(bankId(q.id)!);
      questions.push(q);
    }
  }
  return shuffle(rng, questions);
}
