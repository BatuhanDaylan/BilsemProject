import { FEATURES, type Features } from '@/config/features';

import {
  firstPageFade,
  introChrome,
  introRedirect,
  introSizing,
  lastPageFade,
  pageFromOffset,
  parseChildSetupEdit,
  parseChildSetupFrom,
  parseReplay,
  parseStartMode,
  progressRange,
  SLIDES,
  visibleSlides,
  type IntroScreen,
  type StartMode,
} from '../intro';

describe('introChrome (sayfaya göre üst/alt öğeler, Plus düzeni)', () => {
  it('ilk sayfa: geri oku yok, "Zaten hesabım var" var, düğme "Keşfetmeye başla"', () => {
    expect(introChrome(0, 5)).toEqual({
      back: false,
      haveAccount: true,
      existingAccountLink: false,
      action: 'discover',
    });
  });

  it('ara sayfa: geri oku var, "Zaten hesabım var" yok, düğme Devam', () => {
    expect(introChrome(1, 5)).toEqual({
      back: true,
      haveAccount: false,
      existingAccountLink: false,
      action: 'next',
    });
  });

  it('son sayfa: düğme "Başlayalım", altında küçük "Hesabım var, giriş yap" bağlantısı', () => {
    expect(introChrome(4, 5)).toEqual({
      back: true,
      haveAccount: false,
      existingAccountLink: true,
      action: 'start',
    });
  });

  it('konu anlatımı kapalıyken (4 sayfa) dördüncü sayfa son sayfadır', () => {
    expect(introChrome(3, 4)).toEqual({
      back: true,
      haveAccount: false,
      existingAccountLink: true,
      action: 'start',
    });
  });

  it('tek sayfa: hem ilk hem son, düğme "Başlayalım" ve çift giriş düğmesi yok', () => {
    expect(introChrome(0, 1)).toEqual({
      back: false,
      haveAccount: true,
      existingAccountLink: false,
      action: 'start',
    });
  });
});

describe('progressRange (adım çubuğu kaydırmayı akıcı izler)', () => {
  it('ilk sayfada bir adım dolu, son sayfanın konumunda tamamen dolu', () => {
    expect(progressRange(350, 5)).toEqual({ input: [0, 1400], output: [0.2, 1] });
  });

  it('genişlik ölçülmeden de geçerli aralık (sıfıra bölme yok)', () => {
    expect(progressRange(0, 4)).toEqual({ input: [0, 1], output: [0.25, 1] });
  });

  it('tek sayfa: hep dolu', () => {
    expect(progressRange(350, 1)).toEqual({ input: [0, 1], output: [1, 1] });
  });
});

describe('firstPageFade (ilk sayfaya özel öğeler kaydırmayla solar)', () => {
  it('ilk sayfada tam görünür, ikinci sayfanın konumunda tamamen kaybolur', () => {
    expect(firstPageFade(350)).toEqual({ input: [0, 350], output: [1, 0] });
  });

  it('genişlik ölçülmeden de geçerli aralık (sıfıra bölme yok)', () => {
    expect(firstPageFade(0)).toEqual({ input: [0, 1], output: [1, 0] });
  });
});

describe('lastPageFade (son sayfadaki giriş bağlantısı kaydırmayla belirir)', () => {
  it('sondan bir önceki sayfada 0, son sayfada 1', () => {
    expect(lastPageFade(350, 5)).toEqual({ input: [1050, 1400], output: [0, 1] });
    expect(lastPageFade(350, 4)).toEqual({ input: [700, 1050], output: [0, 1] });
  });

  it('genişlik ölçülmeden de geçerli aralık (sıfıra bölme yok)', () => {
    expect(lastPageFade(0, 5)).toEqual({ input: [3, 4], output: [0, 1] });
  });

  it('tek sayfada her zaman 0 (ilk sayfadaki düğmeyle çakışmaz)', () => {
    expect(lastPageFade(350, 1)).toEqual({ input: [0, 1], output: [0, 0] });
  });
});

