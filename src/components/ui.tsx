import { Pressable, StyleSheet, Text, View } from 'react-native';

import { masteryPercent, type Profile } from '@/core/adaptive';
import { isSkillVisible } from '@/core/bank';
import { SKILL_LABELS, SKILLS, type Skill } from '@/core/types';
import { useBank } from '@/state/bank';

import { C } from './theme';

export function Button({
  title,
  onPress,
  variant = 'primary',
}: {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'ghost';
}) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.btn, styles[variant], pressed && { opacity: 0.8 }]}
    >
      <Text style={[styles.btnText, variant !== 'primary' && { color: C.primary }]}>{title}</Text>
    </Pressable>
  );
}

export function SkillBars({ profile, highlight }: { profile: Profile; highlight?: Skill | null }) {
  const bank = useBank();
  return (
    <View style={{ gap: 12, alignSelf: 'stretch' }}>
      {SKILLS.filter((s) => isSkillVisible(s, bank.length, profile[s].attempts)).map((s) => {
        const st = profile[s];
        const pct = masteryPercent(st.ability);
        const weak = s === highlight;
        return (
          <View key={s} style={{ gap: 4 }}>
            <View style={styles.barLabel}>
              <Text style={[styles.label, weak && { color: C.danger }]}>
                {SKILL_LABELS[s]}
                {weak ? '  · en zayıf alan' : ''}
              </Text>
              <Text style={styles.muted}>{st.attempts ? `%${pct} · ${st.correct}/${st.attempts}` : 'henüz yok'}</Text>
            </View>
            <View style={styles.track}>
              <View style={[styles.fill, { width: `${st.attempts ? pct : 0}%` }, weak && { backgroundColor: C.danger }]} />
            </View>
          </View>
        );
      })}
    </View>
  );
}

export function Difficulty({ level }: { level: number }) {
  return (
    <Text style={styles.muted}>
      Zorluk {'●'.repeat(level)}
      {'○'.repeat(5 - level)}
    </Text>
  );
}

const styles = StyleSheet.create({
  btn: { paddingVertical: 18, paddingHorizontal: 28, borderRadius: 18, alignItems: 'center', minWidth: 220 },
  primary: { backgroundColor: C.primary },
  secondary: { backgroundColor: C.card, borderWidth: 2, borderColor: C.primary },
  ghost: { backgroundColor: 'transparent', paddingVertical: 10, paddingHorizontal: 12, minWidth: 0 },
  btnText: { color: C.primaryText, fontSize: 20, fontWeight: '700' },
  barLabel: { flexDirection: 'row', justifyContent: 'space-between' },
  label: { fontSize: 17, fontWeight: '600', color: C.text },
  muted: { fontSize: 15, color: C.muted },
  track: { height: 14, borderRadius: 7, backgroundColor: C.border, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 7, backgroundColor: C.success },
});
