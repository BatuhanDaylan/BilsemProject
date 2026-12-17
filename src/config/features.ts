import type { LessonSlide } from '../content/lessons';
import type { Skill } from '../core/types';

/**
 * Özellik aç/kapa ayarları: fikirler değiştikçe ekranlar yeniden yazılmadan buradan açılıp kapanır.
 * Ekranlar bu değerleri doğrudan değil, aşağıdaki yardımcılarla okur (testte başka ayar verilebilir).
 */
export type QuickMethod = 'apple' | 'google';

export type QuickLoginState = 'on' | 'soon' | 'off';

export type Features = {
  /** Hızlı giriş: 'on' = çalışır, 'soon' = "Yakında" etiketiyle görünür (OAuth açılmaz), 'off' = gizli. */
  quickLogin: Record<QuickMethod, QuickLoginState>;
  /** Tanıtımdaki konu anlatımı sayfası: 'soon' = "Yakında" etiketiyle, 'off' = gösterilmez. */
  introTopicLessons: 'soon' | 'on' | 'off';
  /** Konu sayfasındaki "Önce öğren" anlatımı: 'on' + içerik varsa görünür, 'off' = gizli. */
  topicLessons: 'on' | 'off';
  /** Misafir (anonim) girişi: Supabase Anonymous Sign-Ins + hesap bağlama hazır olunca true yapılır. */
  guestLogin: boolean;
};

export const FEATURES: Features = {
  quickLogin: { apple: 'soon', google: 'soon' },
  introTopicLessons: 'soon',
  topicLessons: 'off',
  guestLogin: false,
};

const QUICK_ORDER: QuickMethod[] = ['apple', 'google'];

/** Ekranda gösterilecek hızlı giriş yöntemleri ('off' olan hiç çizilmez). */
export function quickLoginMethods(f: Features): QuickMethod[] {
  return QUICK_ORDER.filter((m) => f.quickLogin[m] !== 'off');
}

/** Hızlı giriş yöntemi gerçekten OAuth başlatabilir mi ('soon' ve 'off' başlatmaz). */
export function isQuickLoginEnabled(f: Features, method: QuickMethod): boolean {
  return f.quickLogin[method] === 'on';
}

/** Misafir (anonim) girişi açık mı (kapalıyken arka uca istek atılmaz). */
export function isGuestLoginEnabled(f: Features): boolean {
  return f.guestLogin;
}

/** Konu sayfasında "Önce öğren" düğmesi gösterilsin mi (anahtar 'on' ve en az 1 slayt varsa). */
export function hasLesson(
  f: Features,
  skill: Skill,
  lessons: Partial<Record<Skill, LessonSlide[]>>,
): boolean {
  return f.topicLessons === 'on' && (lessons[skill]?.length ?? 0) > 0;
}
