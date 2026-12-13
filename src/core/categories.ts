import type { Skill } from './types';

/**
 * Müfredat kategorileri: MEB Grup Tarama Uygulayıcı Kılavuzu'ndaki soru türlerinin hazırlık literatüründe toplandığı
 * 5 ana başlık (docs/bilsem-sinav-kapsami.md). MEB resmî kategori/dağılım listesi yayımlamıyor. Bkz. DECISIONS.md #5.
 */
export type Category = 'logic' | 'perception' | 'spatial' | 'memory' | 'verbalNumeric';

export const CATEGORIES: readonly Category[] = ['logic', 'perception', 'spatial', 'memory', 'verbalNumeric'];

export const CATEGORY_LABELS: Record<Category, string> = {
  logic: 'Mantıksal Akıl Yürütme',
  perception: 'Görsel Algı ve Dikkat',
  spatial: 'Uzamsal Düşünme',
  memory: 'Bellek ve Kodlama',
  verbalNumeric: 'Sözel ve Sayısal',
};

export const CATEGORY_SKILLS: Record<Category, readonly Skill[]> = {
  logic: ['pattern', 'matrix', 'analogy', 'odd', 'relation', 'balance'],
  perception: ['complete', 'assemble', 'closure', 'puzzle', 'shadow', 'subgrid', 'hidden', 'count', 'difference', 'constancy', 'negative'],
  spatial: ['rotation', 'mirror', 'cubes', 'fold', 'topview', 'cubenet'],
  memory: ['memory', 'cipher', 'span', 'path'],
  verbalNumeric: ['number', 'verbal'],
};

const OF = Object.fromEntries(
  CATEGORIES.flatMap((c) => CATEGORY_SKILLS[c].map((s) => [s, c] as const)),
) as Record<Skill, Category>;

export const categoryOf = (skill: Skill): Category => OF[skill];

export const isCategory = (v: unknown): v is Category => (CATEGORIES as readonly unknown[]).includes(v);
