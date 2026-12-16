import { Pressable, StyleSheet, Text } from 'react-native';

import { AppleIcon, GoogleIcon, MailIcon, SparkleIcon } from '@/components/AuthIcons';
import { C, R, S, SHADOW, T } from '@/components/theme';
import type { QuickMethod } from '@/config/features';
import { quickMethodButtonLabel } from '@/core/authStep';

/** Hızlı giriş düğmesi. Ne yapacağı dışarıdan verilir; yeni yöntem eklemek ekranı değiştirmez. */
export function QuickLoginButton({
  method,
  label,
  onPress,
  disabled = false,
}: {
  method: QuickMethod;
  label?: string;
  onPress: () => void;
  disabled?: boolean;
}) {
  const text = label ?? quickMethodButtonLabel(method, 'in');
  const isApple = method === 'apple';

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={text}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.base,
        isApple ? styles.apple : styles.google,
        disabled && styles.disabled,
        pressed && !disabled && styles.pressed,
        pressed && !disabled && (isApple ? styles.applePressed : styles.googlePressed),
      ]}
    >
      {isApple ? <AppleIcon size={20} color="#FFFFFF" /> : <GoogleIcon size={20} />}
      <Text
        style={[styles.text, isApple ? styles.textLight : styles.textDark]}
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.85}
      >
        {text}
      </Text>
    </Pressable>
  );
}

/** E-posta veya misafir giriş seçeneği düğmesi. */
export function AuthOptionButton({
  variant,
  label,
  onPress,
  disabled = false,
}: {
  variant: 'email' | 'guest';
  label: string;
  onPress: () => void;
  disabled?: boolean;
}) {
  const isGuest = variant === 'guest';

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.base,
        isGuest ? styles.guest : styles.email,
        disabled && styles.disabled,
        pressed && !disabled && styles.pressed,
        pressed && !disabled && (isGuest ? styles.guestPressed : styles.emailPressed),
      ]}
    >
      {isGuest ? <SparkleIcon size={19} color="#FFFFFF" /> : <MailIcon size={20} color={C.primary} />}
      <Text
        style={[styles.text, isGuest ? styles.textLight : styles.textDark]}
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.85}
      >
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: 54,
    borderRadius: R.lg,
    borderWidth: 2,
    borderBottomWidth: 4,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: S.sm,
    paddingHorizontal: S.md,
    paddingVertical: 13,
  },
  apple: {
    backgroundColor: '#161421',
    borderColor: '#000000',
    ...SHADOW.button,
  },
  google: {
    backgroundColor: C.card,
    borderColor: C.borderStrong,
    ...SHADOW.card,
  },
  email: {
    backgroundColor: C.card,
    borderColor: C.primary,
    ...SHADOW.card,
  },
  guest: {
    backgroundColor: C.success,
    borderColor: '#115A39',
    ...SHADOW.button,
  },
  pressed: {
    transform: [{ scale: 0.985 }, { translateY: 1 }],
    borderBottomWidth: 2,
  },
  applePressed: {
    backgroundColor: '#000000',
  },
  googlePressed: {
    backgroundColor: C.surface,
  },
  emailPressed: {
    backgroundColor: C.primarySoft,
  },
  guestPressed: {
    backgroundColor: '#115A39',
  },
  disabled: {
    opacity: 0.55,
  },
  text: {
    ...T.label,
    fontSize: 17,
    fontWeight: '700',
    flexShrink: 1,
  },
  textLight: {
    color: '#FFFFFF',
  },
  textDark: {
    color: C.text,
  },
});
