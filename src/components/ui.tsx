import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import { masteryPercent, type Profile } from '@/core/adaptive';
import { isSkillVisible } from '@/core/bank';
import { SKILL_LABELS, SKILLS, type Skill } from '@/core/types';
import { useBank } from '@/state/bank';

import { C, R, S, SHADOW, T } from './theme';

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
      style={({ pressed }) => [
        styles.btn,
        styles[variant],
        pressed && styles.btnPressed,
        pressed && variant === 'primary' && styles.primaryPressed,
        pressed && variant === 'secondary' && styles.secondaryPressed,
        pressed && variant === 'ghost' && styles.ghostPressed,
      ]}
    >
      <Text style={[styles.btnText, variant !== 'primary' && styles.btnTextAlt]}>{title}</Text>
    </Pressable>
  );
}

export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

export function ScreenTitle({
  title,
  subtitle,
  align = 'left',
}: {
  title: string;
  subtitle?: string;
  align?: 'left' | 'center';
}) {
  return (
    <View style={[styles.titleWrap, align === 'center' && styles.titleCenter]}>
      <Text style={[styles.screenTitle, align === 'center' && styles.textCenter]}>{title}</Text>
      {subtitle ? <Text style={[styles.screenSub, align === 'center' && styles.textCenter]}>{subtitle}</Text> : null}
    </View>
  );
}

export function Badge({
  label,
  tone = 'primary',
}: {
  label: string;
  tone?: 'primary' | 'accent' | 'success' | 'danger';
}) {
  return (
    <View style={[styles.badge, styles[`badge_${tone}`]]}>
      <Text style={[styles.badgeText, styles[`badgeText_${tone}`]]}>{label}</Text>
    </View>
  );
}

export function SkillBars({ profile, highlight }: { profile: Profile; highlight?: Skill | null }) {
  const bank = useBank();
  return (
    <View style={styles.barsWrap}>
      {SKILLS.filter((s) => isSkillVisible(s, bank.length, profile[s].attempts)).map((s) => {
        const st = profile[s];
        const pct = masteryPercent(st.ability);
        const weak = s === highlight;
        const fillPct = st.attempts ? Math.max(pct, 6) : 0;
        return (
          <View key={s} style={styles.barRow}>
            <View style={styles.barLabel}>
              <View style={styles.skillNameWrap}>
                <Text style={[styles.label, weak && { color: C.danger }]}>{SKILL_LABELS[s]}</Text>
                {weak ? <Badge label="en zayıf alan" tone="danger" /> : null}
              </View>
              <Text style={styles.stat}>{st.attempts ? `%${pct} · ${st.correct}/${st.attempts}` : 'henüz yok'}</Text>
            </View>
            <View style={[styles.track, weak && styles.trackWeak]}>
              {fillPct > 0 ? (
                <View style={[styles.fill, { width: `${fillPct}%` }, weak && styles.fillWeak]} />
              ) : null}
            </View>
          </View>
        );
      })}
    </View>
  );
}

export function Difficulty({ level }: { level: number }) {
  const clamped = Math.max(0, Math.min(5, level));
  return (
    <View style={styles.diffWrap} accessible accessibilityLabel={`Zorluk ${clamped} / 5`}>
      <Text style={styles.diffLabel}>Zorluk</Text>
      <View style={styles.dots}>
        {[1, 2, 3, 4, 5].map((i) => (
          <View key={i} style={[styles.dot, i <= clamped && styles.dotOn]} />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  btn: {
    paddingVertical: 16,
    paddingHorizontal: 28,
    borderRadius: R.lg,
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 220,
    minHeight: 58,
  },
  primary: {
    backgroundColor: C.primary,
    borderWidth: 2,
    borderColor: C.primaryDark,
    borderBottomWidth: 5,
    ...SHADOW.button,
  },
  secondary: {
    backgroundColor: C.card,
    borderWidth: 2,
    borderColor: C.primary,
    borderBottomWidth: 5,
    ...SHADOW.card,
  },
  ghost: {
    backgroundColor: 'transparent',
    paddingVertical: S.sm,
    paddingHorizontal: S.md,
    minWidth: 0,
    minHeight: 44,
    borderRadius: R.md,
  },
  btnPressed: {
    transform: [{ scale: 0.98 }, { translateY: 1 }],
  },
  primaryPressed: {
    backgroundColor: C.primaryDark,
    borderBottomWidth: 3,
  },
  secondaryPressed: {
    backgroundColor: C.primarySoft,
    borderBottomWidth: 3,
  },
  ghostPressed: {
    backgroundColor: C.primarySoft,
  },
  btnText: {
    color: C.primaryText,
    fontSize: 19,
    fontWeight: '800',
    letterSpacing: 0.2,
  },
  btnTextAlt: {
    color: C.primary,
  },
  card: {
    backgroundColor: C.card,
    borderRadius: R.xl,
    padding: S.lg,
    borderWidth: 2,
    borderColor: C.border,
    gap: S.md,
    ...SHADOW.card,
  },
  titleWrap: {
    gap: S.xs,
  },
  titleCenter: {
    alignItems: 'center',
  },
  screenTitle: {
    ...T.title,
  },
  screenSub: {
    ...T.body,
    color: C.muted,
  },
  textCenter: {
    textAlign: 'center',
  },
  badge: {
    paddingHorizontal: S.sm,
    paddingVertical: 3,
    borderRadius: R.pill,
  },
  badge_primary: { backgroundColor: C.primarySoft },
  badge_accent: { backgroundColor: C.accentSoft },
  badge_success: { backgroundColor: C.successBg },
  badge_danger: { backgroundColor: C.dangerBg },
  badgeText: { fontSize: 13, fontWeight: '700' },
  badgeText_primary: { color: C.primary },
  badgeText_accent: { color: C.accent },
  badgeText_success: { color: C.success },
  badgeText_danger: { color: C.danger },
  barsWrap: {
    gap: S.md,
    alignSelf: 'stretch',
  },
  barRow: {
    gap: S.xs,
  },
  barLabel: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: S.xs,
  },
  skillNameWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: S.xs,
  },
  label: {
    ...T.label,
  },
  stat: {
    ...T.caption,
    fontVariant: ['tabular-nums'],
  },
  track: {
    height: 18,
    borderRadius: R.pill,
    backgroundColor: C.surface,
    borderWidth: 1.5,
    borderColor: C.border,
    overflow: 'hidden',
  },
  trackWeak: {
    backgroundColor: C.dangerBg,
    borderColor: C.danger,
  },
  fill: {
    height: '100%',
    borderRadius: R.pill,
    backgroundColor: C.success,
  },
  fillWeak: {
    backgroundColor: C.danger,
  },
  diffWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: S.xs,
  },
  diffLabel: {
    ...T.caption,
  },
  dots: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  dot: {
    width: 9,
    height: 9,
    borderRadius: R.pill,
    backgroundColor: C.border,
  },
  dotOn: {
    backgroundColor: C.warm,
  },
});
