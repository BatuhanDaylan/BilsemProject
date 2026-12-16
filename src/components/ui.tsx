import { type ReactNode, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from 'react-native';

import { masteryPercent, type Profile } from '@/core/adaptive';
import { isSkillVisible } from '@/core/bank';
import { SKILL_LABELS, SKILLS, type Skill } from '@/core/types';
import { useBank } from '@/state/bank';

import { C, R, S, SHADOW, T } from './theme';

export function Button({
  title,
  onPress,
  variant = 'primary',
  disabled = false,
  animateTitle = false,
}: {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'ghost';
  disabled?: boolean;
  /** Yazı değişince yenisi kısa bir solmayla belirir (ör. tanıtımda "Devam" → "Hadi başlayalım"). */
  animateTitle?: boolean;
}) {
  const [firstTitle] = useState(title);
  const textStyle = [
    styles.btnText,
    variant !== 'primary' && styles.btnTextAlt,
    variant === 'ghost' && styles.ghostText,
  ];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.btn,
        styles[variant],
        disabled && styles.btnDisabled,
        pressed && !disabled && styles.btnPressed,
        pressed && !disabled && variant === 'primary' && styles.primaryPressed,
        pressed && !disabled && variant === 'secondary' && styles.secondaryPressed,
        pressed && !disabled && variant === 'ghost' && styles.ghostPressed,
      ]}
    >
      {animateTitle ? (
        // key: yazı değişince yeniden kurulur ve belirir; ekran ilk açıldığındaki yazı solmadan gelir.
        <FadeInText key={title} instant={title === firstTitle} style={textStyle}>
          {title}
        </FadeInText>
      ) : (
        <Text style={textStyle}>{title}</Text>
      )}
    </Pressable>
  );
}

function FadeInText({ instant, style, children }: { instant: boolean; style: StyleProp<TextStyle>; children: string }) {
  const [opacity] = useState(() => new Animated.Value(instant ? 1 : 0));
  useEffect(() => {
    if (instant) return;
    Animated.timing(opacity, { toValue: 1, duration: 200, useNativeDriver: Platform.OS !== 'web' }).start();
  }, [instant, opacity]);
  return <Animated.Text style={[style, { opacity }]}>{children}</Animated.Text>;
}

export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

export function ScreenTitle({
  title,
  subtitle,
  align = 'left',
  subtitleNumberOfLines,
}: {
  title: string;
  subtitle?: string;
  align?: 'left' | 'center';
  subtitleNumberOfLines?: number;
}) {
  return (
    <View style={[styles.titleWrap, align === 'center' && styles.titleCenter]}>
      <Text style={[styles.screenTitle, align === 'center' && styles.textCenter]}>{title}</Text>
      {subtitle ? (
        <Text
          style={[styles.screenSub, align === 'center' && styles.textCenter]}
          numberOfLines={subtitleNumberOfLines}
          ellipsizeMode="tail"
        >
          {subtitle}
        </Text>
      ) : null}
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
      <Text style={[styles.badgeText, styles[`badgeText_${tone}`]]} numberOfLines={1} ellipsizeMode="tail">
        {label}
      </Text>
    </View>
  );
}

export function LoadingState({ message }: { message: string }) {
  return (
    <View
      style={styles.loadingWrap}
      accessible
      accessibilityRole="progressbar"
      accessibilityLiveRegion="polite"
      accessibilityLabel={message}
    >
      <ActivityIndicator size="large" color={C.primary} />
      <Text style={styles.loadingText}>{message}</Text>
    </View>
  );
}

export function SkillBars({
  profile,
  highlight,
  highlightLabel = 'en zayıf alan',
  renderStatExtra,
}: {
  profile: Profile;
  highlight?: Skill | null;
  highlightLabel?: string;
  renderStatExtra?: (skill: Skill) => ReactNode;
}) {
  const bank = useBank();
  return (
    <View style={styles.barsWrap}>
      {SKILLS.filter((s) => isSkillVisible(s, bank.length, profile[s].attempts)).map((s) => {
        const st = profile[s];
        const pct = masteryPercent(st.ability);
        const weak = s === highlight;
        const fillPct = st.attempts ? Math.max(pct, 6) : 0;
        const valueText = st.attempts ? `beceri düzeyi yüzde ${pct}, ${st.attempts} soruda ${st.correct} doğru` : 'henüz çözülmedi';
        return (
          <View key={s} style={styles.barRow}>
            <View style={styles.barLabel}>
              <View style={styles.skillNameWrap}>
                <Text style={[styles.label, weak && { color: C.danger }]}>{SKILL_LABELS[s]}</Text>
                {weak ? <Badge label={highlightLabel} tone="danger" /> : null}
              </View>
              <View style={styles.statWrap}>
                <Text style={styles.stat}>{st.attempts ? `${st.correct}/${st.attempts} doğru` : 'Henüz çözülmedi'}</Text>
                {renderStatExtra ? renderStatExtra(s) : null}
              </View>
            </View>
            <View
              accessible
              accessibilityRole="progressbar"
              accessibilityLabel={`${SKILL_LABELS[s]}${weak ? `, ${highlightLabel}` : ''}`}
              accessibilityValue={{ min: 0, max: 100, now: st.attempts ? pct : 0, text: valueText }}
              style={[styles.track, weak && styles.trackWeak]}
            >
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
    maxWidth: '100%',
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
    minWidth: 48,
    minHeight: 48,
    borderRadius: R.md,
  },
  btnDisabled: {
    opacity: 0.6,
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
    textAlign: 'center',
  },
  btnTextAlt: {
    color: C.primary,
  },
  ghostText: {
    fontSize: 16,
    fontWeight: '700',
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
    minWidth: 0,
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
    paddingVertical: 4,
    borderRadius: R.pill,
    maxWidth: '100%',
  },
  badge_primary: { backgroundColor: C.primarySoft },
  badge_accent: { backgroundColor: C.accentSoft },
  badge_success: { backgroundColor: C.successBg },
  badge_danger: { backgroundColor: C.dangerBg },
  badgeText: { fontSize: 13, fontWeight: '700', flexShrink: 1 },
  badgeText_primary: { color: C.primary },
  badgeText_accent: { color: C.accent },
  badgeText_success: { color: C.success },
  badgeText_danger: { color: C.danger },
  loadingWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: S.xl,
    gap: S.md,
  },
  loadingText: {
    ...T.body,
    color: C.muted,
    textAlign: 'center',
  },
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
    flexShrink: 1,
    minWidth: 0,
  },
  label: {
    ...T.label,
    flexShrink: 1,
  },
  statWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: S.sm,
  },
  stat: {
    ...T.caption,
    fontVariant: ['tabular-nums'],
    flexShrink: 0,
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
