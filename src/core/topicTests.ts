import { toQuestion, type BankQuestion } from './bank';
import { readyToQuestion, type ReadyQuestion } from './ready';
import { starsFor, TOPIC_TEST_LENGTH, type Stars } from './topicTest';
import { PROCEDURAL_SKILLS, SKILLS, type Question, type Rng, type Skill } from './types';
import { VARIANT_RE } from './variants';

/**
 * Numaralı konu testleri (DECISIONS.md #8): konu → Test 1..N, her test sıralı 10 soru.
 * Sorular önceden dondurulmuş havuzlardan gelir: hazır (r:), üreteçten dondurulmuş (g:), sözel banka (b:).
 * Test n, test n-1 en az 1 yıldızla bitince açılır.
 */
export type TopicTest = { id: string; skill: Skill; number: number; difficulty: number; items: string[] };
export type TestResult = { testId: string; bestCorrect: number; bestStars: Stars; attempts: number };
export type TestResults = Readonly<Record<string, TestResult>>;

/** Testin kilidini açmak için önceki testte gereken en az yıldız (kullanıcı kararı). */
export const UNLOCK_STARS = 1;

export const TEST_ID_RE = /^[a-z]+-[0-9]{2}$/;
export const FROZEN_ID_RE = /^g-[a-z]+-[0-9]{4,6}$/;
const ITEM_RE = /^(r:[a-z0-9-]{1,60}|g:g-[a-z]+-[0-9]{4,6}|b:[0-9a-f-]{36})$/;

const SKILL_SET: ReadonlySet<string> = new Set(SKILLS);
const PROC_SET: ReadonlySet<string> = new Set(PROCEDURAL_SKILLS);
const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const isInt = (v: unknown, lo: number, hi: number): v is number => Number.isInteger(v) && (v as number) >= lo && (v as number) <= hi;

/** Sunucudaki test satırını doğrular (güvenilmez veri); bozuksa null, test gösterilmez. */
export function parseTest(row: unknown): TopicTest | null {
  if (!isObj(row)) return null;
  const { id, skill, number, difficulty, items } = row;
  if (typeof id !== 'string' || !TEST_ID_RE.test(id)) return null;
  if (typeof skill !== 'string' || !SKILL_SET.has(skill)) return null;
  if (!isInt(number, 1, 99) || !isInt(difficulty, 1, 5)) return null;
  if (!Array.isArray(items) || items.length !== TOPIC_TEST_LENGTH) return null;
  if (!items.every((i) => typeof i === 'string' && ITEM_RE.test(i))) return null;
  return { id, skill: skill as Skill, number, difficulty, items: [...items] };
}

/**
 * Dondurulmuş üreteç sorusunu doğrular. İçerik kendi üretecimizden gelir (yalnızca service_role yazar); burada
 * çizimi çökertebilecek kaba bozukluklar elenir: biçim, beceri, şık sayısı, cevap indeksi.
 */
export function parseFrozen(row: unknown): Question | null {
  if (!isObj(row)) return null;
  const { id, skill, variant, difficulty, payload } = row;
  if (typeof id !== 'string' || !FROZEN_ID_RE.test(id)) return null;
  if (typeof skill !== 'string' || !PROC_SET.has(skill)) return null;
  if (typeof variant !== 'string' || !VARIANT_RE.test(variant)) return null;
  if (!isInt(difficulty, 1, 5) || !isObj(payload)) return null;
  const { prompt, stimulus, options, answerIndex } = payload;
  if (typeof prompt !== 'string' || !prompt.trim() || prompt.length > 200) return null;
  if (!isObj(stimulus) || typeof stimulus.type !== 'string') return null;
  if (!Array.isArray(options) || options.length < 2 || options.length > 6) return null;
  if (!options.every((o) => isObj(o) && typeof o.type === 'string')) return null;
  if (!isInt(answerIndex, 0, options.length - 1)) return null;
  return {
    id,
    skill: skill as Question['skill'],
    variant,
    difficulty,
    prompt,
    stimulus: stimulus as Question['stimulus'],
    options: options as Question['options'],
    answerIndex,
  };
}

export type TestPools = {
  ready: ReadonlyMap<string, ReadyQuestion>;
  frozen: ReadonlyMap<string, Question>;
  bank: ReadonlyMap<string, BankQuestion>;
};

