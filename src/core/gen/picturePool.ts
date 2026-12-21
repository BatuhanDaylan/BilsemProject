import { pictureItem, pictureLook } from '../pictures';
import type { EmojiItem } from '../types';

/**
 * Bellek ve nesne sayma soruları için sabit, kolayca ayırt edilen resim havuzu.
 * Yalnızca `pictures.ts` kütüphanesindeki somut nesneler (insan karakterleri hariç) seçilir;
 * `pictureLook` ile görsel tekillik garanti edilir.
 */
const PICTURE_POOL_KEYS = [
  'kus',
  'at',
  'balik',
  'ari',
  'inek',
  'elma',
  'muz',
  'cilek',
  'portakal',
  'bal',
  'sut',
  'yumurta',
  'ekmek',
  'kabuk',
  'tuy',
  'yun',
  'kalem',
  'makas',
  'firca',
  'supurge',
  'sapka',
  'tren',
  'cadir',
  'gitar',
  'keman',
  'piyano',
  'basketbol',
  'futbol',
  'tenis',
] as const;

export const PICTURE_POOL: readonly EmojiItem[] = (() => {
  const out: EmojiItem[] = [];
  const seen = new Set<string>();
  for (const key of PICTURE_POOL_KEYS) {
    const item = pictureItem(key);
    if (!item) continue;
    const look = pictureLook(item);
    if (seen.has(look)) continue;
    seen.add(look);
    out.push(item);
  }
  return out;
})();

/**
 * Sağ-sol ve üst-alt belirgin asimetrik, çapraz simetrisi olmayan nesneler:
 * nesne döndürme (`rotation:object`) ve nesnenin aynası (`mirror:object`) beyaz listesi.
 * Fırça, süpürge, kalem, gitar gibi 45° eğik çapraz simetrik nesneler (arı da) ve alt-üstü benzer balık bilerek hariç tutulur.
 */
const ASYMMETRIC_PICTURE_KEYS = ['kus', 'at', 'inek', 'sapka'] as const;

export const ASYMMETRIC_PICTURE_POOL: readonly EmojiItem[] = (() => {
  const out: EmojiItem[] = [];
  const seen = new Set<string>();
  for (const key of ASYMMETRIC_PICTURE_KEYS) {
    const item = pictureItem(key);
    if (!item) continue;
    const look = pictureLook(item);
    if (seen.has(look)) continue;
    seen.add(look);
    out.push(item);
  }
  return out;
})();
