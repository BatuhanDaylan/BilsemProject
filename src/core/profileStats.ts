import type { AdventureState } from './adventure';
import { examStars, type ExamBest } from './exam';
import type { Stars, TopicStars } from './topicTest';

/** Çocuğun konu testleri, macera durakları ve numaralı denemelerden topladığı toplam yıldız sayısı. */
export function totalStars(topicStars: TopicStars, adventure: AdventureState, examBest: ExamBest): number {
  let sum = 0;
  for (const s of Object.values(topicStars)) {
    if (s !== undefined) sum += s;
  }
  for (const s of Object.values(adventure.stars)) {
    sum += s;
  }
  for (const best of Object.values(examBest)) {
    sum += examStars(best);
  }
  return sum;
}

/** Kategori yıldızına göre çocuk dostu güç metni (yüzde yerine). */
export function strengthText(stars: Stars): string {
  switch (stars) {
    case 3:
      return 'Güçlü yönün';
    case 2:
      return 'İyi gidiyorsun';
    case 1:
      return 'Biraz daha çalışalım';
    case 0:
      return 'Henüz keşfetmedin';
  }
}

/** E-postayı kısmen gizler: "ornek@site.com" → "or***@site.com". Geçersiz biçimde yalnızca "***" döner. */
export function maskEmail(email: string): string {
  const at = email.lastIndexOf('@');
  if (at <= 0 || at === email.length - 1) return '***';
  const local = Array.from(email.slice(0, at));
  const shown = local.slice(0, Math.min(2, local.length - 1)).join('');
  return `${shown}***${email.slice(at)}`;
}