/** Testin 10 sorusunu sırasıyla verir; biri bile bulunamazsa null (eksik test açılmaz). */
export function resolveTest(test: TopicTest, pools: TestPools, rng: Rng): Question[] | null {
  const out: Question[] = [];
  for (const item of test.items) {
    const ref = item.slice(2);
    let q: Question | undefined;
    if (item.startsWith('r:')) {
      const r = pools.ready.get(ref);
      q = r && readyToQuestion(r);
    } else if (item.startsWith('g:')) {
      q = pools.frozen.get(ref);
    } else {
      const b = pools.bank.get(ref);
      q = b && toQuestion(rng, b);
    }
    if (!q || q.skill !== test.skill) return null;
    out.push(q);
  }
  return out;
}

/** Konunun testleri numara sırasıyla. */
export const testsForSkill = (tests: readonly TopicTest[], skill: Skill) =>
  tests.filter((t) => t.skill === skill).sort((a, b) => a.number - b.number);

/** Sıralı listede index'teki test açık mı: ilk test hep açık, sonrakiler öncekinden ≥ UNLOCK_STARS yıldızla. */
export function isUnlocked(ordered: readonly TopicTest[], index: number, results: TestResults): boolean {
  if (index <= 0) return true;
  const prev = ordered[index - 1];
  return (results[prev.id]?.bestStars ?? 0) >= UNLOCK_STARS;
}

/** Konunun yıldızı: testlerinin en iyi yıldızları toplamı / en fazla (3 × test sayısı). */
export function skillStars(ordered: readonly TopicTest[], results: TestResults): { stars: number; max: number } {
  let stars = 0;
  for (const t of ordered) stars += results[t.id]?.bestStars ?? 0;
  return { stars, max: ordered.length * 3 };
}

/** Tamamlanan testin yeni en iyi sonucu (sunucudaki tetikleyiciyle aynı kural: en iyi geri gitmez). */
export function mergeResult(prev: TestResult | undefined, testId: string, correct: number): TestResult {
  const attempts = (prev?.attempts ?? 0) + 1;
  if (prev && prev.bestCorrect >= correct) return { ...prev, attempts };
  return { testId, bestCorrect: correct, bestStars: starsFor(correct), attempts };
}

/** Sunucudan/önbellekten gelen sonuç satırını doğrular. */
export function parseResult(row: unknown): TestResult | null {
  if (!isObj(row)) return null;
  const { test_id, best_correct, attempts } = row;
  if (typeof test_id !== 'string' || !TEST_ID_RE.test(test_id)) return null;
  if (!isInt(best_correct, 0, TOPIC_TEST_LENGTH) || !isInt(attempts, 1, 1_000_000)) return null;
  return { testId: test_id, bestCorrect: best_correct, bestStars: starsFor(best_correct), attempts };
}

/** Cihaz önbelleğindeki sonuçları doğrular (güvenilmez); bozuk girdiler atılır. */
export function sanitizeResults(raw: unknown): TestResults {
  const out: Record<string, TestResult> = {};
  if (!isObj(raw)) return out;
  for (const [k, v] of Object.entries(raw)) {
    if (!isObj(v)) continue;
    const r = parseResult({ test_id: k, best_correct: v.bestCorrect, attempts: v.attempts });
    if (r) out[k] = r;
  }
  return out;
}

/** İki kaynağı (önbellek, sunucu, bu oturum) birleştirir: test başına en iyi doğru ve en çok deneme kazanır. */
export function mergeResults(a: TestResults, b: TestResults): TestResults {
  const out: Record<string, TestResult> = { ...a };
  for (const [k, r] of Object.entries(b)) {
    const prev = out[k];
    if (!prev) {
      out[k] = r;
      continue;
    }
    const best = r.bestCorrect > prev.bestCorrect ? r : prev;
    out[k] = { ...best, attempts: Math.max(prev.attempts, r.attempts) };
  }
  return out;
}

/**
 * Konular sekmesinin ilerlemesi testlerden: yıldız toplamı / en fazla; konu, bütün testleri en az UNLOCK_STARS
 * yıldızla geçilince tamamlanmış sayılır. Testi olmayan konu (yüklenmedi) eski konu yıldızıyla sayılmaz: 0/0.
 */
export function testsProgress(
  skills: readonly Skill[],
  tests: readonly TopicTest[],
  results: TestResults,
): { earned: number; max: number; completed: number; total: number; bySkill: Partial<Record<Skill, { stars: number; max: number }>> } {
  let earned = 0;
  let max = 0;
  let completed = 0;
  const bySkill: Partial<Record<Skill, { stars: number; max: number }>> = {};
  for (const skill of skills) {
    const ordered = testsForSkill(tests, skill);
    const s = skillStars(ordered, results);
    bySkill[skill] = s;
    earned += s.stars;
    max += s.max;
    if (ordered.length && ordered.every((t) => (results[t.id]?.bestStars ?? 0) >= UNLOCK_STARS)) completed++;
  }
  return { earned, max, completed, total: skills.length, bySkill };
}
