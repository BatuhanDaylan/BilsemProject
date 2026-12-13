import { bankId, pickBankQuestion, type BankQuestion } from './bank';
import { CATEGORY_SKILLS, type Category } from './categories';
import { generateQuestion } from './generators';
import { shuffle } from './random';
import { BANK_SKILLS, PROCEDURAL_SKILLS, type ProceduralSkill, type Question, type Rng, type Skill } from './types';

/**
 * Gerçek tablet sınavına yakın biçim (docs/bilsem-sinav-kapsami.md, veli aktarımları; resmî sayı yok): 49 soru, her
 * sorunun kendi süresi, geçilen soruya dönüş yok, kolaydan zora. Kategori payları: akıl yürütme ve görsel algı
 * kılavuzdaki türlerin çoğunu kapsadığı için daha büyük (bkz. DECISIONS.md #5).
 */
export const EXAM_COUNTS: Record<Category, number> = { logic: 12, perception: 12, spatial: 10, memory: 8, verbalNumeric: 7 };
/** Soru başına süre (sn); ezber gösterimi bu süreye eklenir. */
export const QUESTION_SECONDS = 60;
const LEVELS = [1, 2, 3, 4, 5];

/** Sorunun süresi: QUESTION_SECONDS + varsa ezber gösterimi. */
export function questionSeconds(q: Question): number {
  const s = q.stimulus as { memorizeMs?: unknown };
  const memorize = typeof s.memorizeMs === 'number' ? Math.ceil(s.memorizeMs / 1000) : 0;
  return QUESTION_SECONDS + memorize;
}

/** Gerçek saatten kalan saniye (arka planda geçen süre sayılır; 0..totalSeconds arası). */
export function remainingSeconds(startMs: number, nowMs: number, totalSeconds: number): number {
  const elapsed = Math.max(0, Math.floor((nowMs - startMs) / 1000));
  return Math.max(0, totalSeconds - elapsed);
}

/** Kategori içi i. sorunun zorluk aralığı: ~1/3 kolay (1-2), ~1/3 orta (3), ~1/3 zor (4-5). */
function band(i: number, n: number): readonly number[] {
  const t = (i + 0.5) / n;
  return t < 1 / 3 ? [1, 2] : t < 2 / 3 ? [3] : [4, 5];
}

/**
 * Deneme: her kategoriden EXAM_COUNTS kadar soru; kategori içinde beceriler sırayla dönüşür (karışık sırada başlar).
 * Sözel, soru bankasında en az 5 farklı soru varsa "Sözel ve Sayısal" kategorisine katılır. Sıra kolaydan zora;
 * aynı zorluktaki sorular karışık.
 */
export function buildExam(rng: Rng, bank: BankQuestion[] = []): Question[] {
  const useBank = bank.length >= LEVELS.length;
  const used = new Set<string>();
  const questions = (Object.keys(EXAM_COUNTS) as Category[]).flatMap((cat) => {
    const n = EXAM_COUNTS[cat];
    const skills = shuffle(
      rng,
      CATEGORY_SKILLS[cat].filter((s) => (s === 'verbal' ? useBank : (PROCEDURAL_SKILLS as readonly Skill[]).includes(s))),
    );
    return Array.from({ length: n }, (_, i) => {
      const b = band(i, n);
      const skill = skills[i % skills.length];
      const d = b[Math.floor(rng() * b.length)];
      if ((BANK_SKILLS as readonly Skill[]).includes(skill)) {
        const q = pickBankQuestion(rng, bank, d, used)!;
        used.add(bankId(q.id)!);
        return q;
      }
      return generateQuestion(rng, skill as ProceduralSkill, d);
    });
  });
  return shuffle(rng, questions).sort((a, b) => a.difficulty - b.difficulty);
}
