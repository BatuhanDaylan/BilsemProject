import { Pressable, StyleSheet, Text } from 'react-native';

import { C, R, S, T } from '@/components/theme';
import type { QuickMethod } from '@/config/features';

const LABEL: Record<QuickMethod, string> = {
  apple: 'Apple ile giriş yap',
  google: 'Google ile giriş yap',
};

/** Hızlı giriş düğmesi. Ne yapacağı dışarıdan verilir; yeni yöntem eklemek ekranı değiştirmez. */
export function QuickLoginButton({
  method,
  onPress,
  disabled = false,
}: {
  method: QuickMethod;
  onPress: () => void;
  disabled?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.base, styles[method], pressed && styles.pressed, disabled && styles.disabled]}
    >
      <Text style={[styles.text, method === 'apple' ? styles.textApple : styles.textGoogle]}>{LABEL[method]}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: 52,
    borderRadius: R.md,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: S.md,
  },
  apple: { backgroundColor: '#000000' },
  google: { backgroundColor: C.card, borderWidth: 1.5, borderColor: C.borderStrong },
  pressed: { opacity: 0.85 },
  disabled: { opacity: 0.5 },
  text: { ...T.label },
  textApple: { color: '#FFFFFF' },
  textGoogle: { color: C.text },
});
