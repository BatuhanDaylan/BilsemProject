import { pickSkill, targetDifficulty, type Profile } from './adaptive';
import { bankId, pickBankQuestion, type BankQuestion } from './bank';
import { generateQuestion } from './generators';
import { BANK_SKILLS, PROCEDURAL_SKILLS, SKILLS, type ProceduralSkill, type Question, type Rng, type Skill } from './types';

const RECENT_LIMIT = 30;

/**
 * Uyarlanan çalışmada sıradaki soru. Soru bankası boşsa sözel beceri hiç seçilmez.
 * `recent`: yakın zamanda gösterilen banka soruları (tekrarı azaltır); fonksiyon günceller.
 */
export function nextQuestion(rng: Rng, profile: Profile, bank: BankQuestion[], recent: string[], focus?: Skill): Question {
  const available = bank.length ? SKILLS : PROCEDURAL_SKILLS;
  const skill = pickSkill(profile, rng, focus, available);
  const difficulty = targetDifficulty(profile[skill].ability);
  if ((BANK_SKILLS as readonly Skill[]).includes(skill)) {
    const q = pickBankQuestion(rng, bank, difficulty, new Set(recent))!;
    // Tekil LRU, sınır havuz-1: küçük havuzda da liste dolup tekrar korumasını bozmaz, aynı soru üst üste gelmez.
    const id = bankId(q.id)!;
    const at = recent.indexOf(id);
    if (at >= 0) recent.splice(at, 1);
    recent.push(id);
    // max(0,…): boş/tek soruluk bankada sınır negatif olup döngü sonsuza dönmesin (cross-review).
    while (recent.length > Math.max(0, Math.min(RECENT_LIMIT, bank.length - 1))) recent.shift();
    return q;
  }
  return generateQuestion(rng, skill as ProceduralSkill, difficulty);
}