describe('introSizing (ekran boyuna göre tanıtım ölçüleri)', () => {
  it('normal telefon dik: büyük görsel, büyük başlık', () => {
    expect(introSizing(390, 844)).toEqual({ row: false, visual: 240, emoji: 150, title: 32 });
  });

  it('kısa telefon dik (iPhone SE): orta boy', () => {
    expect(introSizing(375, 667)).toEqual({ row: false, visual: 180, emoji: 110, title: 28 });
  });

  it('çok kısa telefon dik (eski SE): küçük, açıklama düğmelerin altında kalmasın', () => {
    expect(introSizing(320, 568)).toEqual({ row: false, visual: 130, emoji: 80, title: 24 });
  });

  it('telefon yatay: yan yana', () => {
    expect(introSizing(844, 390)).toEqual({ row: true, visual: 150, emoji: 96, title: 30 });
  });

  it('dar telefon yatay da yan yana olur (genişlik 600 altında olsa bile)', () => {
    expect(introSizing(568, 320)).toEqual({ row: true, visual: 100, emoji: 64, title: 22 });
  });

  it('tablet yatay: yan yana, büyük', () => {
    expect(introSizing(1024, 768)).toEqual({ row: true, visual: 220, emoji: 140, title: 32 });
  });
});

describe('pageFromOffset (tanıtım sayfası, kaydırma konumundan)', () => {
  it('sayfa genişliği pencereden dar olsa da doğru sayfa (kenar boşluklu telefon)', () => {
    expect(pageFromOffset(700, 350, 4)).toBe(2);
  });

  it('yarıdan fazla kaydırılınca sonraki sayfa', () => {
    expect(pageFromOffset(200, 350, 4)).toBe(1);
    expect(pageFromOffset(150, 350, 4)).toBe(0);
  });

  it('sınır dışına taşan kaydırma ilk/son sayfaya sabitlenir', () => {
    expect(pageFromOffset(-40, 350, 3)).toBe(0);
    expect(pageFromOffset(5000, 350, 3)).toBe(2);
  });

  it('genişlik henüz ölçülmediyse ilk sayfa', () => {
    expect(pageFromOffset(300, 0, 4)).toBe(0);
  });
});

const lessons = (v: Features['introTopicLessons']): Features => ({ ...FEATURES, introTopicLessons: v });

describe('visibleSlides', () => {
  it("'soon': 5 sayfa, konu anlatımı veli takibinden önce ve 'Yakında'", () => {
    const s = visibleSlides(lessons('soon'));
    expect(s.map((x) => x.id)).toEqual(['welcome', 'test', 'exam', 'lessons', 'parent']);
    expect(s[3].soon).toBe(true);
  });

  it("'off': konu anlatımı gösterilmez, 4 sayfa", () => {
    const s = visibleSlides(lessons('off'));
    expect(s.map((x) => x.id)).toEqual(['welcome', 'test', 'exam', 'parent']);
  });

  it("'on': 5 sayfa, konu anlatımı artık 'Yakında' değil", () => {
    const s = visibleSlides(lessons('on'));
    expect(s).toHaveLength(5);
    expect(s[3].soon).toBeFalsy();
  });
});

describe('SLIDES metni', () => {
  it('vurgulanan kelime başlığın içinde geçer', () => {
    for (const s of SLIDES) expect(s.title).toContain(s.highlight);
  });

  it('hiçbir metinde rakam yok (sahte sayı vaadi yazılmasın)', () => {
    for (const s of SLIDES) expect(`${s.title} ${s.body}`).not.toMatch(/\d/);
  });

  it('ilk sayfa uygulamayı tanıtır ve maskotu gösterir (emoji yok)', () => {
    expect(SLIDES[0].id).toBe('welcome');
    expect(SLIDES[0].emoji).toBeUndefined();
    for (const s of SLIDES.slice(1)) expect(s.emoji).toBeTruthy();
  });

  it('sayfalar gerçek özellikleri, onaylanan sırayla anlatır', () => {
    expect(SLIDES.map((s) => s.title)).toEqual([
      "Çocuğunuz BİLSEM'e eğlenerek hazırlansın",
      'Konu konu test çözsün',
      'Gerçek sınav gibi deneme',
      'Konu anlatımı',
      'Gelişimini takip edin',
    ]);
  });
});

