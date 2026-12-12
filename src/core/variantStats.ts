import { SKILLS, type Skill } from './types';
import { VARIANT_RE, VARIANTS } from './variants';

/** Beceri+tip bazında deneme/doğru sayısı. Anahtar `skill:variant`. Kaynak: cevap günlüğü (sunucuda variant_stats()). */
export type VariantStat = { attempts: number; correct: number };
export type VariantStats = Record<string, VariantStat>;

export const variantKey = (skill: Skill, variant: string) => `${skill}:${variant}`;

export function recordVariant(stats: VariantStats, skill: Skill, variant: string | undefined, correct: boolean): VariantStats {
  if (!variant) return stats;
  const k = variantKey(skill, variant);
  const s = stats[k] ?? { attempts: 0, correct: 0 };
  return { ...stats, [k]: { attempts: s.attempts + 1, correct: s.correct + (correct ? 1 : 0) } };
}

/** Cihaz ve sunucu: anahtar başına daha çok denemesi olan kazanır (günlük yalnızca büyür; profil birleştirmesiyle aynı kural). */
export function mergeVariantStats(a: VariantStats, b: VariantStats): VariantStats {
  const out: VariantStats = { ...a };
  for (const [k, s] of Object.entries(b)) if (!out[k] || s.attempts > out[k].attempts) out[k] = s;
  return out;
}

/** Kayıttan/sunucudan gelen güvenilmez veri: bilinmeyen beceri, bozuk tip veya sayı atılır. */
export function sanitizeVariantStats(raw: unknown): VariantStats {
  const out: VariantStats = {};
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    const [skill, variant, extra] = k.split(':');
    const s = v as Partial<VariantStat> | null;
    if (extra !== undefined || !(SKILLS as readonly string[]).includes(skill) || !VARIANT_RE.test(variant ?? '')) continue;
    if (!s || !Number.isInteger(s.attempts) || !Number.isInteger(s.correct)) continue;
    if (s.attempts! < 0 || s.correct! < 0 || s.correct! > s.attempts!) continue;
    out[k] = { attempts: s.attempts!, correct: s.correct! };
  }
  return out;
}

/** Sunucu satırları (variant_stats) → VariantStats. */
export function fromRows(rows: { skill: string; variant: string; attempts: number; correct: number }[]): VariantStats {
  const obj = Object.fromEntries(rows.map((r) => [`${r.skill}:${r.variant}`, { attempts: r.attempts, correct: r.correct }]));
  return sanitizeVariantStats(obj);
}

const MIN_TRIED = 2;
/** Laplace düzeltmeli başarı oranı: az denemede uç değerlere savrulmaz. */
const rate = (s: VariantStat | undefined) => ((s?.correct ?? 0) + 1) / ((s?.attempts ?? 0) + 2);

/**
 * Becerinin pekiştirilecek tipi: önce yeterince denenmemiş tipler (rastgele biri), yoksa başarı oranı en düşük tip.
 * Tek tipli beceride null (seçim gereksiz). `candidates`: bu zorlukta üretilebilen tipler (next.ts).
 */
export function weakestVariant(
  stats: VariantStats,
  skill: Skill,
  rng: () => number,
  candidates: readonly string[] = Object.keys(VARIANTS[skill] ?? {}),
): string | null {
  const ids = candidates;
  if (ids.length < 2) return null;
  const untried = ids.filter((v) => (stats[variantKey(skill, v)]?.attempts ?? 0) < MIN_TRIED);
  if (untried.length) return untried[Math.floor(rng() * untried.length)];
  return ids.reduce((a, b) => (rate(stats[variantKey(skill, b)]) < rate(stats[variantKey(skill, a)]) ? b : a));
}

/** Veli raporu: yeterince denenmiş, başarısı %60'ın altındaki tipler, en zayıftan başlayarak. */
export function weakVariants(stats: VariantStats, minAttempts = 4, below = 0.6): { skill: Skill; variant: string; rate: number }[] {
  return Object.entries(stats)
    .filter(([, s]) => s.attempts >= minAttempts && s.correct / s.attempts < below)
    .map(([k, s]) => {
      const [skill, variant] = k.split(':');
      return { skill: skill as Skill, variant, rate: s.correct / s.attempts };
    })
    .sort((a, b) => a.rate - b.rate);
}
