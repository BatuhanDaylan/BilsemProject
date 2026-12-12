import type { Skill } from './types';

/**
 * Üçüncü etiket düzeyi: konu (categories.ts) › alt başlık (Skill) › tip. Her prosedürel üreteç ürettiği sorunun
 * tipini `Question.variant` ile işaretler; kimlikler kısa ve kalıcıdır (DB `answers.variant`'a yazılır: değiştirme,
 * yalnızca ekle). Etiketler veli raporu ve çalışma ekranı için Türkçe.
 */
export const VARIANTS: Record<Skill, Record<string, string>> = {
  verbal: { genel: 'Sözel soru' },
} as Record<Skill, Record<string, string>>;

export const variantLabel = (skill: Skill, variant: string | undefined): string =>
  (variant && VARIANTS[skill]?.[variant]) || 'Genel';

/** DB kısıtıyla aynı biçim: küçük harf, rakam, tire; en fazla 30 karakter. */
export const VARIANT_RE = /^[a-z0-9-]{1,30}$/;
