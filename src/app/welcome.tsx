import { Image } from 'expo-image';
import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { useRef, useState } from 'react';
import {
  Animated,
  type LayoutChangeEvent,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';

import { C, R, S, T, useLayout } from '@/components/theme';
import { Badge, Button } from '@/components/ui';
import { FEATURES } from '@/config/features';
import {
  firstPageFade,
  introChrome,
  introRedirect,
  introSizing,
  lastPageFade,
  pageFromOffset,
  parseReplay,
  progressRange,
  type Slide,
  visibleSlides,
} from '@/core/intro';
import { useResetToSignIn } from '@/hooks/useResetToSignIn';
import { useIntro } from '@/state/intro';
import { useSession } from '@/state/session';

/**
 * İlk açılış tanıtımı (bu cihazda bir kez; giriş kartındaki "Uygulamayı tanıyın" ile yeniden).
 * Bilsem Plus düzeni: üstte geri oku + adım çubuğu, büyük görsel, başlık, açıklama, altta geniş düğme.
 * Yatayda görsel solda, yazı sağda. Sonunda yeni veli çocuk tanımaya, hesabı olan veli girişe gider.
 */
export default function Welcome() {
  const { seen, markSeen } = useIntro();
  // Açılış anındaki değer: ileri adımlar push ile açılır ve bu ekran yığında kalır; markSeen() sonrası
  // yeniden çizilince girişe yönlenmesin, geri gelindiğinde kaldığı sayfada dursun.
  const [seenAtOpen] = useState(seen);
  const { pendingChild } = useSession();
  const { width, height } = useLayout();
  // Tanıtıma özel ölçü: dar telefon yatayda da yan yana, kısa ekranda görsel/başlık küçülür.
  const size = introSizing(width, height);
  const landscape = size.row;
  const slides = visibleSlides(FEATURES);
  const [page, setPage] = useState(0);
  // Sayfa genişliği = kaydırıcının ölçülen genişliği (pencere değil: kenar boşlukları ve döndürme).
  const [pageW, setPageW] = useState(width);
  const scroller = useRef<React.ComponentRef<typeof ScrollView>>(null);
  // Kaydırma konumu: adım çubuğu bunu akıcı izler (sayfa sayfa zıplamaz).
  const [scrollX] = useState(() => new Animated.Value(0));
  // Alt düğme alanının ölçülen genişliği (yatayda iki düğme yan yana sığsın diye).
  const [footerW, setFooterW] = useState(width);

  const params = useLocalSearchParams<{ tekrar?: string | string[] }>();
  const replay = parseReplay(params.tekrar);
  const resetToSignIn = useResetToSignIn();

  const target = introRedirect({
    screen: 'welcome',
    introSeen: seenAtOpen,
    mode: null,
    replay,
    hasPendingChild: pendingChild !== null,
  });
  if (target) return <Redirect href={target} />;

  const chrome = introChrome(page, slides.length);
  const range = progressRange(pageW, slides.length);
  const fillWidth = scrollX.interpolate({
    inputRange: range.input,
    outputRange: range.output.map((v) => `${v * 100}%`),
    extrapolate: 'clamp',
  });
  // onScroll her platformda gelir (web'de kaydırma-bitti olayı yok). Sayfa yalnızca buradan türetilir.
  const onScroll = Animated.event([{ nativeEvent: { contentOffset: { x: scrollX } } }], {
    useNativeDriver: false,
    listener: (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      const p = pageFromOffset(e.nativeEvent.contentOffset.x, pageW, slides.length);
      if (p !== page) setPage(p);
    },
  });
  const onLayout = (e: LayoutChangeEvent) => {
    const w = e.nativeEvent.layout.width;
    if (w > 0 && w !== pageW) {
      setPageW(w);
      scroller.current?.scrollTo({ x: page * w, animated: false }); // döndürünce aynı sayfada kal
    }
  };
  // Sayfa burada ayarlanmaz: kaydırma sürerken onScroll eski sayfayı geri yazıp çubuğu zıplatıyordu.
  const goTo = (p: number) => {
    const clamped = Math.min(Math.max(p, 0), slides.length - 1);
    scroller.current?.scrollTo({ x: clamped * pageW, animated: true });
  };
  // Önce yönlendir, sonra kaydet: tersi olursa bu ekranın kendi yönlendirmesi hedefi/parametreleri kaybettirir.
  const startSetup = () => {
    router.push({ pathname: '/child-setup', params: { from: 'welcome' } });
    markSeen();
  };
  const goToSignIn = () => {
    resetToSignIn('in');
    markSeen();
  };

  // "Zaten hesabım var" yalnızca ilk sayfada, "Hesabım var, giriş yap" yalnızca son sayfada; kaydırmayla
  // birlikte solar/belirir. Dikte alt alanın yüksekliği korunur (düğme zıplamasın); yatayda yan yana açılır.
  const fade = firstPageFade(pageW);
  const extraOpacity = scrollX.interpolate({ inputRange: fade.input, outputRange: fade.output, extrapolate: 'clamp' });
  const lastFade = lastPageFade(pageW, slides.length);
  const lastOpacity = scrollX.interpolate({
    inputRange: lastFade.input,
    outputRange: lastFade.output,
    extrapolate: 'clamp',
  });
  const btnW = Math.max(0, Math.min(MAX_BTN_W, (footerW - 2 * S.lg - FOOTER_GAP) / 2)); // ölçülen genişlik yan boşlukları da içerir
  const extraOuterW = scrollX.interpolate({
    inputRange: fade.input,
    outputRange: fade.output.map((v) => v * (btnW + FOOTER_GAP)),
    extrapolate: 'clamp',
  });
  const lastOuterW = scrollX.interpolate({
    inputRange: lastFade.input,
    outputRange: lastFade.output.map((v) => v * (btnW + FOOTER_GAP)),
    extrapolate: 'clamp',
  });
  const onFooterLayout = (e: LayoutChangeEvent) => {
    const w = e.nativeEvent.layout.width;
    if (w > 0 && w !== footerW) setFooterW(w);
  };
  const haveAccount = (
    <Animated.View
      style={[landscape ? [styles.extraLandscape, { width: extraOuterW }] : undefined, { opacity: extraOpacity }]}
      pointerEvents={chrome.haveAccount ? 'auto' : 'none'}
      accessibilityElementsHidden={!chrome.haveAccount}
      importantForAccessibility={chrome.haveAccount ? 'auto' : 'no-hide-descendants'}
    >
      <View style={[styles.extra, landscape ? { width: btnW, marginLeft: FOOTER_GAP } : undefined]}>
        <Button title="Zaten hesabım var" variant="secondary" onPress={goToSignIn} />
        <Text style={styles.trust}>🔒 Reklam yok · sohbet yok</Text>
      </View>
    </Animated.View>
  );
  const existingAccountLink = (
    <Animated.View
      style={[
        landscape ? [styles.extraLandscape, { width: lastOuterW }] : styles.existingLinkOverlay,
        { opacity: lastOpacity },
      ]}
      pointerEvents={chrome.existingAccountLink ? 'auto' : 'none'}
      accessibilityElementsHidden={!chrome.existingAccountLink}
      importantForAccessibility={chrome.existingAccountLink ? 'auto' : 'no-hide-descendants'}
    >
      <View style={landscape ? [styles.existingLinkLandscape, { width: btnW, marginLeft: FOOTER_GAP }] : undefined}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Hesabım var, giriş yap"
          onPress={goToSignIn}
          style={({ pressed }) => [styles.existingLinkBtn, pressed && styles.existingLinkPressed]}
        >
          <Text style={styles.existingLinkText}>Hesabım var, giriş yap</Text>
        </Pressable>
      </View>
    </Animated.View>
  );

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.topBar}>
        {chrome.back ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Önceki sayfa"
            hitSlop={12}
            onPress={() => goTo(page - 1)}
            style={styles.back}
          >
            <Svg width={28} height={28} viewBox="0 0 24 24">
              <Path d="M15 5l-7 7 7 7" stroke={C.text} strokeWidth={2.4} fill="none" strokeLinecap="round" strokeLinejoin="round" />
            </Svg>
          </Pressable>
        ) : (
          <View style={styles.back} />
        )}
        <View
          style={styles.track}
          accessible
          accessibilityRole="progressbar"
          accessibilityLabel={`Adım ${page + 1} / ${slides.length}`}
        >
          <Animated.View style={[styles.fill, { width: fillWidth }]} />
        </View>
        <View style={styles.back} />
      </View>

      <Animated.ScrollView
        ref={scroller}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onScroll={onScroll}
        scrollEventThrottle={16}
        onLayout={onLayout}
        style={styles.pager}
      >
        {slides.map((s) => (
          <SlidePage key={s.id} slide={s} width={pageW} size={size} />
        ))}
      </Animated.ScrollView>

      <View style={[styles.footer, landscape && styles.footerLandscape]} onLayout={onFooterLayout}>
        <View style={landscape ? { width: btnW } : undefined}>
          <Button
            title={ACTION_LABEL[chrome.action]}
            animateTitle
            onPress={chrome.action === 'start' ? startSetup : () => goTo(page + 1)}
          />
        </View>
        {landscape ? (
          <>
            {haveAccount}
            {existingAccountLink}
          </>
        ) : (
          <View style={styles.secondarySlot}>
            {haveAccount}
            {existingAccountLink}
          </View>
        )}
      </View>
    </SafeAreaView>
  );
}

