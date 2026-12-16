import { Pressable, StyleSheet, Text, View } from 'react-native';

import { VALID_GRADES, type ChildGrade } from '@/core/childForm';

import { C, R, S, T } from './theme';

type GradePickerProps = {
  value: ChildGrade | null;
  onChange: (grade: ChildGrade) => void;
  label?: string;
  size?: 'normal' | 'large';
  disabled?: boolean;
};

/** 1–3. sınıf seçim kutuları (`children.tsx` için `normal`, `child-setup.tsx` için `large`). */
export function GradePicker({
  value,
  onChange,
  label = 'Sınıfı',
  size = 'normal',
  disabled = false,
}: GradePickerProps) {
  const large = size === 'large';

  return (
    <View style={styles.section}>
      {label ? <Text style={styles.label}>{label}</Text> : null}
      <View style={styles.row}>
        {VALID_GRADES.map((g) => {
          const selected = g === value;
          return (
            <Pressable
              key={g}
              disabled={disabled}
              accessibilityRole="button"
              accessibilityState={disabled ? { selected, disabled } : { selected }}
              accessibilityLabel={`${g}. sınıf`}
              onPress={() => onChange(g)}
              style={({ pressed }) => [
                styles.grade,
                large && styles.gradeLarge,
                selected && styles.gradeOn,
                disabled && styles.gradeDisabled,
                pressed && !disabled && styles.gradePressed,
              ]}
            >
              {large ? (
                <>
                  <Text style={[styles.gradeNumber, selected && styles.gradeTextOn]}>{g}</Text>
                  <Text style={[styles.gradeUnit, selected && styles.gradeTextOn]}>sınıf</Text>
                </>
              ) : (
                <Text style={[styles.gradeText, selected && styles.gradeTextOn]}>{g}. sınıf</Text>
              )}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: S.xs,
  },
  label: {
    ...T.label,
  },
  row: {
    flexDirection: 'row',
    gap: S.sm,
  },
  grade: {
    flex: 1,
    minHeight: 50,
    paddingVertical: 12,
    borderRadius: R.md,
    borderWidth: 2,
    borderBottomWidth: 4,
    borderColor: C.border,
    backgroundColor: C.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  gradeLarge: {
    minHeight: 84,
    paddingVertical: S.md,
    borderRadius: R.lg,
    borderBottomWidth: 5,
    gap: 2,
  },
  gradeOn: {
    backgroundColor: C.primary,
    borderColor: C.primaryDark,
  },
  gradeDisabled: {
    opacity: 0.6,
  },
  gradePressed: {
    transform: [{ scale: 0.98 }],
  },
  gradeText: {
    ...T.label,
    color: C.text,
  },
  gradeNumber: {
    fontSize: 28,
    lineHeight: 34,
    fontWeight: '800',
    color: C.text,
  },
  gradeUnit: {
    ...T.caption,
    fontWeight: '700',
    color: C.muted,
  },
  gradeTextOn: {
    color: C.primaryText,
  },
});