describe('parseStartMode', () => {
  it('geçerli değerler aynen döner', () => {
    expect(parseStartMode('up')).toBe('up');
    expect(parseStartMode('in')).toBe('in');
  });

  it('parametre yoksa null', () => {
    expect(parseStartMode(undefined)).toBeNull();
  });

  it('geçersiz ya da boş değer giriş moduna düşer', () => {
    expect(parseStartMode('admin')).toBe('in');
    expect(parseStartMode('')).toBe('in');
  });

  it('dizi gelirse ilk öğe kullanılır', () => {
    expect(parseStartMode(['up', 'in'])).toBe('up');
  });
});

describe('parseReplay', () => {
  it("yalnızca '1' tekrar gösterim sayılır", () => {
    expect(parseReplay('1')).toBe(true);
    expect(parseReplay(['1'])).toBe(true);
    expect(parseReplay(undefined)).toBe(false);
    expect(parseReplay('evet')).toBe(false);
  });
});

describe('parseChildSetupFrom', () => {
  it("yalnızca 'welcome' ve 'sign-in' kabul edilir", () => {
    expect(parseChildSetupFrom('welcome')).toBe('welcome');
    expect(parseChildSetupFrom('sign-in')).toBe('sign-in');
    expect(parseChildSetupFrom(['welcome', 'sign-in'])).toBe('welcome');
    expect(parseChildSetupFrom(undefined)).toBeNull();
    expect(parseChildSetupFrom('')).toBeNull();
    expect(parseChildSetupFrom('index')).toBeNull();
  });
});

describe('parseChildSetupEdit', () => {
  it("yalnızca '1' düzenleme modu sayılır", () => {
    expect(parseChildSetupEdit('1')).toBe(true);
    expect(parseChildSetupEdit(['1', '0'])).toBe(true);
    expect(parseChildSetupEdit('0')).toBe(false);
    expect(parseChildSetupEdit('')).toBe(false);
    expect(parseChildSetupEdit(undefined)).toBe(false);
  });
});

