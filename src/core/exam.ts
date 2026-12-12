import { bankId, pickBankQuestion, type BankQuestion } from './bank';
import { CATEGORIES, CATEGORY_SKILLS } from './categories';
import { generateQuestion } from './generators';
import { shuffle } from './random';
import { BANK_SKILLS, PROCEDURAL_SKILLS, type ProceduralSkill, type Question, type Rng, type Skill } from './types';

// Müfredat kategorisi başına 8 soru × 5 kategori = 40 soru → 30 dk, soru başına ~45 sn (bkz. DECISIONS.md).
export const EXAM_SECONDS = 30 * 60;
const LEVELS = [1, 2, 3, 4, 5];
/** Kategori içi zorluk: 3 kolay (1-2), 2 orta (3), 3 zor (4-5). */
const BANDS: readonly (readonly number[])[] = [[1, 2], [1, 2], [1, 2], [3], [3], [4, 5], [4, 5], [4, 5]];

/** Gerçek saatten kalan saniye (arka planda geçen süre sayılır; 0..totalSeconds arası). */
export function remainingSeconds(startMs: number, nowMs: number, totalSeconds: number): number {
  const elapsed = Math.max(0, Math.floor((nowMs - startMs) / 1000));
  return Math.max(0, totalSeconds - elapsed);
}

/**
 * Deneme: her müfredat kategorisinden 8 soru (3 kolay, 2 orta, 3 zor); kategori içinde beceriler sırayla dönüşür
 * (karışık sırada başlar). Sözel, soru bankasında en az 5 farklı soru varsa "Sözel ve Sayısal" kategorisine
 * katılır. Toplam her zaman 40 soru; karışık sırada.
 */
export function buildExam(rng: Rng, bank: BankQuestion[] = []): Question[] {
  const useBank = bank.length >= LEVELS.length;
  const used = new Set<string>();
  const questions = CATEGORIES.flatMap((cat) => {
    const skills = shuffle(
      rng,
      CATEGORY_SKILLS[cat].filter((s) => (s === 'verbal' ? useBank : (PROCEDURAL_SKILLS as readonly Skill[]).includes(s))),
    );
    return BANDS.map((band, i) => {
      const skill = skills[i % skills.length];
      const d = band[Math.floor(rng() * band.length)];
      if ((BANK_SKILLS as readonly Skill[]).includes(skill)) {
        const q = pickBankQuestion(rng, bank, d, used)!;
        used.add(bankId(q.id)!);
        return q;
      }
      return generateQuestion(rng, skill as ProceduralSkill, d);
    });
  });
  return shuffle(rng, questions);
}
