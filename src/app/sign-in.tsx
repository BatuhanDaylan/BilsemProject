import { Image } from 'expo-image';
import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Animated,
  BackHandler,
  Easing,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type GestureResponderEvent,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BackArrowIcon, EditPencilIcon } from '@/components/AuthIcons';
import { notify } from '@/components/dialogs';
import { KvkkModal } from '@/components/KvkkModal';
import { PasswordField } from '@/components/PasswordField';
import { AuthOptionButton, QuickLoginButton } from '@/components/QuickLoginButton';
import { TextField } from '@/components/TextField';
import { C, R, S, T, useLayout } from '@/components/theme';
import { Button, Card } from '@/components/ui';
import { FEATURES, isQuickLoginEnabled, quickLoginMethods, type QuickMethod } from '@/config/features';
import { CODE_LENGTH } from '@/core/authCode';
import {
  EDGE_SWIPE_MAX_START_X,
  effectiveAuthStep,
  emailMethodButtonLabel,
  isEdgeSwipeStart,
  quickMethodButtonLabel,
  quickMethodUnavailableNotice,
  resolveEmailBackAction,
  resolveInitialAuthStep,
  shouldCommitEdgeSwipe,
  type AuthStep,
} from '@/core/authStep';
import { suggestEmail } from '@/core/emailSuggest';
import { introRedirect, parseStartMode } from '@/core/intro';
import { resolveInitialAuthMode, resolveSignUpSwitchTarget } from '@/core/signUpOutcome';
import { useAuthForm, type AuthMode } from '@/hooks/useAuthForm';
import { useIntro } from '@/state/intro';
import { useSession } from '@/state/session';

const USE_NATIVE_DRIVER = Platform.OS !== 'web';

const EMAIL_TITLE: Record<AuthMode, string> = {
  in: 'E-posta ile giriş',
  up: 'E-posta ile kayıt',
  forgot: 'Şifremi unuttum',
  reset: 'Yeni şifre',
  confirm: 'E-posta onayı',
};

const ACTION: Record<AuthMode, string> = {
  in: 'Giriş yap',
  up: 'Hesap oluştur',
  forgot: 'Kod gönder',
  reset: 'Şifreyi değiştir',
  confirm: 'Onayla',
};

