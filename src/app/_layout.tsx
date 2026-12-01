import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';

import { C } from '@/components/theme';
import { ProgressProvider } from '@/state/progress';
import { SessionProvider, useSession } from '@/state/session';

SplashScreen.preventAutoHideAsync();

/** Giriş yoksa → sign-in; çocuk seçilmemişse → children; ikisi de varsa uygulama. */
function RootNavigator() {
  const { session, child, loading } = useSession();
  // Yükleme bitene kadar guard'ları dondur: oturum gelip çocuk henüz okunmadan değerlendirilirse
  // kullanıcı /children'a düşer ve çocuk yüklenince orada kalır (children hâlâ erişilebilir).
  const signedIn = !loading && !!session;
  const hasChild = signedIn && !!child;

  useEffect(() => {
    if (!loading) SplashScreen.hide();
  }, [loading]);

  return (
    <ProgressProvider userId={session?.user.id ?? null} childId={child?.id ?? null}>
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: C.bg } }}>
        <Stack.Protected guard={signedIn}>
          <Stack.Protected guard={hasChild}>
            <Stack.Screen name="index" />
            <Stack.Screen name="study" />
            <Stack.Screen name="exam" />
            <Stack.Screen name="results" />
          </Stack.Protected>
          <Stack.Screen name="children" />
        </Stack.Protected>
        <Stack.Protected guard={!signedIn}>
          <Stack.Screen name="sign-in" />
        </Stack.Protected>
      </Stack>
    </ProgressProvider>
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
