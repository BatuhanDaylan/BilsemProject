/**
 * Resimli sözel sorular için resim kütüphanesi (1. sınıf okuyamaz: şıklar ve kavramlar resimle).
 * Her kavramın emoji karşılığı var; emojisi olmayan veya belirsiz olanlar için Gemini çizimi eklenince `image: true`
 * yapılır ve `src/components/pictureImages.ts`'e dosyası bağlanır (test ikisinin uyumunu denetler).
 * Anahtarlar veritabanında (`questions.pictures`) saklanır: değiştirme, yalnızca ekle.
 */
import type { EmojiItem } from './types';

/** `weak`: emoji kavramı yanlış anlatır (ör. pul için baloncuk) → çizimi gelene kadar gösterilmez, soru metin kalır. */
export type Picture = { emoji: string; label: string; image?: true; weak?: true };

export const PICTURE_KEY_RE = /^[a-z0-9-]{2,24}$/;

export const PICTURES: Record<string, Picture> = {
  // Hayvanlar ve yaşadıkları yer / verdikleri
  kus: { emoji: '🐦', label: 'Kuş' },
  yuva: { emoji: '🪺', label: 'Yuva' },
  at: { emoji: '🐴', label: 'At' },
  ahir: { emoji: '🛖', label: 'Ahır', image: true },
  kumes: { emoji: '🏚️', label: 'Kümes', weak: true, image: true },
  magara: { emoji: '⛰️', label: 'Mağara', weak: true, image: true },
  tuy: { emoji: '🪶', label: 'Tüy' },
  balik: { emoji: '🐟', label: 'Balık' },
  kanat: { emoji: '🪽', label: 'Kanat', image: true },
  pul: { emoji: '🫧', label: 'Pul', weak: true, image: true },
  kurk: { emoji: '🧥', label: 'Kürk', weak: true, image: true },
  kabuk: { emoji: '🐚', label: 'Kabuk' },
  ari: { emoji: '🐝', label: 'Arı' },
  bal: { emoji: '🍯', label: 'Bal' },
  inek: { emoji: '🐄', label: 'İnek' },
  sut: { emoji: '🥛', label: 'Süt' },
  yumurta: { emoji: '🥚', label: 'Yumurta' },
  yun: { emoji: '🧶', label: 'Yün' },
  ekmek: { emoji: '🍞', label: 'Ekmek' },
  // Araçlar ve işleri
  kalem: { emoji: '✏️', label: 'Kalem' },
  yazmak: { emoji: '✍️', label: 'Yazmak', image: true },
  makas: { emoji: '✂️', label: 'Makas' },
  kesmek: { emoji: '✂️', label: 'Kesmek', image: true },
  boyamak: { emoji: '🎨', label: 'Boyamak', image: true },
  silmek: { emoji: '🧽', label: 'Silmek', weak: true, image: true },
  olcmek: { emoji: '📏', label: 'Ölçmek', image: true },
  firca: { emoji: '🖌️', label: 'Fırça' },
  supurge: { emoji: '🧹', label: 'Süpürge' },
  yikamak: { emoji: '🧼', label: 'Yıkamak', image: true },
  supurmek: { emoji: '🧹', label: 'Süpürmek', image: true },
  dikmek: { emoji: '🪡', label: 'Dikmek', image: true },
  // Meslekler ve yerler
  doktor: { emoji: '🧑‍⚕️', label: 'Doktor' },
  hastane: { emoji: '🏥', label: 'Hastane' },
  ogretmen: { emoji: '🧑‍🏫', label: 'Öğretmen' },
  okul: { emoji: '🏫', label: 'Okul' },
  market: { emoji: '🏪', label: 'Market', image: true },
  firin: { emoji: '🥖', label: 'Fırın', weak: true, image: true },
  park: { emoji: '🏞️', label: 'Park', image: true },
  // Mevsimler
  ilkbahar: { emoji: '🌸', label: 'İlkbahar' },
  yaz: { emoji: '☀️', label: 'Yaz' },
  sonbahar: { emoji: '🍂', label: 'Sonbahar' },
  kis: { emoji: '❄️', label: 'Kış' },
  // Meyveler
  elma: { emoji: '🍎', label: 'Elma' },
  muz: { emoji: '🍌', label: 'Muz' },
  cilek: { emoji: '🍓', label: 'Çilek' },
  portakal: { emoji: '🍊', label: 'Portakal' },
  // Müzik aletleri
  gitar: { emoji: '🎸', label: 'Gitar' },
  keman: { emoji: '🎻', label: 'Keman' },
  piyano: { emoji: '🎹', label: 'Piyano' },
  flut: { emoji: '🎶', label: 'Flüt', weak: true, image: true },
  // Sporlar
  basketbol: { emoji: '🏀', label: 'Basketbol' },
  futbol: { emoji: '⚽', label: 'Futbol' },
  tenis: { emoji: '🎾', label: 'Tenis' },
  yuzme: { emoji: '🏊', label: 'Yüzme' },
  // Renkler
  kirmizi: { emoji: '🔴', label: 'Kırmızı' },
  mavi: { emoji: '🔵', label: 'Mavi' },
  sari: { emoji: '🟡', label: 'Sarı' },
  yesil: { emoji: '🟢', label: 'Yeşil' },
  // Kitap türleri
  bilim: { emoji: '🔬', label: 'Bilim' },
  hikaye: { emoji: '📖', label: 'Hikaye' },
  siir: { emoji: '📝', label: 'Şiir' },
  macera: { emoji: '🗺️', label: 'Macera' },
  // Sahneler (mantık sorusunun konusu)
  apartman: { emoji: '🏢', label: 'Apartman' },
  cadir: { emoji: '⛺', label: 'Çadır' },
  tren: { emoji: '🚃', label: 'Tren' },
  bank: { emoji: '🪑', label: 'Bank' },
  kosu: { emoji: '🏃', label: 'Koşu yarışı' },
  'yuzme-yarisi': { emoji: '🏊', label: 'Yüzme yarışı' },
  kitaplar: { emoji: '📚', label: 'Kitaplar' },
  boy: { emoji: '📏', label: 'Boy' },
  yas: { emoji: '🎂', label: 'Yaş' },
  bilet: { emoji: '🎟️', label: 'Bilet sırası' },
  takvim: { emoji: '📅', label: 'Günler' },
  sapka: { emoji: '🧢', label: 'Şapka' },
  // Karakterler (isimler): etiket sorudaki isimle değişir
  kiz1: { emoji: '👧', label: 'Kız', image: true },
  kiz2: { emoji: '👧🏻', label: 'Kız', image: true },
  kiz3: { emoji: '👧🏽', label: 'Kız', image: true },
  kiz4: { emoji: '👱‍♀️', label: 'Kız', image: true },
  kiz5: { emoji: '👩‍🦰', label: 'Kız', image: true },
  erkek1: { emoji: '👦', label: 'Erkek', image: true },
  erkek2: { emoji: '👦🏻', label: 'Erkek', image: true },
  erkek3: { emoji: '👦🏽', label: 'Erkek', image: true },
  erkek4: { emoji: '👱', label: 'Erkek', image: true },
  erkek5: { emoji: '👨‍🦱', label: 'Erkek', image: true },
};

export const isAvatar = (key: string) => /^(kiz|erkek)\d$/.test(key);

/** Anahtarı çizilecek öğeye çevirir; isim verilirse (karakter) etiket ve alt yazı o isim olur. Bilinmeyen anahtar → null. */
export function pictureItem(key: string, name?: string): EmojiItem | null {
  if (!Object.hasOwn(PICTURES, key)) return null;
  const p = PICTURES[key];
  if (p.weak && !p.image) return null;
  return {
    emoji: p.emoji,
    label: name ?? p.label,
    ...(p.image ? { image: key } : {}),
    ...(name ? { name } : {}),
  };
}

/** Ekranda iki öğe aynı mı görünür? (çizimi varsa anahtar, yoksa emoji) — aynı görünen şıklar soruyu bozar. */
export const pictureLook = (i: EmojiItem) => i.image ?? i.emoji;
