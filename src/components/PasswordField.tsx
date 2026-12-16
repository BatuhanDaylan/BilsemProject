import { useState } from 'react';
import { Pressable, StyleSheet, Text, View, type TextInputProps } from 'react-native';

import { EyeIcon, EyeOffIcon } from '@/components/AuthIcons';
import { isStrongEnough, MIN_PASSWORD_LENGTH } from '@/core/password';

import { TextField } from './TextField';
import { C, R, S, T } from './theme';

/**
 * Şifre kutusu: göz ikonu ile görünürlük aç/kapa düğmesi (ikinci "şifre tekrar" kutusu yerine)
 * ve isteğe bağlı canlı "En az 8 karakter" ipucu (yeni şifre belirlenen yerlerde).
 */
export function PasswordField({
  label,
  value,
  hint = false,
  ...props
}: Omit<TextInputProps, 'secureTextEntry'> & { label: string; value: string; hint?: boolean }) {
  const [shown, setShown] = useState(false);
  const ok = isStrongEnough(value);

  return (
    <View style={styles.wrap}>
      <TextField
        label={label}
        value={value}
        secureTextEntry={!shown}
        autoCapitalize="none"
        autoCorrect={false}
        right={
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={shown ? 'Şifreyi gizle' : 'Şifreyi göster'}
            accessibilityState={{ selected: shown }}
            onPress={() => setShown((s) => !s)}
            hitSlop={8}
            style={({ pressed }) => [styles.toggle, pressed && styles.togglePressed]}
          >
            {shown ? <EyeIcon color={C.primary} /> : <EyeOffIcon color={C.muted} />}
          </Pressable>
        }
        {...props}
      />
      {hint ? (
        <Text style={[styles.hint, ok && styles.hintOk]} accessibilityLiveRegion="polite">
          {ok ? '✓' : '○'} En az {MIN_PASSWORD_LENGTH} karakter
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: S.xs, alignSelf: 'stretch' },
  toggle: {
    width: 44,
    height: 44,
    borderRadius: R.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  togglePressed: { backgroundColor: C.primarySoft },
  hint: { ...T.caption },
  hintOk: { color: C.success, fontWeight: '700' },
});
