import type { Skill } from './types';

/**
 * Müfredat kategorileri. MEB tablet sınavının resmî kategori/dağılım listesi yayımlanmıyor (2026-2027 kılavuzu);
 * gruplama, MEB okul sitesinde yayımlanan 1. sınıf BİLSEM kitabının 7 alanına (İlişkilendirme, Örüntü, Benzetim,
 * Hafıza, 3 Boyut, Şifreleme, Şekil Tamamlama) ve yayıncıların ortak türlerine dayanır. Bkz. DECISIONS.md.
 */
export type Category = 'pattern' | 'relation' | 'matrix' | 'completion' | 'spatial' | 'memory' | 'cipher';

export const CATEGORIES: readonly Category[] = ['pattern', 'relation', 'matrix', 'completion', 'spatial', 'memory', 'cipher'];

export const CATEGORY_LABELS: Record<Category, string> = {
  pattern: 'Örüntü',
  relation: 'Benzetim ve Sınıflama',
  matrix: 'Matris ve Akıl Yürütme',
  completion: 'Şekil Tamamlama',
  spatial: '3 Boyut ve Uzamsal',
  memory: 'Hafıza ve Dikkat',
  cipher: 'Şifreleme',
};

export const CATEGORY_SKILLS: Record<Category, readonly Skill[]> = {
  pattern: ['pattern', 'number'],
  relation: ['analogy', 'odd', 'relation', 'verbal'],
  matrix: ['matrix', 'balance'],
  completion: ['complete', 'assemble', 'closure', 'puzzle'],
  spatial: ['rotation', 'mirror', 'cubes', 'shadow', 'fold'],
  memory: ['memory', 'subgrid', 'hidden', 'count'],
  cipher: ['cipher'],
};

const OF = Object.fromEntries(
  CATEGORIES.flatMap((c) => CATEGORY_SKILLS[c].map((s) => [s, c] as const)),
) as Record<Skill, Category>;

export const categoryOf = (skill: Skill): Category => OF[skill];

export const isCategory = (v: unknown): v is Category => (CATEGORIES as readonly unknown[]).includes(v);
