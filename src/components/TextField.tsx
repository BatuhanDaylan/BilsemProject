import { useState } from 'react';
import { StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native';

import { C, R, S, T } from './theme';

export function TextField({
  label,
  onFocus,
  onBlur,
  style,
  accessibilityLabel,
  ...props
}: TextInputProps & { label: string }) {
  const [focused, setFocused] = useState(false);

  return (
    <View style={styles.wrap}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        placeholderTextColor={C.muted}
        selectionColor={C.primary}
        accessibilityLabel={accessibilityLabel ?? label}
        style={[styles.input, focused && styles.inputFocused, style]}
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
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: S.xs, alignSelf: 'stretch' },
  label: { ...T.label },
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
