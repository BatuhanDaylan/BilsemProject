import * as Device from 'expo-device';
import { Stack } from 'expo-router';
import * as ScreenOrientation from 'expo-screen-orientation';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { Platform } from 'react-native';

import { C } from '@/components/theme';
import { orientationPolicy, type DeviceKind } from '@/core/orientation';
import { introStore } from '@/core/storage';
import { BankProvider } from '@/state/bank';
import { IntroProvider, useIntro } from '@/state/intro';
import { ProgressProvider } from '@/state/progress';
import { ReadyProvider } from '@/state/ready';
import { TestsProvider } from '@/state/tests';
import { SessionProvider, useSession } from '@/state/session';

SplashScreen.preventAutoHideAsync();

/** Giriş yoksa → welcome/child-setup/sign-in; çocuk seçilmemişse → index yönlendirir; ikisi de varsa uygulama. */
function RootNavigator() {
  const { session, child, loading: sessionLoading } = useSession();
  const intro = useIntro();
  const signedIn = !!session;
  const hasChild = signedIn && !!child;
  // "Tanıtım görüldü" de okunmadan kurulursa ilk açılışta giriş ↔ tanıtım arasında titrer.
  const loading = sessionLoading || !intro.loaded;

  useEffect(() => {
    if (!loading) SplashScreen.hide();
  }, [loading]);

  // Oturum, seçili çocuk ve tanıtım bilgisi okunmadan Stack'i hiç kurma (açılış ekranı görünür). Yanlış durumla
  // kurulursa guard'lar kullanıcıyı başka ekrana yönlendirir: açılan adres kaybolur, yanlış ekrana düşülür.
  if (loading) return null;

  return (
    <BankProvider enabled={signedIn}>
      <ReadyProvider enabled={signedIn}>
      <TestsProvider enabled={signedIn}>
      <ProgressProvider userId={session?.user.id ?? null} childId={child?.id ?? null}>
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: C.bg } }}>
          <Stack.Protected guard={signedIn}>
            {/* index kendisi yönlendirir (çocuk yoksa /child-setup veya /children): guard düşüşündeki
                "ilk erişilebilir ekran" seçimi belgelenmemiş ve /parent'a düşüyordu. */}
            <Stack.Screen name="index" />
            <Stack.Protected guard={hasChild}>
              <Stack.Screen name="study" options={UP} />
              <Stack.Screen name="topic" options={UP} />
              <Stack.Screen name="practice" />
              <Stack.Screen name="exam-intro" options={UP} />
              <Stack.Screen name="exam" options={{ ...UP, gestureEnabled: false }} />
              <Stack.Screen name="exam-review" options={UP} />
              <Stack.Screen name="results" options={UP} />
              <Stack.Screen name="settings" />
              <Stack.Screen name="password" />
            </Stack.Protected>
            <Stack.Screen name="children" />
            <Stack.Screen name="child-add" options={UP} />
            <Stack.Screen name="parent" />
          </Stack.Protected>
          {/* Yeni veli (giriş öncesi) + çocuksuz giriş yapmış veli; çocuk seçilince otomatik kapanır. */}
          <Stack.Protected guard={!hasChild}>
            <Stack.Screen name="child-setup" />
          </Stack.Protected>
          <Stack.Protected guard={!signedIn}>
            {/* welcome ↔ child-setup ↔ sign-in arasındaki seçim guard düşüşüne bırakılmaz: ekranlar `introRedirect` ile yönlendirir.
                Tanıtım yatay kaydırmalı olduğu için iOS kenar geri hareketi kapalı (slayt kaydırmasıyla çakışmasın). */}
            <Stack.Screen name="welcome" options={{ gestureEnabled: false }} />
            <Stack.Screen name="sign-in" />
            {/* Kayıttan önce bekletilen çocuğu düzenleme: alttan açılan pencere. */}
            <Stack.Screen name="child-edit" options={{ presentation: 'modal' }} />
          </Stack.Protected>
          {/* Geliştirici soru kataloğu (soru denetimi için); yayın sürümünde erişilemez. Girişsizken kapalı: açılışta
              "/" korumalıyken Expo Router'ın seçtiği ilk erişilebilir ekran buraya düşebiliyordu (2026-12-13);
              girişsiz erişilebilir ekranların hepsi (welcome, sign-in, child-setup, child-edit) kendisi yönlendirir. */}
          <Stack.Protected guard={__DEV__ && signedIn}>
            <Stack.Screen name="katalog" />
          </Stack.Protected>
        </Stack>
      </ProgressProvider>
      </TestsProvider>
      </ReadyProvider>
    </BankProvider>
  );
}

function toDeviceKind(type: Device.DeviceType): DeviceKind {
  if (type === Device.DeviceType.PHONE) return 'phone';
  if (type === Device.DeviceType.TABLET) return 'tablet';
  return 'other';
}

/** Çalışma ekranları (durak, konu, deneme, sonuç) alttan açılır: yandan kayma çocuğa "başka sayfaya geçtim" hissi veriyordu
 * (kullanıcı isteği 2026-12-17). */
const UP = { animation: 'slide_from_bottom' } as const;

export default function RootLayout() {
  // Telefonları dikeyde kilitle, tabletleri (BİLSEM sınavı yatay uygulanır) serbest bırak.
  useEffect(() => {
    if (Platform.OS === 'web') return;
    let cancelled = false;
    Device.getDeviceTypeAsync()
      .then((type) => {
        if (cancelled) return;
        const policy = orientationPolicy(Platform.OS, toDeviceKind(type));
        return policy === 'portrait'
          ? ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.PORTRAIT_UP)
          : ScreenOrientation.unlockAsync();
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <SessionProvider>
      <IntroProvider store={introStore}>
        <StatusBar style="dark" />
        <RootNavigator />
      </IntroProvider>
    </SessionProvider>
  );
}
