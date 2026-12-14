import type { Features } from '@/config/features';

/**
 * İlk açılış tanıtımı: içerik (veri) ve açılış yönlendirme kararları. Ekranlar ince kalır, kararlar burada test edilir.
 * Metin yalnızca uygulamada gerçekten olanı anlatır (sahte sayı/yorum yok).
 */
export type Slide = {
  id: 'welcome' | 'test' | 'exam' | 'lessons' | 'parent';
  title: string;
  /** Başlıkta ana renkle vurgulanan parça (başlığın içinde geçer). */
  highlight: string;
  body: string;
  /** Sayfanın görseli; yoksa maskot gösterilir (ilk sayfa). */
  emoji?: string;
  /** Henüz yok: "Yakında" etiketiyle gösterilir. */
  soon?: boolean;
};

/** Veliye konuşur (tanıtımı uygulamayı indiren veli okur); Bilsem Plus'ın tanıtım düzeninden esinlenildi. */
export const SLIDES: Slide[] = [
  {
    id: 'welcome',
    title: "Çocuğunuz BİLSEM'e eğlenerek hazırlansın",
    highlight: 'eğlenerek',
    body: "İlkokulun ilk yıllarında BİLSEM'e hazırlanan çocuklar için sorular, denemeler ve veli takibi bir arada.",
  },
  {
    id: 'test',
    title: 'Konu konu test çözsün',
    highlight: 'test çözsün',
    body: 'Örüntü, şifreleme, hafıza gibi BİLSEM soru türleri. Zorlandığı türden daha çok soru gelir.',
    emoji: '🧩',
  },
  {
    id: 'exam',
    title: 'Gerçek sınav gibi deneme',
    highlight: 'deneme',
    body: 'Süre tutarak sınav provası yapsın, sonucu sonunda görsün.',
    emoji: '⏱️',
  },
  {
    id: 'lessons',
    title: 'Konu anlatımı',
    highlight: 'Konu anlatımı',
    body: 'Her soru türünü adım adım anlatan dersler.',
    emoji: '📚',
    soon: true,
  },
  {
    id: 'parent',
    title: 'Gelişimini takip edin',
    highlight: 'Gelişimini',
    body: 'Ne kadar çalıştığını ve hangi konuda zorlandığını veli panelinde görün.',
    emoji: '👨‍👩‍👧',
  },
];

export function visibleSlides(f: Features): Slide[] {
  if (f.introTopicLessons === 'off') return SLIDES.filter((s) => s.id !== 'lessons');
  if (f.introTopicLessons === 'on') return SLIDES.map((s) => (s.id === 'lessons' ? { ...s, soon: false } : s));
  return SLIDES;
}

/**
 * Sayfaya göre çerçeve öğeleri (Bilsem Plus düzeni): geri oku 2. sayfadan itibaren, "Zaten hesabım var" düğmesi
 * yalnızca ilk sayfada, küçük "Hesabım var, giriş yap" bağlantısı yalnızca son sayfada (tek sayfa değilse).
 * Ana düğme: ilk sayfada "Keşfetmeye başla", arada "Devam", son sayfada "Başlayalım".
 */
export function introChrome(
  page: number,
  count: number,
): { back: boolean; haveAccount: boolean; existingAccountLink: boolean; action: 'discover' | 'next' | 'start' } {
  const first = page === 0;
  const last = page >= count - 1;
  return {
    back: !first,
    haveAccount: first,
    existingAccountLink: last && !first,
    action: last ? 'start' : first ? 'discover' : 'next',
  };
}

/**
 * Adım çubuğu kaydırma konumunu sayfa sayfa değil akıcı izler: kaydırma konumu `input` aralığında değişirken
 * doluluk `output` aralığında (0–1) değişir. İlk sayfada bir adım dolu, son sayfada tam dolu.
 */
export function progressRange(pageWidth: number, count: number): { input: [number, number]; output: [number, number] } {
  const n = Math.max(1, count);
  const end = pageWidth > 0 && n > 1 ? (n - 1) * pageWidth : 1;
  return { input: [0, end], output: [1 / n, 1] };
}

/**
 * Ekran boyuna göre tanıtım ölçüleri. Genişlik yükseklikten büyükse görsel solda, yazı sağda (`row`); uygulamanın
 * genel "yatay" kuralından (≥600) bağımsız, dar telefonlar da yatayda yan yana dizilir. Kısa ekranda görsel ve başlık
 * küçülür ki açıklama düğmelerin arkasında kalmasın. `visual` maskotun, `emoji` emojinin boyu; `title` başlık puntosu.
 */
export function introSizing(
  width: number,
  height: number,
): { row: boolean; visual: number; emoji: number; title: number } {
  if (width > height) {
    if (height >= 600) return { row: true, visual: 220, emoji: 140, title: 32 };
    if (height >= 360) return { row: true, visual: 150, emoji: 96, title: 30 };
    return { row: true, visual: 100, emoji: 64, title: 22 };
  }
  if (height >= 780) return { row: false, visual: 240, emoji: 150, title: 32 };
  if (height >= 640) return { row: false, visual: 180, emoji: 110, title: 28 };
  return { row: false, visual: 130, emoji: 80, title: 24 };
}

