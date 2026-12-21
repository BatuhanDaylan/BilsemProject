import { BANK_SKILLS, SKILLS, type Rng, type Skill } from './types';

export const TOPIC_TEST_LENGTH = 10;

export type Stars = 0 | 1 | 2 | 3;

export type TopicStars = Partial<Record<Skill, Stars>>;

export type TopicOutcome = {
  skill: Skill;
  correct: number;
  total: number;
  complete: boolean;
  stars: Stars;
  previousBest: Stars;
  newRecord: boolean;
  /** Numaralı testten geldiyse (DECISIONS #8); yoksa eski tek konu testi. */
  testId?: string;
  testNumber?: number;
};

const SKILL_SET: ReadonlySet<string> = new Set(SKILLS);
const BANK_SKILL_SET: ReadonlySet<Skill> = new Set(BANK_SKILLS);

/** 10 soruluk konu testinde doğru sayısına göre kazanılan yıldız: 9–10 → 3, 7–8 → 2, 4–6 → 1, 0–3 → 0. */
export function starsFor(correct: number): Stars {
  if (correct >= 9) return 3;
  if (correct >= 7) return 2;
  if (correct >= 4) return 1;
  return 0;
}

/** Konu testi sonucunu hesaplar; 10 sorudan az çözüldüyse yıldız ve rekor verilmez. */
export function testOutcome(
  skill: Skill,
  answers: readonly { correct: boolean }[],
  previousBest: Stars,
): TopicOutcome {
  const total = answers.length;
  const correct = answers.reduce((n, a) => n + (a.correct ? 1 : 0), 0);
  const complete = total >= TOPIC_TEST_LENGTH;
  const stars: Stars = complete ? starsFor(correct) : 0;
  const newRecord = complete && stars > previousBest;
  return { skill, correct, total, complete, stars, previousBest, newRecord };
}

/** Yalnızca tamamlanmış ve yeni rekor kıran sonucu kaydeder; aksi hâlde aynı nesneyi döner (yıldız düşmez). */
export function applyResult(stars: TopicStars, outcome: TopicOutcome): TopicStars {
  if (!outcome.complete || !outcome.newRecord) return stars;
  const current = stars[outcome.skill] ?? 0;
  if (outcome.stars <= current) return stars;
  return { ...stars, [outcome.skill]: outcome.stars };
}

/** Cihaz önbelleğinden gelen güvenilmez yıldız kaydını doğrular; geçersiz anahtar/değerleri atar. */
export function sanitizeTopicStars(raw: unknown): TopicStars {
  const out: TopicStars = {};
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    if (!SKILL_SET.has(k)) continue;
    if (typeof v !== 'number' || !Number.isInteger(v) || v < 0 || v > 3) continue;
    out[k as Skill] = (v === 0 ? 0 : v) as Stars;
  }
  return out;
}

/** Banka konuları bankada o konudan en az 10 soru varsa görünür; prosedürel konular her zaman görünür. */
export function isTopicVisible(skill: Skill, bank: readonly { skill: Skill }[]): boolean {
  if (!BANK_SKILL_SET.has(skill)) return true;
  let count = 0;
  for (const item of bank) {
    if (item.skill === skill) {
      count++;
      if (count >= TOPIC_TEST_LENGTH) return true;
    }
  }
  return false;
}

/** Test sonucu başlığı: yarım testte yönlendirme, tamamlanan testte yıldıza göre kutlama metni. */
export function resultTitle(outcome: TopicOutcome): string {
  if (!outcome.complete) return 'Yıldız için 10 soruyu bitir';
  return starTitle(outcome.stars);
}

/** Yıldıza göre kutlama başlığı (konu testi ve deneme sonucu). */
export function starTitle(stars: Stars): string {
  switch (stars) {
    case 3:
      return 'Mükemmel!';
    case 2:
      return 'Harika!';
    case 1:
      return 'Güzel iş!';
    case 0:
      return 'Tekrar deneyelim!';
  }
}

export type TopicProgress = { earned: number; max: number; completed: number; total: number };

/** Konular sekmesinin genel ilerlemesi: görünür konuların yıldız toplamı ve en az 1 yıldızlı konu sayısı. */
export function topicProgress(skills: readonly Skill[], stars: TopicStars): TopicProgress {
  let earned = 0;
  let completed = 0;
  for (const skill of skills) {
    const s = stars[skill] ?? 0;
    earned += s;
    if (s > 0) completed++;
  }
  return { earned, max: skills.length * 3, completed, total: skills.length };
}

/** Konu testinden çıkış isteği (✕, Android geri): ilk soruda da onay sorulur (kullanıcı kararı). Test bittiyse (sonuçlara
 * geçiliyor) ya da çıkış zaten başladıysa (iki hızlı basış konu sayfasını da kapatmasın) karışılmaz. */
export type TopicExitAction = 'confirm' | 'ignore';

export function topicExitAction(finished: boolean, leaving: boolean): TopicExitAction {
  return finished || leaving ? 'ignore' : 'confirm';
}

const EASY_DIFFICULTIES = [1, 2] as const;
const HARD_DIFFICULTIES = [4, 5] as const;

/**
 * 10 soruluk konu testinde sorunun sırasına (0 tabanlı) göre sabit zorluk dağılımı:
 * 0–2 → kolay (1 veya 2), 3–5 → orta (3), 6–9 → zor (4 veya 5).
 * Aralık dışı değerler 0..9 sınırlarına çekilir.
 */
export function topicDifficulty(step: number, rng: Rng): number {
  const clamped = Math.max(0, Math.min(TOPIC_TEST_LENGTH - 1, Math.floor(step)));
  if (clamped <= 2) return EASY_DIFFICULTIES[Math.floor(rng() * EASY_DIFFICULTIES.length)];
  if (clamped <= 5) return 3;
  return HARD_DIFFICULTIES[Math.floor(rng() * HARD_DIFFICULTIES.length)];
}
