import { Image } from 'expo-image';
import { Redirect, router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Animated,
  Easing,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';

import { GradePicker } from '@/components/GradePicker';
import { TextField } from '@/components/TextField';
import { C, R, S, T, useLayout } from '@/components/theme';
import { Button, Card, ScreenTitle } from '@/components/ui';
import { CHILD_NAME_MAX_LENGTH, validateChildInput, type ChildGrade } from '@/core/childForm';
import { introRedirect, parseChildSetupEdit, parseChildSetupFrom } from '@/core/intro';
import { useAddChild } from '@/hooks/useAddChild';
import { usePreviousRoute } from '@/hooks/usePreviousRoute';
import { useResetToSignIn } from '@/hooks/useResetToSignIn';
import { useIntro } from '@/state/intro';
import { useSession } from '@/state/session';

const USE_NATIVE_DRIVER = Platform.OS !== 'web';

/**
 * Tam ekran "Çocuğunuzu tanıyalım" ekranı.
 * - Giriş öncesi (`!signedIn`): takma ad ve sınıfı bekletilen çocuk olarak saklayıp kayıt ekranına geçer.
 * - Giriş sonrası çocuksuz veli (`signedIn && !hasChild`): profili doğrudan sunucuya kaydedip ana sayfayı açar.
 */
export default function ChildSetup() {
  const { session, pendingChild, setPendingChild, signOut, bootstrap } = useSession();
  const { seen: introSeen } = useIntro();
  const { width, height } = useLayout();
  const params = useLocalSearchParams<{ from?: string | string[]; edit?: string | string[] }>();
  const from = parseChildSetupFrom(params.from);
  // Kayıt ekranındaki "Düzenle" ile açıldı: akış adımı değil, düzenleme (✕ Vazgeç / Kaydet, kapanınca kayda döner).
  const editing = parseChildSetupEdit(params.edit);
  const { busy: adding, error, setError, submit: submitAddChild } = useAddChild();

  const [name, setName] = useState(() => pendingChild?.name ?? '');
  const [grade, setGrade] = useState<ChildGrade | null>(() => pendingChild?.grade ?? null);
  const [signingOut, setSigningOut] = useState(false);
  const [enterOpacity] = useState(() => new Animated.Value(0));
  const [enterY] = useState(() => new Animated.Value(14));
  const savingRef = useRef(false);
  const signingOutRef = useRef(false);
  const mountedRef = useRef(true);
  const previousRoute = usePreviousRoute();
  const resetToSignIn = useResetToSignIn();
  // Çift dokunma: kilit ileri geçişte açılmaz, bu ekrana geri dönülünce açılır (geçiş sürerken ikinci dokunuş
  // ikinci bir kayıt ekranı açıyordu).
  useFocusEffect(
    useCallback(() => {
      savingRef.current = false;
    }, []),
  );

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    let alive = true;
    let anim: Animated.CompositeAnimation | null = null;

    const showImmediately = () => {
      anim?.stop();
      anim = null;
      enterOpacity.setValue(1);
      enterY.setValue(0);
    };

    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', (enabled) => {
      if (enabled) showImmediately();
    });

    AccessibilityInfo.isReduceMotionEnabled()
      .then((reduced) => {
        if (!alive) return;
        if (reduced) {
          showImmediately();
          return;
        }
        anim = Animated.parallel([
          Animated.timing(enterOpacity, {
            toValue: 1,
            duration: 280,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: USE_NATIVE_DRIVER,
          }),
          Animated.spring(enterY, {
            toValue: 0,
            speed: 14,
            bounciness: 5,
            useNativeDriver: USE_NATIVE_DRIVER,
          }),
        ]);
        anim.start();
      })
      .catch(() => {
        if (!alive) return;
        showImmediately();
      });

    return () => {
      alive = false;
      anim?.stop();
      sub.remove();
    };
  }, [enterOpacity, enterY]);

  const signedIn = !!session;
  const introTarget = !signedIn
    ? introRedirect({
        screen: 'child-setup',
        introSeen,
        mode: null,
        hasPendingChild: pendingChild !== null,
        from,
      })
    : null;
  if (introTarget) return <Redirect href={introTarget} />;
  if (signedIn && bootstrap.status === 'done' && bootstrap.result.action === 'choose_child') {
    return <Redirect href="/children" />;
  }

  const landscape = width > height;
  const narrow = width < 420;
  const short = height < 680;
  const compactLandscape = landscape && height < 420;
  const mascotSize = landscape ? (height >= 600 ? 136 : height >= 360 ? 88 : 72) : short ? 88 : 112;

  const validation = validateChildInput(name, grade);
  // Bekletilen çocuğu cihaza yazmak anlık: "meşgul" görünümü düğmeleri bir an soluklaştırıyordu (yalnız çift dokunma koruması).
  const isBusy = adding || signingOut;
  const canContinue = validation.ok && !isBusy;
  const showBack = !signedIn && from !== null;

  const handleNameChange = (text: string) => {
    setName(text);
    if (error) setError(null);
  };

  const handleGradeChange = (g: ChildGrade) => {
    setGrade(g);
    if (error) setError(null);
  };

  const handleContinue = async () => {
    if (isBusy) return;
    const checked = validateChildInput(name, grade);
    if (!checked.ok) return;

    if (signedIn) {
      await submitAddChild(checked.value.name, checked.value.grade);
      return;
    }

    if (savingRef.current) return;
    savingRef.current = true;
    await setPendingChild(checked.value).catch(() => {});
    if (editing) return closeEdit();
    resetToSignIn('up');
  };

  const handleNameSubmit = () => {
    if (canContinue) {
      void handleContinue();
    } else {
      Keyboard.dismiss();
    }
  };

  const closeEdit = () => {
    if (router.canGoBack()) router.back();
    else router.replace({ pathname: '/sign-in', params: { mode: 'up' } });
  };

  const handleBack = () => {
    if (isBusy) return;
    if (editing) return closeEdit();
    // İleri adımlar push ile açılır: geri, yalnızca altta beklenen adım varsa ona (tanıtımın kaldığı sayfa / giriş) döner.
    const prev = previousRoute();
    if ((from === 'welcome' && prev === 'welcome') || (from === 'sign-in' && prev === 'sign-in')) {
      router.back();
      return;
    }
    if (from === 'sign-in') {
      router.replace({ pathname: '/sign-in', params: { mode: pendingChild ? 'up' : 'in' } });
      return;
    }
    router.replace({ pathname: '/welcome', params: { tekrar: '1' } });
  };

  const handleSignOut = async () => {
    if (isBusy || signingOutRef.current) return;
    signingOutRef.current = true;
    setSigningOut(true);
    try {
      await signOut();
    } finally {
      signingOutRef.current = false;
      if (mountedRef.current) setSigningOut(false);
    }
  };

  const parentEmail = session?.user.email ?? null;
  const accountFooter = signedIn ? (
    <View style={[styles.accountRow, landscape && styles.accountRowLandscape]}>
      {parentEmail ? (
        <Text
          style={[styles.accountText, landscape && styles.accountTextLandscape]}
          numberOfLines={1}
          ellipsizeMode="middle"
        >
          Veli hesabı: {parentEmail}
        </Text>
      ) : null}
      <Button
        title={signingOut ? 'Çıkış yapılıyor...' : 'Çıkış yap'}
        variant="ghost"
        disabled={isBusy}
        onPress={() => {
          void handleSignOut();
        }}
      />
    </View>
  ) : null;

  return (
    <SafeAreaView style={styles.safe}>
      {showBack ? (
        <View style={styles.topBar}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={editing ? 'Vazgeç' : from === 'sign-in' ? 'Giriş ekranına dön' : 'Tanıtıma dön'}
            hitSlop={12}
            disabled={isBusy}
            onPress={handleBack}
            style={({ pressed }) => [styles.back, pressed && !isBusy && styles.backPressed]}
          >
            <Svg width={28} height={28} viewBox="0 0 24 24">
              <Path
                d={editing ? 'M6 6l12 12M18 6L6 18' : 'M15 5l-7 7 7 7'}
                stroke={C.text}
                strokeWidth={2.4}
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </Svg>
          </Pressable>
        </View>
      ) : null}

      <KeyboardAvoidingView
        style={styles.kav}
        behavior={Platform.OS === 'ios' ? 'padding' : Platform.OS === 'android' ? 'height' : undefined}
      >
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={[
            styles.page,
            narrow && styles.pageNarrow,
            compactLandscape && styles.pageCompactLandscape,
          ]}
          keyboardShouldPersistTaps="handled"
          bounces={false}
          alwaysBounceVertical={false}
          overScrollMode="never"
          showsVerticalScrollIndicator={false}
        >
          <Animated.View
            style={[
              styles.content,
              landscape && styles.contentLandscape,
              compactLandscape && styles.contentCompactLandscape,
              { opacity: enterOpacity, transform: [{ translateY: enterY }] },
            ]}
          >
            <View style={[styles.hero, landscape ? styles.heroLandscape : styles.heroPortrait]}>
              <Image
                source={require('@/assets/images/maskot.png')}
                contentFit="contain"
                accessible
                accessibilityLabel="Bilsem maskotu"
                style={{ width: mascotSize, height: mascotSize }}
              />
              <ScreenTitle
                title={editing ? 'Çocuk bilgilerini düzenle' : 'Çocuğunuzu tanıyalım'}
                subtitle={editing ? 'Değişiklikleri kaydedip hesap oluşturmaya dönün.' : 'Soruları sınıfına göre hazırlayalım.'}
                align={landscape ? 'left' : 'center'}
              />
              {landscape ? accountFooter : null}
            </View>

            <Card
              style={[
                styles.card,
                narrow && styles.cardNarrow,
                compactLandscape && styles.cardNarrow,
                landscape ? styles.cardLandscape : styles.cardPortrait,
              ]}
            >
              <TextField
                label="Adı veya takma adı"
                value={name}
                onChangeText={handleNameChange}
                editable={!isBusy}
                maxLength={CHILD_NAME_MAX_LENGTH}
                placeholder="Örn. Ela"
                autoCorrect={false}
                returnKeyType="done"
                onSubmitEditing={handleNameSubmit}
              />

              <GradePicker
                label="Kaçıncı sınıfta?"
                value={grade}
                onChange={handleGradeChange}
                size="large"
                disabled={isBusy}
              />

              <Text style={styles.privacy}>
                Takma ad kullanabilirsiniz; hesabınızda yalnızca takma ad ve sınıf saklanır, başka kişisel bilgi
                istenmez.
              </Text>

              {error ? (
                <View style={styles.errorBox} accessibilityRole="alert" accessibilityLiveRegion="polite">
                  <Text style={styles.error}>{error}</Text>
                </View>
              ) : null}

              <Button
                title={adding ? 'Kaydediliyor...' : editing ? 'Kaydet' : 'Devam et'}
                disabled={!canContinue}
                onPress={() => {
                  void handleContinue();
                }}
              />
            </Card>

            {!landscape ? accountFooter : null}
          </Animated.View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: C.bg,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: S.md,
    paddingTop: S.xs,
    height: 48,
  },
  back: {
    width: 36,
    height: 36,
    borderRadius: R.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backPressed: {
    backgroundColor: C.primarySoft,
  },
  kav: {
    flex: 1,
  },
  scroll: {
    flex: 1,
  },
  page: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: S.md,
    paddingBottom: S.lg,
  },
  pageNarrow: {
    padding: S.md,
  },
  pageCompactLandscape: {
    paddingHorizontal: S.md,
    paddingVertical: S.sm,
  },
  content: {
    width: '100%',
    maxWidth: 480,
    alignItems: 'center',
    gap: S.md,
  },
  contentLandscape: {
    maxWidth: 920,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: S.lg,
  },
  contentCompactLandscape: {
    gap: S.md,
  },
  hero: {
    gap: S.sm,
  },
  heroPortrait: {
    width: '100%',
    alignItems: 'center',
  },
  heroLandscape: {
    flex: 0.85,
    flexBasis: 0,
    minWidth: 0,
    alignItems: 'flex-start',
  },
  card: {
    maxWidth: 480,
  },
  cardPortrait: {
    width: '100%',
  },
  cardLandscape: {
    flex: 1.15,
    flexBasis: 0,
    minWidth: 0,
  },
  cardNarrow: {
    padding: S.md,
  },
  privacy: {
    ...T.caption,
    textAlign: 'center',
  },
  errorBox: {
    backgroundColor: C.dangerBg,
    borderWidth: 1.5,
    borderColor: C.danger,
    borderRadius: R.md,
    paddingHorizontal: S.md,
    paddingVertical: S.sm,
  },
  error: {
    ...T.caption,
    color: C.danger,
    fontWeight: '600',
    textAlign: 'center',
  },
  accountRow: {
    alignItems: 'center',
    gap: S.xs,
    maxWidth: '100%',
  },
  accountRowLandscape: {
    alignItems: 'flex-start',
    marginTop: S.xs,
  },
  accountText: {
    ...T.caption,
    maxWidth: '100%',
    textAlign: 'center',
  },
  accountTextLandscape: {
    textAlign: 'left',
  },
});
