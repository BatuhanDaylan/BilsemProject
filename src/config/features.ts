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
  /** Misafir (anonim) girişi: Supabase Anonymous Sign-Ins + hesap bağlama hazır olunca true yapılır. */
  guestLogin: boolean;
};

export const FEATURES: Features = {
  quickLogin: { apple: 'soon', google: 'soon' },
  introTopicLessons: 'soon',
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
