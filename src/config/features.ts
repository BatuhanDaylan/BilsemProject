/**
 * Özellik aç/kapa ayarları: fikirler değiştikçe ekranlar yeniden yazılmadan buradan açılıp kapanır.
 * Ekranlar bu değerleri doğrudan değil, aşağıdaki yardımcılarla okur (testte başka ayar verilebilir).
 */
export type QuickMethod = 'apple' | 'google';

export type Features = {
  /** Hızlı giriş: hesaplar (Apple Developer, Google Cloud) açılıp bağlantı kodu yazılınca true yapılır. */
  quickLogin: Record<QuickMethod, boolean>;
  /** Tanıtımdaki konu anlatımı sayfası: 'soon' = "Yakında" etiketiyle, 'off' = gösterilmez. */
  introTopicLessons: 'soon' | 'on' | 'off';
};

export const FEATURES: Features = {
  quickLogin: { apple: false, google: false },
  introTopicLessons: 'soon',
};

const QUICK_ORDER: QuickMethod[] = ['apple', 'google'];

/** Ekranda gösterilecek hızlı giriş yöntemleri (kapalı olan hiç çizilmez). */
export function quickLoginMethods(f: Features): QuickMethod[] {
  return QUICK_ORDER.filter((m) => f.quickLogin[m]);
}
