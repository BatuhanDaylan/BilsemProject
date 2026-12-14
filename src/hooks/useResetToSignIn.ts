import { router } from 'expo-router';

import type { StartMode } from '@/core/intro';

/**
 * Giriş öncesi gezinme yığınını tek bir `/sign-in` kök ekranına sıfırlar.
 * Expo Router'ın resmi `dismissAll` + `replace` akışını kullanır (`Stack.Protected` ile uyumlu).
 * Böylece iOS'ta soldan sağa geri kaydırma hareketi, altta kalmış yinelenen bir `sign-in`
 * veya eski `welcome` / `child-setup` ekranına asla düşmez.
 */
export function useResetToSignIn(): (mode: StartMode) => void {
  return (mode: StartMode) => {
    if (router.canDismiss()) {
      router.dismissAll();
    }
    router.replace({ pathname: '/sign-in', params: { mode } });
  };
}
