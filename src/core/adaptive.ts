import { CATEGORIES, categoryOf, type Category } from './categories';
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

function pickWeighted<T>(items: readonly T[], weight: (t: T) => number, rng: Rng): T {
  const ws = items.map(weight);
  let r = rng() * ws.reduce((a, b) => a + b, 0);
  for (let i = 0; i < items.length; i++) {
    r -= ws[i];
    if (r <= 0) return items[i];
  }
  return items[items.length - 1];
}

/**
 * Sıradaki beceri, iki aşamada: önce müfredat kategorisi, sonra kategorideki beceri. Böylece çok becerili bir
 * kategori (ör. 4 becerili uzamsal) karışık çalışmada payından fazla soru almaz.
 * Soğuk başlangıç: denenmemiş becerisi olan kategoriler önce. Sonra zayıflığa ağırlıklı rastgele (kategori ağırlığı =
 * en zayıf becerisinin ağırlığı).
 * `available`: o an soru üretilebilen beceriler (ör. soru bankası boşsa sözel hariç).
 * `category`: verilirse yalnızca o kategorinin becerileri (kategoride uygun beceri yoksa yok sayılır).
 */
export function pickSkill(
  profile: Profile,
  rng: Rng,
  focus?: Skill,
  available: readonly Skill[] = SKILLS,
  category?: Category,
): Skill {
  if (focus && available.includes(focus) && rng() < 0.7) return focus;
  const inCategory = category ? available.filter((s) => categoryOf(s) === category) : [];
  const pool = inCategory.length ? inCategory : available;
  const skillsOf = (c: Category) => pool.filter((s) => categoryOf(s) === c);
  const cats = CATEGORIES.filter((c) => skillsOf(c).length > 0);
  const isCold = (s: Skill) => profile[s].attempts < COLD_START;
  const coldCats = cats.filter((c) => skillsOf(c).some(isCold));
  if (coldCats.length) {
    const cold = skillsOf(coldCats[Math.floor(rng() * coldCats.length)]).filter(isCold);
    return cold[Math.floor(rng() * cold.length)];
  }
  const weight = (s: Skill) => (MAX + 0.5 - profile[s].ability) ** 2;
  // Kategori ağırlığı = en zayıf becerisinin ağırlığı: ortalama alınsaydı çok becerili kategorideki tek zayıf beceri
  // güçlü komşularıyla seyrelir, çocuk zayıf olduğu yerde yeterince soru görmezdi.
  const cat = pickWeighted(cats, (c) => Math.max(...skillsOf(c).map(weight)), rng);
  return pickWeighted(skillsOf(cat), weight, rng);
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

/**
 * En az bir kez denenmiş beceriler içinde yeteneği en düşük `n` tanesi (artan sırada).
 * Hiç denenmiş beceri yoksa (veya `n <= 0`) boş dizi döner.
 * `exclude`: şu an çalışılamayan beceriler aday olmaz (`weakestSkill` ile tutarlı).
 */
export function weakestSkills(profile: Profile, n: number, exclude: readonly Skill[] = []): Skill[] {
  if (n <= 0) return [];
  return SKILLS.filter((s) => !exclude.includes(s) && profile[s].attempts > 0)
    .sort((a, b) => profile[a].ability - profile[b].ability)
    .slice(0, n);
}

/** 0-100 arayüz puanı. */
export const masteryPercent = (ability: number) => Math.round(((ability - MIN) / (MAX - MIN)) * 100);
