import { bankId, pickBankQuestion, type BankQuestion } from './bank';
import { generateQuestion } from './generators';
import { shuffle } from './random';
import { PROCEDURAL_SKILLS, type Question, type Rng } from './types';

// Soru başına ~40 sn: 8 prosedürel beceri × 5 = 40 soru (+5 sözel) → 30 dk.
export const EXAM_SECONDS = 30 * 60;
const LEVELS = [1, 2, 3, 4, 5];

/** Gerçek saatten kalan saniye (arka planda geçen süre sayılır; 0..totalSeconds arası). */
export function remainingSeconds(startMs: number, nowMs: number, totalSeconds: number): number {
  const elapsed = Math.max(0, Math.floor((nowMs - startMs) / 1000));
  return Math.max(0, totalSeconds - elapsed);
}

/**
 * Deneme: her prosedürel beceriden zorluk 1-5 birer soru; soru bankasında en az 5 farklı soru varsa
 * sözelden de 5 soru. Karışık sırada.
 */
export function buildExam(rng: Rng, bank: BankQuestion[] = []): Question[] {
  const questions = PROCEDURAL_SKILLS.flatMap((skill) => LEVELS.map((d) => generateQuestion(rng, skill, d)));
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
