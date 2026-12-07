import { useState } from 'react';
import { Pressable, StyleSheet, Text, View, type TextInputProps } from 'react-native';

import { isStrongEnough, MIN_PASSWORD_LENGTH } from '@/core/password';

import { TextField } from './TextField';
import { C, R, S, T } from './theme';

/**
 * Şifre kutusu: "Göster/Gizle" düğmesi (ikinci "şifre tekrar" kutusu yerine) ve isteğe bağlı canlı
 * "En az 8 karakter" ipucu (yeni şifre belirlenen yerlerde).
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
            onPress={() => setShown((s) => !s)}
            hitSlop={6}
            style={({ pressed }) => [styles.toggle, pressed && styles.togglePressed]}
          >
            <Text style={styles.toggleText}>{shown ? 'Gizle' : 'Göster'}</Text>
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
    minHeight: 40,
    minWidth: 76,
    paddingHorizontal: S.sm,
    borderRadius: R.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  togglePressed: { backgroundColor: C.primarySoft },
  toggleText: { ...T.label, color: C.primary },
  hint: { ...T.caption },
  hintOk: { color: C.success, fontWeight: '700' },
});
