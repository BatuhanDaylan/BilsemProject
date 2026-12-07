import { useState, type ReactNode } from 'react';
import { StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native';

import { C, R, S, T } from './theme';

export function TextField({
  label,
  onFocus,
  onBlur,
  style,
  accessibilityLabel,
  right,
  ...props
}: TextInputProps & {
  label: string;
  /** Kutunun içinde sağda gösterilecek öğe (ör. şifre "Göster" düğmesi). */
  right?: ReactNode;
}) {
  const [focused, setFocused] = useState(false);

  return (
    <View style={styles.wrap}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.row}>
        <TextInput
          placeholderTextColor={C.muted}
          selectionColor={C.primary}
          accessibilityLabel={accessibilityLabel ?? label}
          style={[styles.input, focused && styles.inputFocused, right ? styles.inputWithRight : null, style]}
          onFocus={(e) => {
            setFocused(true);
            onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            onBlur?.(e);
          }}
          {...props}
        />
        {right ? <View style={styles.right}>{right}</View> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: S.xs, alignSelf: 'stretch' },
  label: { ...T.label },
  row: { justifyContent: 'center' },
  inputWithRight: { paddingRight: 92 },
  right: { position: 'absolute', right: S.xs, top: 0, bottom: 0, justifyContent: 'center' },
  input: {
    backgroundColor: C.card,
    borderWidth: 2,
    borderColor: C.border,
    borderRadius: R.md,
    paddingHorizontal: S.md,
    paddingVertical: 14,
    minHeight: 52,
    fontSize: 18,
    color: C.text,
  },
  inputFocused: {
    borderColor: C.primary,
    backgroundColor: C.primarySoft,
  },
});
