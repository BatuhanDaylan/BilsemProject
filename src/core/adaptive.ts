import { SKILLS, type Rng, type Skill } from './types';

export type SkillStat = { ability: number; attempts: number; correct: number };
export type Profile = Record<Skill, SkillStat>;

const START_ABILITY = 2;
const MIN = 0.5;
const MAX = 5.5;
const K = 0.6; // öğrenme hızı: büyük → hızlı ama oynak
const COLD_START = 2; // her beceri önce bu kadar denenir
/** P(doğru)=0.7 için zorluk, yeteneğin ln(0.7/0.3)≈0.85 altında olmalı. */
const TARGET_OFFSET = Math.log(0.7 / 0.3);

export const newProfile = (): Profile =>
  Object.fromEntries(SKILLS.map((s) => [s, { ability: START_ABILITY, attempts: 0, correct: 0 }])) as Profile;

const isCount = (n: unknown): n is number => Number.isInteger(n) && (n as number) >= 0;

/** Kayıttan gelen güvenilmez veriyi profile çevir; bozuk/eksik beceri varsayılana döner. */
export function sanitizeProfile(saved: unknown): Profile {
  const base = newProfile();
  if (typeof saved !== 'object' || saved === null) return base;
  for (const s of SKILLS) {
    const st = (saved as Record<string, Partial<SkillStat> | undefined>)[s];
    const valid =
      Number.isFinite(st?.ability) && isCount(st?.attempts) && isCount(st?.correct) && st!.correct! <= st!.attempts!;
    if (valid) base[s] = { ability: Math.max(MIN, Math.min(MAX, st!.ability!)), attempts: st!.attempts!, correct: st!.correct! };
  }
  return base;
}

/** Cihaz önbelleği + sunucu: attempts yalnızca artar, bu yüzden beceri başına çok olan daha yenidir. */
export const mergeProfiles = (a: Profile, b: Profile): Profile =>
  Object.fromEntries(SKILLS.map((s) => [s, b[s].attempts > a[s].attempts ? b[s] : a[s]])) as Profile;

export const pCorrect = (ability: number, difficulty: number) => 1 / (1 + Math.exp(-(ability - difficulty)));

export const targetDifficulty = (ability: number) =>
  Math.max(1, Math.min(5, Math.round(ability - TARGET_OFFSET)));

/** Cevaptan sonra yeteneği güncelle (yeni nesne döner). */
export function update(profile: Profile, skill: Skill, difficulty: number, correct: boolean): Profile {
  const s = profile[skill];
  const ability = s.ability + K * ((correct ? 1 : 0) - pCorrect(s.ability, difficulty));
  return {
    ...profile,
    [skill]: {
      ability: Math.max(MIN, Math.min(MAX, ability)),
      attempts: s.attempts + 1,
      correct: s.correct + (correct ? 1 : 0),
    },
  };
}

/**
 * Sıradaki beceri: önce soğuk başlangıç, sonra zayıf olana ağırlıklı rastgele.
 * `available`: o an soru üretilebilen beceriler (ör. soru bankası boşsa sözel hariç).
 */
export function pickSkill(profile: Profile, rng: Rng, focus?: Skill, available: readonly Skill[] = SKILLS): Skill {
  if (focus && available.includes(focus) && rng() < 0.7) return focus;
  const cold = available.filter((s) => profile[s].attempts < COLD_START);
  if (cold.length) return cold[Math.floor(rng() * cold.length)];
  const weights = available.map((s) => (MAX + 0.5 - profile[s].ability) ** 2);
  let r = rng() * weights.reduce((a, b) => a + b, 0);
  for (let i = 0; i < available.length; i++) {
    r -= weights[i];
    if (r <= 0) return available[i];
  }
  return available[available.length - 1];
}

/** En az bir kez denenmiş beceriler içinde en düşük yetenek. */
const MIN_ATTEMPTS_FOR_WEAKEST = 3;

/**
 * En zayıf beceri: yeterli verisi (≥3 cevap) olan beceriler arasında en düşük yetenek. En az 2 beceri
 * karşılaştırılabilir değilse null — tek bir cevapla "en zayıf alan" demek veliyi yanıltır.
 * `exclude`: şu an çalışılamayan beceriler (ör. banka boşken sözel) aday olmaz.
 */
export function weakestSkill(profile: Profile, exclude: readonly Skill[] = []): Skill | null {
  const tried = SKILLS.filter((s) => !exclude.includes(s) && profile[s].attempts >= MIN_ATTEMPTS_FOR_WEAKEST);
  if (tried.length < 2) return null;
  return tried.reduce((a, b) => (profile[b].ability < profile[a].ability ? b : a));
}

/** 0-100 arayüz puanı. */
export const masteryPercent = (ability: number) => Math.round(((ability - MIN) / (MAX - MIN)) * 100);
