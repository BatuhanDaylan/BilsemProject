import { StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native';

import { C } from './theme';

export function TextField({ label, ...props }: TextInputProps & { label: string }) {
  return (
    <View style={{ gap: 6, alignSelf: 'stretch' }}>
      <Text style={styles.label}>{label}</Text>
      <TextInput placeholderTextColor={C.muted} style={styles.input} {...props} />
    </View>
  );
}

const styles = StyleSheet.create({
  label: { fontSize: 16, fontWeight: '600', color: C.text },
  input: {
    backgroundColor: C.card,
    borderWidth: 2,
    borderColor: C.border,
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 18,
    color: C.text,
  },
});
