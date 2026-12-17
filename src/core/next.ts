import { pickSkill, targetDifficulty, type Profile } from './adaptive';
import type { Category } from './categories';
import { bankId, pickBankQuestion, type BankQuestion } from './bank';
import { generateQuestion } from './generators';
import { mulberry32 } from './random';
import { topicDifficulty } from './topicTest';
import { weakestVariant, type VariantStats } from './variantStats';
import { BANK_SKILLS, PROCEDURAL_SKILLS, SKILLS, type ProceduralSkill, type Question, type Rng, type Skill } from './types';

const RECENT_LIMIT = 30;
/** Seçilen beceride zayıf tipi hedefleme olasılığı; kalan sorular tipten bağımsız (çeşitlilik). */
const VARIANT_FOCUS = 0.6;
const VARIANT_TRIES = 40;

/** Bu zorlukta üretecin gerçekten çıkardığı tipler (bazı tipler yalnız belirli zorluklarda). Sabit tohumla, önbellekli. */
const reachable = new Map<string, string[]>();
export function reachableVariants(skill: ProceduralSkill, d: number): string[] {
  const k = `${skill}:${d}`;
  let v = reachable.get(k);
  if (!v) {
    const rng = mulberry32(d * 7919);
    v = [...new Set(Array.from({ length: 80 }, () => generateQuestion(rng, skill, d).variant).filter((x): x is string => !!x))];
    reachable.set(k, v);
  }
  return v;
}

/** Geçerli sabit zorluk seviyesi (1-5 tam sayı); aralık dışı veya geçersizse undefined. */
export function parseLevel(raw: unknown): number | undefined {
  const n =
    typeof raw === 'number'
      ? raw
      : typeof raw === 'string' && /^[1-5]$/.test(raw.trim())
        ? Number(raw.trim())
        : NaN;
  return Number.isInteger(n) && n >= 1 && n <= 5 ? n : undefined;
}

function questionForSkill(
  rng: Rng,
  skill: Skill,
  difficulty: number,
  bank: BankQuestion[],
  recent: string[],
  variantStats?: VariantStats,
): Question {
  if ((BANK_SKILLS as readonly Skill[]).includes(skill)) {
    const pool = bank.filter((item) => item.skill === skill);
    const q = pickBankQuestion(rng, pool, difficulty, new Set(recent))!;
    // Tekil LRU, sınır havuz-1: küçük havuzda da liste dolup tekrar korumasını bozmaz, aynı soru üst üste gelmez.
    const id = bankId(q.id)!;
    const at = recent.indexOf(id);
    if (at >= 0) recent.splice(at, 1);
    recent.push(id);
    // max(0,…): boş/tek soruluk bankada sınır negatif olup döngü sonsuza dönmesin (cross-review).
    while (recent.length > Math.max(0, Math.min(RECENT_LIMIT, pool.length - 1))) recent.shift();
    return q;
  }
  const proc = skill as ProceduralSkill;
  const target =
    variantStats && rng() < VARIANT_FOCUS ? weakestVariant(variantStats, proc, rng, reachableVariants(proc, difficulty)) : null;
  let q = generateQuestion(rng, proc, difficulty);
  // Üreteç tip parametresi almıyor: hedef tip gelene kadar yeniden üret (sınırlı; gelmezse son soru kullanılır).
  for (let i = 0; target && q.variant !== target && i < VARIANT_TRIES; i++) q = generateQuestion(rng, proc, difficulty);
  return q;
}

/**
 * Uyarlanan çalışmada sıradaki soru. Soru bankası boşsa sözel beceri hiç seçilmez.
 * `recent`: yakın zamanda gösterilen banka soruları (tekrarı azaltır); fonksiyon günceller.
 * `level`: verilirse (1-5) zorluk sabit kalır; verilmezse uyarlama motoru belirler.
 * `category`: verilirse sorular yalnızca o müfredat kategorisinden gelir.
 * `variantStats`: verilirse seçilen becerinin en zayıf (veya az denenmiş) tipi çoğunlukla hedeflenir (pekiştirme).
 */
export function nextQuestion(
  rng: Rng,
  profile: Profile,
  bank: BankQuestion[],
  recent: string[],
  focus?: Skill,
  level?: number,
  category?: Category,
  variantStats?: VariantStats,
): Question {
  const available = bank.length ? SKILLS : PROCEDURAL_SKILLS;
  const skill = pickSkill(profile, rng, focus, available, category);
  const fixedLevel = parseLevel(level);
  const difficulty = fixedLevel ?? targetDifficulty(profile[skill].ability);
  return questionForSkill(rng, skill, difficulty, bank, recent, variantStats);
}

/**
 * Konu testinde sıradaki soru: her zaman seçilen beceriden gelir, zorluk sorunun sırasına göre
 * sabit dağılımla (`topicDifficulty`) belirlenir. `recent` banka soruları için güncellenir.
 */
export function nextTopicQuestion(
  rng: Rng,
  bank: BankQuestion[],
  recent: string[],
  skill: Skill,
  step: number,
  variantStats?: VariantStats,
): Question {
  const difficulty = topicDifficulty(step, rng);
  return questionForSkill(rng, skill, difficulty, bank, recent, variantStats);
}