type IntroSizing = ReturnType<typeof introSizing>;

const MAX_BTN_W = 360;
const FOOTER_GAP = S.md;

const ACTION_LABEL = { discover: 'Keşfetmeye başla', next: 'Devam', start: 'Başlayalım' } as const;

function SlidePage({ slide, width, size }: { slide: Slide; width: number; size: IntroSizing }) {
  const landscape = size.row;
  const at = slide.title.indexOf(slide.highlight);
  const before = slide.title.slice(0, at);
  const after = slide.title.slice(at + slide.highlight.length);
  return (
    <View style={[styles.slide, landscape && styles.slideLandscape, { width }]}>
      <View style={[styles.visual, landscape && styles.visualLandscape]}>
        {!slide.emoji ? (
          <Image
            source={require('@/assets/images/maskot.png')}
            contentFit="contain"
            accessible
            accessibilityLabel="Bilsem maskotu"
            style={{ width: size.visual, height: size.visual }}
          />
        ) : (
          <Text
            style={{ fontSize: size.emoji, lineHeight: Math.round(size.emoji * 1.2) }}
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
          >
            {slide.emoji}
          </Text>
        )}
      </View>
      <View style={[styles.copy, landscape && styles.copyLandscape]}>
        {slide.soon ? <Badge label="Yakında" tone="accent" /> : undefined}
        <Text
          style={[
            styles.title,
            { fontSize: size.title, lineHeight: Math.round(size.title * 1.25) },
            landscape && styles.textLandscape,
          ]}
        >
          {before}
          <Text style={styles.highlight}>{slide.highlight}</Text>
          {after}
        </Text>
        <Text style={[styles.body, landscape && styles.textLandscape]}>{slide.body}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.bg },
  topBar: { flexDirection: 'row', alignItems: 'center', gap: S.sm, paddingHorizontal: S.md, paddingTop: S.xs, height: 48 },
  back: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  track: { flex: 1, height: 8, borderRadius: R.pill, backgroundColor: C.primarySoft, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: R.pill, backgroundColor: C.primary },
  pager: { flex: 1 },
  slide: { flex: 1, paddingHorizontal: S.xl },
  slideLandscape: { flexDirection: 'row', alignItems: 'center', gap: S.lg },
  // Yazı her zaman tam boyunda yer alır (kısa ekranda düğmelerin altında kalmasın); görsel kalan alanın ortasında.
  visual: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  visualLandscape: { flex: 1 },
  copy: { alignItems: 'center', gap: S.sm, paddingBottom: S.lg },
  copyLandscape: { flex: 1.3, alignItems: 'flex-start', justifyContent: 'center' },
  title: { ...T.display, textAlign: 'center' },
  highlight: { color: C.primary },
  body: { ...T.body, color: C.muted, textAlign: 'center', maxWidth: 420 },
  textLandscape: { textAlign: 'left' },
  footer: { paddingHorizontal: S.lg, paddingBottom: S.sm, gap: S.xs, alignSelf: 'center', width: '100%', maxWidth: 480 },
  footerLandscape: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'center', gap: 0, maxWidth: 760 },
  extra: { alignItems: 'stretch', gap: S.xs },
  extraLandscape: { overflow: 'hidden' },
  secondarySlot: { position: 'relative' },
  existingLinkOverlay: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'flex-start',
    paddingTop: S.xs,
  },
  existingLinkLandscape: {
    minHeight: 58,
    alignItems: 'center',
    justifyContent: 'center',
  },
  existingLinkBtn: {
    minHeight: 44,
    paddingHorizontal: S.md,
    paddingVertical: S.xs,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: R.md,
  },
  existingLinkPressed: {
    backgroundColor: C.primarySoft,
  },
  existingLinkText: {
    ...T.label,
    color: C.primary,
    textAlign: 'center',
  },
  trust: { ...T.caption, textAlign: 'center' },
});