describe('introRedirect', () => {
  it('tanıtım görülmemişken parametresiz giriş ekranı tanıtıma gider', () => {
    expect(introRedirect({ screen: 'sign-in', introSeen: false, mode: null })).toBe('/welcome');
  });

  it('mod verilmişse giriş ekranı açılır (tanıtımdan gelen veli)', () => {
    expect(introRedirect({ screen: 'sign-in', introSeen: false, mode: 'in' })).toBeNull();
    expect(introRedirect({ screen: 'sign-in', introSeen: false, mode: 'up' })).toBeNull();
  });

  it('tanıtım görülmüşse giriş ekranı açılır', () => {
    expect(introRedirect({ screen: 'sign-in', introSeen: true, mode: null })).toBeNull();
  });

  it('tanıtım görülmüşken tanıtım ekranı girişe gider', () => {
    expect(introRedirect({ screen: 'welcome', introSeen: true, mode: null })).toBe('/sign-in');
  });

  it('tanıtım görülmemişken tanıtım açılır', () => {
    expect(introRedirect({ screen: 'welcome', introSeen: false, mode: null })).toBeNull();
  });

  it('"Uygulamayı tanıyın" bağlantısından açılan tanıtım, görülmüş olsa da açılır', () => {
    expect(introRedirect({ screen: 'welcome', introSeen: true, mode: null, replay: true })).toBeNull();
    expect(
      introRedirect({ screen: 'welcome', introSeen: true, mode: null, replay: true, hasPendingChild: true }),
    ).toBeNull();
  });

  it('tanıtım görülmüş ve bekletilen çocuk varsa tanıtım kayıt moduna yönlendirir', () => {
    expect(
      introRedirect({ screen: 'welcome', introSeen: true, mode: null, replay: false, hasPendingChild: true }),
    ).toBe('/sign-in?mode=up');
    expect(introRedirect({ screen: 'welcome', introSeen: false, mode: null, hasPendingChild: true })).toBeNull();
  });

  it('child-setup: welcome veya sign-in üzerinden gelindiyse her durumda açık kalır', () => {
    for (const introSeen of [false, true]) {
      for (const hasPendingChild of [false, true]) {
        expect(
          introRedirect({ screen: 'child-setup', introSeen, mode: null, hasPendingChild, from: 'welcome' }),
        ).toBeNull();
        expect(
          introRedirect({ screen: 'child-setup', introSeen, mode: null, hasPendingChild, from: 'sign-in' }),
        ).toBeNull();
      }
    }
  });

  it('child-setup: parametresiz (guard düşüşü) açıldığında doğru ekrana yönlendirir', () => {
    expect(
      introRedirect({ screen: 'child-setup', introSeen: false, mode: null, hasPendingChild: false, from: null }),
    ).toBe('/welcome');
    expect(
      introRedirect({ screen: 'child-setup', introSeen: true, mode: null, hasPendingChild: false, from: null }),
    ).toBe('/sign-in');
    expect(
      introRedirect({ screen: 'child-setup', introSeen: true, mode: null, hasPendingChild: true, from: null }),
    ).toBe('/sign-in?mode=up');
    expect(
      introRedirect({ screen: 'child-setup', introSeen: false, mode: null, hasPendingChild: true, from: null }),
    ).toBe('/sign-in?mode=up');
  });

  it('sign-in: bekletilen çocuk varsa tanıtım görülmemiş olsa bile açık kalır', () => {
    expect(introRedirect({ screen: 'sign-in', introSeen: false, mode: null, hasPendingChild: true })).toBeNull();
    expect(introRedirect({ screen: 'sign-in', introSeen: true, mode: null, hasPendingChild: true })).toBeNull();
    expect(introRedirect({ screen: 'sign-in', introSeen: false, mode: 'up', hasPendingChild: true })).toBeNull();
    expect(introRedirect({ screen: 'sign-in', introSeen: false, mode: 'in', hasPendingChild: true })).toBeNull();
  });

  it('döngü yok: iki ekran aynı anda birbirine yönlendirmez', () => {
    for (const introSeen of [true, false]) {
      const fromSignIn = introRedirect({ screen: 'sign-in', introSeen, mode: null });
      const fromWelcome = introRedirect({ screen: 'welcome', introSeen, mode: null });
      expect(fromSignIn !== null && fromWelcome !== null).toBe(false);
    }
  });

  it('döngü yok (3 ekran): tüm (introSeen, hasPendingChild) durumlarında en fazla 1 adımda sonlanır', () => {
    const screens: IntroScreen[] = ['welcome', 'sign-in', 'child-setup'];
    const resolveTarget = (target: '/welcome' | '/sign-in' | '/sign-in?mode=up'): { screen: IntroScreen; mode: StartMode | null } => {
      if (target === '/welcome') return { screen: 'welcome', mode: null };
      if (target === '/sign-in?mode=up') return { screen: 'sign-in', mode: 'up' };
      return { screen: 'sign-in', mode: null };
    };

    for (const introSeen of [false, true]) {
      for (const hasPendingChild of [false, true]) {
        let terminalCount = 0;
        for (const screen of screens) {
          const target = introRedirect({ screen, introSeen, mode: null, hasPendingChild, from: null });
          if (target === null) {
            terminalCount += 1;
          } else {
            const next = resolveTarget(target);
            expect(
              introRedirect({
                screen: next.screen,
                introSeen,
                mode: next.mode,
                hasPendingChild,
                from: null,
              }),
            ).toBeNull();
          }
        }
        expect(terminalCount).toBeGreaterThanOrEqual(1);
      }
    }
  });
});