/** Veli girişi/kaydı/şifre sıfırlama. İki adımlı akış (yöntem seçimi → e-posta formu). */
export default function SignIn() {
  const { width, height } = useLayout();
  const { seen: introSeen } = useIntro();
  const { pendingChild, signInAsGuest } = useSession();
  const params = useLocalSearchParams<{ mode?: string | string[] }>();
  const startMode = parseStartMode(params.mode);
  const hasPendingChild = pendingChild !== null;
  const initialMode = resolveInitialAuthMode(startMode, hasPendingChild);

  const quickMethods = quickLoginMethods(FEATURES);
  const hasQuickMethods = quickMethods.length > 0;

  const form = useAuthForm(initialMode);
  const [step, setStep] = useState<AuthStep>(() =>
    resolveInitialAuthStep(initialMode, hasQuickMethods, form.hasConfigError),
  );
  const [emailFocused, setEmailFocused] = useState(false);
  const [kvkkOpen, setKvkkOpen] = useState(false);

  const guestBusyRef = useRef(false);
  const reduceMotionRef = useRef(false);
  const slideDirRef = useRef<1 | -1>(1);
  const prevViewKeyRef = useRef<string | null>(null);
  const pendingMountedRef = useRef(false);

  const activeStep = effectiveAuthStep(step, form.mode, hasQuickMethods);
  const showPendingStrip = form.mode === 'up' && pendingChild !== null;
  const emailBackAction = resolveEmailBackAction(form.mode, hasQuickMethods);
  const emailBackType = emailBackAction.type;
  const emailBackMode = emailBackAction.type === 'to_mode' ? emailBackAction.mode : null;
  const viewKey = `${activeStep}:${form.mode}`;
  // Öneri yazarken değil, kutudan çıkınca gösterilir ("gmail.co" yazılırken çıkmasın).
  const emailSuggestion = form.showEmail && !emailFocused ? suggestEmail(form.email) : null;

  const [enterOpacity] = useState(() => new Animated.Value(0));
  const [enterTranslateY] = useState(() => new Animated.Value(12));
  const [stagger0] = useState(() => new Animated.Value(0));
  const [stagger1] = useState(() => new Animated.Value(0));
  const [stagger2] = useState(() => new Animated.Value(0));
  const [stagger3] = useState(() => new Animated.Value(0));
  const [stepOpacity] = useState(() => new Animated.Value(1));
  const [stepTranslateX] = useState(() => new Animated.Value(0));
  const [pendingAnim] = useState(() => new Animated.Value(showPendingStrip ? 1 : 0));
  const [errorShake] = useState(() => new Animated.Value(0));
  const [suggestAnim] = useState(() => new Animated.Value(0));

  const introTarget = introRedirect({
    screen: 'sign-in',
    introSeen,
    mode: startMode,
    hasPendingChild,
  });

  const backStateRef = useRef({ busy: form.busy, goTo: form.goTo, resetMessage: form.resetMessage });
  const swipeTouchRef = useRef<{ startX: number; startY: number; startTime: number; active: boolean } | null>(null);
  useEffect(() => {
    backStateRef.current = { busy: form.busy, goTo: form.goTo, resetMessage: form.resetMessage };
  });

  useEffect(() => {
    let alive = true;
    let enterAnim: Animated.CompositeAnimation | null = null;
    const staggerValues = [stagger0, stagger1, stagger2, stagger3];

    const snapEntrance = () => {
      enterOpacity.setValue(1);
      enterTranslateY.setValue(0);
      for (const v of staggerValues) {
        v.setValue(1);
      }
    };

    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', (enabled) => {
      reduceMotionRef.current = enabled;
      if (enabled) {
        enterAnim?.stop();
        snapEntrance();
      }
    });

    AccessibilityInfo.isReduceMotionEnabled()
      .then((reduced) => {
        if (!alive) return;
        reduceMotionRef.current = reduced;
        if (reduced) {
          snapEntrance();
          return;
        }
        enterAnim = Animated.parallel([
          Animated.timing(enterOpacity, {
            toValue: 1,
            duration: 280,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: USE_NATIVE_DRIVER,
          }),
          Animated.spring(enterTranslateY, {
            toValue: 0,
            speed: 14,
            bounciness: 5,
            useNativeDriver: USE_NATIVE_DRIVER,
          }),
          Animated.stagger(
            50,
            staggerValues.map((v) =>
              Animated.timing(v, {
                toValue: 1,
                duration: 240,
                easing: Easing.out(Easing.cubic),
                useNativeDriver: USE_NATIVE_DRIVER,
              }),
            ),
          ),
        ]);
        enterAnim.start();
      })
      .catch(() => {
        if (!alive) return;
        snapEntrance();
      });

    return () => {
      alive = false;
      enterAnim?.stop();
      sub.remove();
    };
  }, [enterOpacity, enterTranslateY, stagger0, stagger1, stagger2, stagger3]);

  useEffect(() => {
    if (prevViewKeyRef.current === null) {
      prevViewKeyRef.current = viewKey;
      return;
    }
    if (prevViewKeyRef.current === viewKey) return;
    prevViewKeyRef.current = viewKey;

    if (reduceMotionRef.current) {
      stepOpacity.setValue(1);
      stepTranslateX.setValue(0);
      return;
    }

    stepOpacity.setValue(0);
    stepTranslateX.setValue(slideDirRef.current * 20);
    const anim = Animated.parallel([
      Animated.timing(stepOpacity, {
        toValue: 1,
        duration: 210,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
      Animated.timing(stepTranslateX, {
        toValue: 0,
        duration: 230,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
    ]);
    anim.start();
    return () => anim.stop();
  }, [viewKey, stepOpacity, stepTranslateX]);

  useEffect(() => {
    if (!pendingMountedRef.current) {
      pendingMountedRef.current = true;
      return;
    }
    if (reduceMotionRef.current) {
      pendingAnim.setValue(showPendingStrip ? 1 : 0);
      return;
    }
    const anim = Animated.timing(pendingAnim, {
      toValue: showPendingStrip ? 1 : 0,
      duration: 220,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    });
    anim.start();
    return () => anim.stop();
  }, [showPendingStrip, pendingAnim]);

  useEffect(() => {
    if (!form.message || form.isSuccess) {
      errorShake.setValue(0);
      return;
    }
    if (reduceMotionRef.current) return;
    errorShake.setValue(0);
    const anim = Animated.sequence([
      Animated.timing(errorShake, { toValue: -6, duration: 55, useNativeDriver: USE_NATIVE_DRIVER }),
      Animated.timing(errorShake, { toValue: 6, duration: 55, useNativeDriver: USE_NATIVE_DRIVER }),
      Animated.timing(errorShake, { toValue: -4, duration: 50, useNativeDriver: USE_NATIVE_DRIVER }),
      Animated.timing(errorShake, { toValue: 0, duration: 45, useNativeDriver: USE_NATIVE_DRIVER }),
    ]);
    anim.start();
    return () => anim.stop();
  }, [form.message, form.isSuccess, errorShake]);

  useEffect(() => {
    if (!emailSuggestion) {
      suggestAnim.setValue(0);
      return;
    }
    if (reduceMotionRef.current) {
      suggestAnim.setValue(1);
      return;
    }
    suggestAnim.setValue(0);
    const anim = Animated.timing(suggestAnim, {
      toValue: 1,
      duration: 180,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: USE_NATIVE_DRIVER,
    });
    anim.start();
    return () => anim.stop();
  }, [emailSuggestion, suggestAnim]);

  useEffect(() => {
    if (Platform.OS !== 'android' || introTarget !== null) return;
    if (activeStep !== 'email' || emailBackType === 'none') return;

    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (backStateRef.current.busy) return true;
      slideDirRef.current = -1;
      if (emailBackType === 'to_methods') {
        backStateRef.current.resetMessage();
        setStep('methods');
      } else if (emailBackMode) {
        backStateRef.current.goTo(emailBackMode);
      }
      return true;
    });
    return () => sub.remove();
  }, [introTarget, activeStep, emailBackType, emailBackMode]);

  if (introTarget) return <Redirect href={introTarget} />;

  const landscape = width > height;
  const narrow = width < 420;
  const short = height < 680;
  const compactLandscape = landscape && height < 420;
  const mascotSize = landscape ? (height >= 600 ? 124 : height >= 420 ? 88 : 68) : short ? 64 : 76;
  const methodMode: 'in' | 'up' = form.mode === 'up' ? 'up' : 'in';

  // Düzenle: her zaman ayrı düzenleme ekranı (✕ / Kaydet) açılır ve kapanınca buraya döner.
  const editPendingChild = () => {
    if (form.busy) return;
    router.push({ pathname: '/child-edit', params: { from: 'sign-in', edit: '1' } });
  };

  const openChildSetup = () => {
    router.push({ pathname: '/child-setup', params: { from: 'sign-in' } });
  };

  const goToMode = (next: AuthMode, direction: 1 | -1) => {
    slideDirRef.current = direction;
    form.goTo(next);
  };

  const openEmailStep = () => {
    if (form.busy) return;
    slideDirRef.current = 1;
    setStep('email');
  };

  const handleEmailBack = () => {
    if (form.busy || emailBackType === 'none') return;
    slideDirRef.current = -1;
    if (emailBackType === 'to_methods') {
      form.resetMessage();
      setStep('methods');
    } else if (emailBackMode) {
      form.goTo(emailBackMode);
    }
  };

  const onPressSignUpFromSignIn = () => {
    if (form.busy) return;
    if (resolveSignUpSwitchTarget(hasPendingChild) === 'up') {
      goToMode('up', 1);
    } else {
      openChildSetup();
    }
  };

  const onPressQuickMethod = (method: QuickMethod) => {
    if (form.busy) return;
    const notice = quickMethodUnavailableNotice(method, isQuickLoginEnabled(FEATURES, method));
    notify(notice.title, notice.message);
  };

  const continueAsGuest = async () => {
    if (form.busy || guestBusyRef.current) return;
    guestBusyRef.current = true;
    try {
      const result = await signInAsGuest();
      if (!result.ok) {
        if (result.reason === 'unavailable') {
          notify('Misafir girişi yakında', result.message);
        } else if (activeStep === 'methods') {
          notify('Misafir girişi', result.message);
        } else {
          form.say(result.message);
        }
      }
    } catch {
      notify('Misafir girişi', 'Misafir girişi şu anda kullanılamıyor. Lütfen tekrar deneyin.');
    } finally {
      guestBusyRef.current = false;
    }
  };

  const handleSubmit = () => {
    if (form.busy) return;
    slideDirRef.current = 1;
    void form.submit();
  };

  const heroTitle = form.mode === 'up' ? 'Hesabınızı oluşturun' : 'Bilsem Hazırlık';
  const heroSubtitle =
    form.mode === 'up'
      ? pendingChild
        ? `${pendingChild.name} için ilerlemeyi kaydedin.`
        : 'Ücretsiz veli hesabıyla hemen başlayın.'
      : 'Veli hesabınızla devam edin.';

  const emailSubtitle: string | null =
    form.mode === 'forgot'
      ? 'E-posta adresinizi yazın; size 6 haneli bir kod gönderelim.'
      : form.mode === 'reset'
        ? `${form.cleanEmail} adresine gelen kodu ve yeni şifrenizi girin.`
        : form.mode === 'confirm'
          ? `${form.cleanEmail} adresine gelen kodu girin.`
          : null;

  const pendingMaxHeight = pendingAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 88],
  });
  const pendingMarginBottom = pendingAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, S.md],
  });
  const suggestTranslateY = suggestAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [-4, 0],
  });

  const staggerStyle0 = makeStaggerStyle(stagger0);
  const staggerStyle1 = makeStaggerStyle(stagger1);
  const staggerStyle2 = makeStaggerStyle(stagger2);
  const staggerStyle3 = makeStaggerStyle(stagger3);

  const renderHero = (align: 'left' | 'center') => (
    <Animated.View style={[styles.hero, align === 'left' && styles.heroLeft, staggerStyle0]}>
      <Image
        source={require('@/assets/images/maskot.png')}
        contentFit="contain"
        accessible
        accessibilityLabel="Bilsem maskotu"
        style={{ width: mascotSize, height: mascotSize }}
      />
      <Text style={[styles.heroTitle, align === 'left' && styles.textLeft]}>{heroTitle}</Text>
      <Text style={[styles.heroSubtitle, align === 'left' && styles.textLeft]} numberOfLines={2}>
        {heroSubtitle}
      </Text>
    </Animated.View>
  );

  const renderModeSwitch = (isSignUp: boolean) => (
    <Animated.View style={staggerStyle3}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ disabled: form.busy }}
        disabled={form.busy}
        onPress={isSignUp ? () => goToMode('in', -1) : onPressSignUpFromSignIn}
        style={({ pressed }) => [
          styles.switchRow,
          pressed && !form.busy && styles.switchRowPressed,
          form.busy && styles.disabledOpacity,
        ]}
      >
        <Text style={styles.switchPrompt}>
          {isSignUp ? 'Zaten hesabınız var mı? ' : 'Hesabınız yok mu? '}
          <Text style={styles.switchAction}>{isSignUp ? 'Giriş yapın' : 'Kayıt olun'}</Text>
        </Text>
      </Pressable>
    </Animated.View>
  );

  const renderFooterMeta = (align: 'left' | 'center') => (
    <Animated.View style={[styles.footerMeta, align === 'left' && styles.footerMetaLeft, staggerStyle3]}>
      <Text style={[styles.trust, align === 'left' && styles.textLeft]}>🔒 Reklam yok · sohbet yok</Text>
      <View style={[styles.footerLinks, align === 'left' && styles.footerLinksLeft]}>
        <Pressable
          accessibilityRole="link"
          hitSlop={8}
          onPress={() => router.push({ pathname: '/welcome', params: { tekrar: '1' } })}
          style={({ pressed }) => [styles.footerLink, pressed && styles.footerLinkPressed]}
        >
          <Text style={styles.footerLinkText}>Uygulamayı tanıyın</Text>
        </Pressable>
        <Text style={styles.footerDot} accessible={false}>
          ·
        </Text>
        <Pressable
          accessibilityRole="button"
          hitSlop={8}
          onPress={() => setKvkkOpen(true)}
          style={({ pressed }) => [styles.footerLink, pressed && styles.footerLinkPressed]}
        >
          <Text style={styles.footerLinkText}>KVKK ve Gizlilik</Text>
        </Pressable>
      </View>
    </Animated.View>
  );

  // iOS sol kenardan sağa geri kaydırma (Android'de sistem kaydırması ve alt ok BackHandler ile çalışır).
  const iosSwipeEnabled = Platform.OS === 'ios' && activeStep === 'email' && emailBackType !== 'none' && !kvkkOpen;
  const resetSwipeOffset = () => {
    if (reduceMotionRef.current) {
      stepTranslateX.setValue(0);
    } else {
      Animated.spring(stepTranslateX, {
        toValue: 0,
        tension: 120,
        friction: 14,
        useNativeDriver: USE_NATIVE_DRIVER,
      }).start();
    }
  };
  const onEdgeTouchStart = (e: GestureResponderEvent) => {
    if (!iosSwipeEnabled || form.busy) {
      swipeTouchRef.current = null;
      return;
    }
    const { pageX, pageY } = e.nativeEvent;
    swipeTouchRef.current =
      pageX <= EDGE_SWIPE_MAX_START_X
        ? { startX: pageX, startY: pageY, startTime: Date.now(), active: false }
        : null;
  };
  const onEdgeTouchMove = (e: GestureResponderEvent) => {
    const t = swipeTouchRef.current;
    if (!t || !iosSwipeEnabled || form.busy) return;
    const dx = e.nativeEvent.pageX - t.startX;
    const dy = e.nativeEvent.pageY - t.startY;
    if (!t.active) {
      if (!isEdgeSwipeStart(t.startX, dx, dy)) return;
      t.active = true;
    }
    if (!reduceMotionRef.current) {
      stepTranslateX.setValue(Math.max(0, Math.min(dx * 0.45, 72)));
    }
  };
  const onEdgeTouchEnd = (e: GestureResponderEvent) => {
    const t = swipeTouchRef.current;
    swipeTouchRef.current = null;
    if (!t || !t.active) return;
    const dx = e.nativeEvent.pageX - t.startX;
    const dt = Math.max(1, Date.now() - t.startTime);
    const vx = dx / dt;
    if (iosSwipeEnabled && !form.busy && shouldCommitEdgeSwipe(dx, vx)) {
      handleEmailBack();
      return;
    }
    resetSwipeOffset();
  };
  const onEdgeTouchCancel = () => {
    const t = swipeTouchRef.current;
    swipeTouchRef.current = null;
    if (t?.active) resetSwipeOffset();
  };

  return (
    <SafeAreaView
      style={styles.safe}
      onTouchStart={onEdgeTouchStart}
      onTouchMove={onEdgeTouchMove}
      onTouchEnd={onEdgeTouchEnd}
      onTouchCancel={onEdgeTouchCancel}
    >
      <KeyboardAvoidingView
        style={styles.kav}
        behavior={Platform.OS === 'ios' ? 'padding' : Platform.OS === 'android' ? 'height' : undefined}
      >
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={[
            styles.page,
            short && !landscape && styles.pageShort,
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
              { opacity: enterOpacity, transform: [{ translateY: enterTranslateY }] },
            ]}
          >
            {landscape ? (
              <View style={styles.leftColumn}>
                {renderHero('left')}
                {renderFooterMeta('left')}
              </View>
            ) : null}

            <Card
              style={[
                styles.card,
                narrow && styles.cardNarrow,
                compactLandscape && styles.cardNarrow,
                landscape ? styles.cardLandscape : styles.cardPortrait,
              ]}
            >
              {pendingChild ? (
                <Animated.View
                  pointerEvents={showPendingStrip ? 'auto' : 'none'}
                  accessibilityElementsHidden={!showPendingStrip}
                  importantForAccessibility={showPendingStrip ? 'auto' : 'no-hide-descendants'}
                  style={[
                    styles.pendingWrap,
                    {
                      maxHeight: pendingMaxHeight,
                      opacity: pendingAnim,
                      marginBottom: pendingMarginBottom,
                    },
                  ]}
                >
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`${pendingChild.name}, ${pendingChild.grade}. sınıf. Çocuk bilgilerini düzenle`}
                    accessibilityState={{ disabled: form.busy || !showPendingStrip }}
                    disabled={form.busy || !showPendingStrip}
                    onPress={editPendingChild}
                    style={({ pressed }) => [
                      styles.pendingStrip,
                      pressed && !form.busy && styles.pendingStripPressed,
                      form.busy && styles.pendingStripDisabled,
                    ]}
                  >
                    <View style={styles.pendingLeft}>
                      <View style={styles.pendingDot} />
                      <Text style={styles.pendingText} numberOfLines={1} ellipsizeMode="tail">
                        {pendingChild.name} · {pendingChild.grade}. sınıf
                      </Text>
                    </View>
                    <View style={styles.pendingEditWrap}>
                      <EditPencilIcon size={14} color={C.primary} />
                      <Text style={styles.pendingEdit}>Düzenle</Text>
                    </View>
                  </Pressable>
                </Animated.View>
              ) : null}

              <Animated.View
                style={[
                  styles.stepBody,
                  { opacity: stepOpacity, transform: [{ translateX: stepTranslateX }] },
                ]}
              >
                {activeStep === 'methods' ? (
                  <>
                    {!landscape ? renderHero('center') : null}

                    <Animated.View style={[styles.staggerSection, staggerStyle1]}>
                      <SectionDivider text="HIZLI GİRİŞ" />
                      <View style={styles.buttonGroup}>
                        {quickMethods.map((m) => (
                          <QuickLoginButton
                            key={m}
                            method={m}
                            label={quickMethodButtonLabel(m, methodMode)}
                            disabled={form.busy}
                            onPress={() => onPressQuickMethod(m)}
                          />
                        ))}
                      </View>
                    </Animated.View>

                    <Animated.View style={[styles.staggerSection, staggerStyle2]}>
                      <SectionDivider text="DİĞER" />
                      <View style={styles.buttonGroup}>
                        <AuthOptionButton
                          variant="email"
                          label={emailMethodButtonLabel(methodMode)}
                          disabled={form.busy}
                          onPress={openEmailStep}
                        />
                        {methodMode === 'up' ? (
                          <AuthOptionButton
                            variant="guest"
                            label="Misafir olarak devam et"
                            disabled={form.busy}
                            onPress={() => {
                              void continueAsGuest();
                            }}
                          />
                        ) : null}
                      </View>
                    </Animated.View>

                    {renderModeSwitch(methodMode === 'up')}
                  </>
                ) : (
                  <>
                    <View style={styles.emailHeader}>
                      <View style={styles.headerSide}>
                        {emailBackType !== 'none' ? (
                          <Pressable
                            accessibilityRole="button"
                            accessibilityLabel={
                              emailBackType === 'to_methods' ? 'Giriş yöntemlerine dön' : 'Giriş ekranına dön'
                            }
                            accessibilityState={{ disabled: form.busy }}
                            disabled={form.busy}
                            hitSlop={8}
                            onPress={handleEmailBack}
                            style={({ pressed }) => [
                              styles.backBtn,
                              pressed && !form.busy && styles.backBtnPressed,
                              form.busy && styles.disabledOpacity,
                            ]}
                          >
                            <BackArrowIcon size={22} color={C.text} />
                          </Pressable>
                        ) : null}
                      </View>
                      <Text style={styles.emailTitle} numberOfLines={2}>
                        {EMAIL_TITLE[form.mode]}
                      </Text>
                      <View style={styles.headerSide} />
                    </View>

                    {emailSubtitle ? <Text style={styles.emailSubtitle}>{emailSubtitle}</Text> : null}

                    <View style={styles.fields}>
                      {form.showEmail ? (
                        <TextField
                          label="E-posta"
                          value={form.email}
                          onChangeText={form.setEmail}
                          editable={!form.busy}
                          autoCapitalize="none"
                          autoComplete="email"
                          keyboardType="email-address"
                          returnKeyType={form.mode === 'forgot' ? 'done' : 'next'}
                          placeholder="ornek@eposta.com"
                          onFocus={() => setEmailFocused(true)}
                          onBlur={() => setEmailFocused(false)}
                          onSubmitEditing={form.mode === 'forgot' ? handleSubmit : undefined}
                        />
                      ) : null}

                      {emailSuggestion ? (
                        <Animated.View
                          style={[
                            styles.suggestWrap,
                            { opacity: suggestAnim, transform: [{ translateY: suggestTranslateY }] },
                          ]}
                        >
                          <Pressable
                            accessibilityRole="button"
                            accessibilityLabel={`${emailSuggestion} mu demek istediniz? Düzeltmek için dokunun.`}
                            onPress={() => form.setEmail(emailSuggestion)}
                            style={({ pressed }) => [styles.suggest, pressed && styles.suggestPressed]}
                          >
                            <Text style={styles.suggestText}>
                              <Text style={styles.suggestEmail}>{emailSuggestion}</Text> mu demek istediniz?
                            </Text>
                          </Pressable>
                        </Animated.View>
                      ) : null}

                      {form.showCode ? (
                        <TextField
                          label={`${CODE_LENGTH} haneli kod`}
                          value={form.code}
                          onChangeText={form.setCode}
                          editable={!form.busy}
                          keyboardType="number-pad"
                          autoComplete="one-time-code"
                          textContentType="oneTimeCode"
                          returnKeyType={form.mode === 'confirm' ? 'done' : 'next'}
                          placeholder="123456"
                          onSubmitEditing={form.mode === 'confirm' ? handleSubmit : undefined}
                        />
                      ) : null}

                      {form.showPassword ? (
                        <PasswordField
                          label={form.mode === 'reset' ? 'Yeni şifre' : 'Şifre'}
                          value={form.password}
                          onChangeText={form.setPassword}
                          editable={!form.busy}
                          hint={form.newPassword}
                          autoComplete={form.mode === 'in' ? 'current-password' : 'new-password'}
                          textContentType={form.mode === 'in' ? 'password' : 'newPassword'}
                          returnKeyType="done"
                          onSubmitEditing={handleSubmit}
                        />
                      ) : null}

                      {form.mode === 'in' ? (
                        <Pressable
                          accessibilityRole="button"
                          accessibilityState={{ disabled: form.busy }}
                          disabled={form.busy}
                          hitSlop={8}
                          onPress={() => goToMode('forgot', 1)}
                          style={({ pressed }) => [
                            styles.forgotLink,
                            pressed && !form.busy && styles.forgotLinkPressed,
                            form.busy && styles.disabledOpacity,
                          ]}
                        >
                          <Text style={styles.forgotLinkText}>Şifremi unuttum?</Text>
                        </Pressable>
                      ) : null}
                    </View>

                    {form.message ? (
                      <Animated.View
                        style={[
                          styles.messageBox,
                          form.isSuccess && styles.messageBoxSuccess,
                          { transform: [{ translateX: errorShake }] },
                        ]}
                        accessibilityLiveRegion="polite"
                      >
                        <Text
                          accessibilityRole={form.isSuccess ? 'text' : 'alert'}
                          style={[styles.message, form.isSuccess && styles.messageSuccess]}
                        >
                          {form.message}
                        </Text>
                        {form.alreadyRegistered ? (
                          <Pressable
                            accessibilityRole="button"
                            accessibilityLabel="Bu e-postayla giriş yap"
                            accessibilityState={{ disabled: form.busy }}
                            disabled={form.busy}
                            onPress={() => goToMode('in', -1)}
                            style={({ pressed }) => [
                              styles.inlineCta,
                              pressed && !form.busy && styles.inlineCtaPressed,
                            ]}
                          >
                            <Text style={styles.inlineCtaText}>Giriş yap</Text>
                          </Pressable>
                        ) : null}
                      </Animated.View>
                    ) : null}

                    <Button
                      title={form.busy ? 'Lütfen bekleyin...' : ACTION[form.mode]}
                      disabled={form.busy}
                      animateTitle
                      onPress={handleSubmit}
                    />

                    {form.mode === 'in' || form.mode === 'up' ? (
                      renderModeSwitch(form.mode === 'up')
                    ) : (
                      <View style={styles.recoveryActions}>
                        {form.showCode ? (
                          <Button
                            title={
                              form.resendLeft > 0 ? `Kodu tekrar gönder (${form.resendLeft} sn)` : 'Kodu tekrar gönder'
                            }
                            variant="ghost"
                            disabled={form.busy || form.resendLeft > 0}
                            onPress={form.resend}
                          />
                        ) : null}
                        {form.mode === 'confirm' ? (
                          <Button
                            title="Şifremi unuttum"
                            variant="ghost"
                            disabled={form.busy}
                            onPress={() => goToMode('forgot', 1)}
                          />
                        ) : null}
                        <Button
                          title="Girişe dön"
                          variant="ghost"
                          disabled={form.busy}
                          onPress={() => goToMode('in', -1)}
                        />
                      </View>
                    )}
                  </>
                )}
              </Animated.View>
            </Card>

            {!landscape ? renderFooterMeta('center') : null}
          </Animated.View>
        </ScrollView>
      </KeyboardAvoidingView>

      <KvkkModal visible={kvkkOpen} onClose={() => setKvkkOpen(false)} />
    </SafeAreaView>
  );
}

