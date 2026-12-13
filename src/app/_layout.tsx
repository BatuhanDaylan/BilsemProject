import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';

import { C } from '@/components/theme';
import { BankProvider } from '@/state/bank';
import { ProgressProvider } from '@/state/progress';
import { SessionProvider, useSession } from '@/state/session';

SplashScreen.preventAutoHideAsync();

/** Giriş yoksa → sign-in; çocuk seçilmemişse → children (index yönlendirir); ikisi de varsa uygulama. */
function RootNavigator() {
  const { session, child, loading } = useSession();
  const signedIn = !!session;
  const hasChild = signedIn && !!child;

  useEffect(() => {
    if (!loading) SplashScreen.hide();
  }, [loading]);

  // Oturum ve seçili çocuk okunmadan Stack'i hiç kurma (açılış ekranı görünür). Yanlış durumla kurulursa
  // guard'lar kullanıcıyı başka ekrana yönlendirir: açılan adres kaybolur, yanlış ekrana düşülür.
  if (loading) return null;

  return (
    <BankProvider enabled={signedIn}>
      <ProgressProvider userId={session?.user.id ?? null} childId={child?.id ?? null}>
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: C.bg } }}>
          <Stack.Protected guard={signedIn}>
            {/* index kendisi yönlendirir (çocuk yoksa /children): guard düşüşündeki "ilk erişilebilir ekran"
                seçimi belgelenmemiş ve /parent'a düşüyordu. */}
            <Stack.Screen name="index" />
            <Stack.Protected guard={hasChild}>
              <Stack.Screen name="study" />
              <Stack.Screen name="practice" />
              <Stack.Screen name="exam" options={{ gestureEnabled: false }} />
              <Stack.Screen name="results" />
            </Stack.Protected>
            <Stack.Screen name="children" />
            <Stack.Screen name="parent" />
          </Stack.Protected>
          <Stack.Protected guard={!signedIn}>
            <Stack.Screen name="sign-in" />
          </Stack.Protected>
          {/* Geliştirici soru kataloğu (soru denetimi için); yayın sürümünde erişilemez. */}
          <Stack.Protected guard={__DEV__}>
            <Stack.Screen name="katalog" />
          </Stack.Protected>
        </Stack>
      </ProgressProvider>
    </BankProvider>
  );
}

export default function RootLayout() {
  return (
    <SessionProvider>
      <StatusBar style="dark" />
      <RootNavigator />
    </SessionProvider>
  );
}