/**
 * Yalnızca ilk sayfaya ait öğeler ("Zaten hesabım var") kaydırmayla birlikte solar: ilk sayfada 1, ikinci sayfada 0.
 * Yatayda aynı değer bu öğenin genişliğini de daraltır, ana düğme kayarak ortaya gelir.
 */
export function firstPageFade(pageWidth: number): { input: [number, number]; output: [number, number] } {
  return { input: [0, pageWidth > 0 ? pageWidth : 1], output: [1, 0] };
}

/**
 * Yalnızca son sayfaya ait küçük "Hesabım var, giriş yap" bağlantısı kaydırmayla birlikte belirir:
 * sondan bir önceki sayfada 0, son sayfada 1. Tek sayfada 0 kalır (ilk sayfadaki düğmeyle çakışmasın).
 */
export function lastPageFade(
  pageWidth: number,
  count: number,
): { input: [number, number]; output: [number, number] } {
  if (count <= 1) return { input: [0, 1], output: [0, 0] };
  const w = pageWidth > 0 ? pageWidth : 1;
  return { input: [(count - 2) * w, (count - 1) * w], output: [0, 1] };
}

/** Yatay kaydırma konumundan sayfa numarası. Genişlik pencereninki değil, kaydırıcının ölçülen genişliği olmalı. */
export function pageFromOffset(offsetX: number, pageWidth: number, count: number): number {
  if (pageWidth <= 0 || count <= 0) return 0;
  return Math.min(count - 1, Math.max(0, Math.round(offsetX / pageWidth)));
}

export type StartMode = 'in' | 'up';
export type IntroScreen = 'welcome' | 'sign-in' | 'child-setup';
export type ChildSetupOrigin = 'welcome' | 'sign-in';
export type IntroRedirectTarget = '/welcome' | '/sign-in' | '/sign-in?mode=up';

/** Giriş ekranının `mode` parametresi: yoksa null; geçersiz/boş değer giriş moduna düşer. */
export function parseStartMode(raw: string | string[] | undefined): StartMode | null {
  if (raw === undefined) return null;
  const v = Array.isArray(raw) ? raw[0] : raw;
  return v === 'up' ? 'up' : 'in';
}

/** Tanıtımın `tekrar` parametresi: yalnızca '1' tekrar gösterim sayılır. */
export function parseReplay(raw: string | string[] | undefined): boolean {
  return (Array.isArray(raw) ? raw[0] : raw) === '1';
}

/** `child-setup`'ın `from` parametresi: yalnızca bilinen giriş öncesi kaynaklar kabul edilir. */
export function parseChildSetupFrom(raw: string | string[] | undefined): ChildSetupOrigin | null {
  const v = Array.isArray(raw) ? raw[0] : raw;
  return v === 'welcome' || v === 'sign-in' ? v : null;
}

/** `child-setup`'ın `edit` parametresi: yalnızca '1' düzenleme modu sayılır. */
export function parseChildSetupEdit(raw: string | string[] | undefined): boolean {
  return (Array.isArray(raw) ? raw[0] : raw) === '1';
}

/**
 * Giriş öncesi açılışta hangi ekranın görüneceği guard düşüşüne bırakılmaz: `welcome`, `sign-in` ve
 * giriş yapılmamış `child-setup` ekranları birbirine açıkça yönlendirir.
 * null = bu ekran açık kalsın.
 */
export function introRedirect(a: {
  screen: IntroScreen;
  introSeen: boolean;
  mode: StartMode | null;
  /** Giriş kartındaki "Uygulamayı tanıyın" bağlantısıyla açıldı: görülmüş olsa da gösterilir. */
  replay?: boolean;
  /** Hesap oluşturmadan önce girilmiş, henüz sunucuya yazılmamış çocuk bilgisi var mı. */
  hasPendingChild?: boolean;
  /** `child-setup` ekranına hangi giriş öncesi ekrandan gelindi. */
  from?: ChildSetupOrigin | null;
}): IntroRedirectTarget | null {
  const pending = a.hasPendingChild === true;
  if (a.screen === 'welcome') {
    if (!a.introSeen || a.replay) return null;
    return pending ? '/sign-in?mode=up' : '/sign-in';
  }
  if (a.screen === 'child-setup') {
    if ((a.from ?? null) !== null) return null;
    if (pending) return '/sign-in?mode=up';
    return a.introSeen ? '/sign-in' : '/welcome';
  }
  return !a.introSeen && !pending && a.mode === null ? '/welcome' : null;
}

/** "Tanıtım görüldü" bilgisinin deposu (cihazda; testte sahtesi verilir). */
export type IntroStore = { load(): Promise<boolean>; save(): Promise<void> };