function makeStaggerStyle(progress: Animated.Value) {
  return {
    opacity: progress,
    transform: [
      {
        translateY: progress.interpolate({
          inputRange: [0, 1],
          outputRange: [10, 0],
        }),
      },
    ],
  };
}

/** Kart içi bölüm ayırıcısı (Türkçe büyük harf metne elle yazılır; textTransform kullanılmaz). */
function SectionDivider({ text }: { text: string }) {
  return (
    <View style={styles.divider}>
      <View style={styles.dividerLine} />
      <Text style={styles.dividerText}>{text}</Text>
      <View style={styles.dividerLine} />
    </View>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: C.bg,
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
    paddingHorizontal: S.md,
    paddingVertical: S.md,
  },
  pageShort: {
    paddingVertical: S.sm,
  },
  pageCompactLandscape: {
    paddingHorizontal: S.md,
    paddingVertical: S.sm,
  },
  content: {
    width: '100%',
    maxWidth: 440,
    alignItems: 'center',
    gap: S.sm + 2,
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
  leftColumn: {
    flex: 0.85,
    flexBasis: 0,
    minWidth: 0,
    alignItems: 'flex-start',
    gap: S.md,
  },
  hero: {
    alignItems: 'center',
    gap: S.xs,
  },
  heroLeft: {
    alignItems: 'flex-start',
  },
  heroTitle: {
    ...T.title,
    color: C.primary,
    textAlign: 'center',
  },
  heroSubtitle: {
    ...T.caption,
    fontSize: 15,
    lineHeight: 21,
    textAlign: 'center',
  },
  textLeft: {
    textAlign: 'left',
  },
  card: {
    maxWidth: 440,
    padding: S.lg,
    gap: 0,
  },
  cardPortrait: {
    width: '100%',
  },
  cardLandscape: {
    flex: 1.15,
    flexBasis: 0,
    minWidth: 0,
    maxWidth: 460,
  },
  cardNarrow: {
    padding: S.md,
  },
  pendingWrap: {
    overflow: 'hidden',
  },
  pendingStrip: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: S.sm,
    paddingHorizontal: S.md,
    paddingVertical: S.xs,
    borderRadius: R.md,
    backgroundColor: C.surface,
    borderWidth: 1.5,
    borderColor: C.border,
  },
  pendingStripPressed: {
    backgroundColor: C.primarySoft,
    borderColor: C.primary,
  },
  pendingStripDisabled: {
    opacity: 0.6,
  },
  pendingLeft: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: S.xs,
  },
  pendingDot: {
    width: 8,
    height: 8,
    borderRadius: R.pill,
    backgroundColor: C.primary,
    flexShrink: 0,
  },
  pendingText: {
    ...T.label,
    fontSize: 15,
    flexShrink: 1,
  },
  pendingEditWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    flexShrink: 0,
  },
  pendingEdit: {
    ...T.caption,
    color: C.primary,
    fontWeight: '700',
  },
  stepBody: {
    gap: S.sm + 4,
  },
  staggerSection: {
    gap: S.sm + 4,
  },
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: S.sm,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: C.border,
  },
  dividerText: {
    ...T.caption,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '800',
    letterSpacing: 1.1,
    color: C.muted,
  },
  buttonGroup: {
    gap: S.sm,
  },
  switchRow: {
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: S.sm,
    paddingVertical: S.xs,
    borderRadius: R.md,
  },
  switchRowPressed: {
    backgroundColor: C.primarySoft,
  },
  switchPrompt: {
    ...T.caption,
    fontSize: 15,
    textAlign: 'center',
  },
  switchAction: {
    color: C.primary,
    fontWeight: '800',
  },
  emailHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: S.xs,
  },
  headerSide: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: R.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backBtnPressed: {
    backgroundColor: C.primarySoft,
  },
  emailTitle: {
    ...T.heading,
    fontSize: 22,
    lineHeight: 28,
    fontWeight: '800',
    textAlign: 'center',
    flex: 1,
  },
  emailSubtitle: {
    ...T.caption,
    fontSize: 15,
    lineHeight: 21,
    textAlign: 'center',
    marginTop: -S.xs,
  },
  fields: {
    gap: S.sm,
  },
  suggestWrap: {
    alignSelf: 'flex-start',
    marginTop: -S.xs,
  },
  suggest: {
    paddingVertical: S.xs,
    paddingHorizontal: S.sm,
    borderRadius: R.sm,
    backgroundColor: C.warmSoft,
  },
  suggestPressed: {
    opacity: 0.8,
  },
  suggestText: {
    ...T.caption,
    color: C.text,
  },
  suggestEmail: {
    fontWeight: '700',
    color: C.primary,
    textDecorationLine: 'underline',
  },
  forgotLink: {
    alignSelf: 'flex-end',
    marginTop: -S.xs,
    paddingVertical: S.xs,
    paddingHorizontal: S.xs,
    borderRadius: R.sm,
  },
  forgotLinkPressed: {
    backgroundColor: C.primarySoft,
  },
  forgotLinkText: {
    ...T.caption,
    color: C.primary,
    fontWeight: '700',
  },
  messageBox: {
    backgroundColor: C.dangerBg,
    borderWidth: 1.5,
    borderColor: C.danger,
    borderRadius: R.md,
    paddingHorizontal: S.md,
    paddingVertical: S.sm,
    gap: S.xs,
  },
  messageBoxSuccess: {
    backgroundColor: C.successBg,
    borderColor: C.success,
  },
  message: {
    ...T.caption,
    color: C.danger,
    fontWeight: '600',
    textAlign: 'center',
  },
  messageSuccess: {
    color: C.success,
  },
  inlineCta: {
    alignSelf: 'center',
    minHeight: 44,
    paddingHorizontal: S.md,
    paddingVertical: S.xs,
    borderRadius: R.md,
    backgroundColor: C.card,
    borderWidth: 1.5,
    borderColor: C.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  inlineCtaPressed: {
    backgroundColor: C.primarySoft,
  },
  inlineCtaText: {
    ...T.label,
    color: C.primary,
  },
  recoveryActions: {
    gap: S.xs,
  },
  footerMeta: {
    alignItems: 'center',
    gap: 4,
  },
  footerMetaLeft: {
    alignItems: 'flex-start',
  },
  trust: {
    ...T.caption,
    fontSize: 13,
    lineHeight: 18,
    textAlign: 'center',
  },
  footerLinks: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    flexWrap: 'wrap',
    gap: S.xs,
  },
  footerLinksLeft: {
    justifyContent: 'flex-start',
  },
  footerLink: {
    paddingVertical: 2,
    paddingHorizontal: 2,
    borderRadius: R.sm,
  },
  footerLinkPressed: {
    opacity: 0.7,
  },
  footerLinkText: {
    ...T.caption,
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '700',
    color: C.primary,
    textDecorationLine: 'underline',
  },
  footerDot: {
    ...T.caption,
    fontSize: 13,
    lineHeight: 18,
    color: C.muted,
  },
  disabledOpacity: {
    opacity: 0.55,
  },
});
