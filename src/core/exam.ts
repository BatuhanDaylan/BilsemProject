import { bankId, pickBankQuestion, type BankQuestion } from './bank';
import { CATEGORY_SKILLS, type Category } from './categories';
import { generateQuestion } from './generators';
import { shuffle } from './random';
import type { Stars } from './topicTest';
import { BANK_SKILLS, PROCEDURAL_SKILLS, type ProceduralSkill, type Question, type Rng, type Skill } from './types';

/**
 * Numaralı denemeler (Plus tarzı, kullanıcı kararı 2026-12-17): 20 soru, her sorunun kendi süresi, geçilen soruya dönüş
 * yok, kolaydan zora. Kategori payları gerçek sınavın oranına yakın: akıl yürütme ve görsel algı daha büyük
 * (bkz. DECISIONS.md #5).
 */
export const EXAM_COUNTS: Record<Category, number> = { logic: 5, perception: 5, spatial: 4, memory: 3, verbalNumeric: 3 };
export const EXAM_LENGTH = Object.values(EXAM_COUNTS).reduce((a, b) => a + b, 0);
/** Deneme sekmesindeki deneme sayısı. */
export const EXAM_DENEME_COUNT = 5;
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

/** Deneme n'nin sabit tohumu: aynı deneme her açılışta aynı soruları verir (rekor anlamlı olsun). */
export function examSeed(n: number): number {
  return (0x9e3779b1 * n + 20261217) >>> 0;
}

/** 20 soruluk denemede yıldız: 17-20 → 3, 13-16 → 2, 8-12 → 1, altı 0. */
export function examStars(correct: number): Stars {
  if (correct >= 17) return 3;
  if (correct >= 13) return 2;
  if (correct >= 8) return 1;
  return 0;
}

/** Denemede bir soru ve çocuğun seçtiği şık (null = boş, süre doldu). */
export type ExamItem = { question: Question; choice: number | null };

export type ExamOutcome = {
  deneme: number;
  correct: number;
  total: number;
  stars: Stars;
  previousBest: number;
  newRecord: boolean;
  items: ExamItem[];
};

export function examOutcome(deneme: number, items: ExamItem[], previousBest: number): ExamOutcome {
  const correct = items.filter((it) => it.choice === it.question.answerIndex).length;
  return { deneme, correct, total: items.length, stars: examStars(correct), previousBest, newRecord: correct > previousBest, items };
}

/** Deneme numarası → en iyi doğru sayısı (cihazda saklanır). */
export type ExamBest = Record<number, number>;

/** Yalnız rekoru yazar; aksi hâlde aynı nesneyi döner. */
export function applyExamResult(best: ExamBest, o: ExamOutcome): ExamBest {
  if (!o.newRecord || o.correct <= (best[o.deneme] ?? -1)) return best;
  return { ...best, [o.deneme]: o.correct };
}

/** Cihaz önbelleğinden gelen güvenilmez rekor kaydını doğrular. */
export function sanitizeExamBest(raw: unknown): ExamBest {
  const out: ExamBest = {};
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    const n = Number(k);
    if (!Number.isInteger(n) || n < 1 || n > EXAM_DENEME_COUNT) continue;
    if (typeof v !== 'number' || !Number.isInteger(v) || v < 0 || v > EXAM_LENGTH) continue;
    out[n] = v;
  }
  return out;
}

/** Rota parametresinden deneme numarası (1..EXAM_DENEME_COUNT); geçersizse null. */
export function parseDeneme(raw: unknown): number | null {
  const n = typeof raw === 'string' && /^\d+$/.test(raw) ? Number(raw) : NaN;
  return Number.isInteger(n) && n >= 1 && n <= EXAM_DENEME_COUNT ? n : null;
}

export type ReviewStatus = 'correct' | 'wrong' | 'blank';

/** Cevaplarım'daki durum: seçim yoksa boş, doğru şıksa doğru, değilse yanlış. */
export function reviewStatus(item: ExamItem): ReviewStatus {
  if (item.choice === null) return 'blank';
  return item.choice === item.question.answerIndex ? 'correct' : 'wrong';
}
