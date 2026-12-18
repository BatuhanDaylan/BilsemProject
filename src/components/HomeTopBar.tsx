import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Animated, Platform, StyleSheet, Text, View } from 'react-native';

import { FlameIcon, StarIcon } from './HomeIcons';
import { C, R, S, SHADOW } from './theme';
import { useReduceMotion } from './useReduceMotion';

const USE_NATIVE_DRIVER = Platform.OS !== 'web';

export type HomeTopBarProps = {
  childName: string;
  grade: number;
  /** Günlük hedef serisi (gün). */
  streak: number;
  /** Konu testlerinde kazanılan toplam yıldız. */
  stars: number;
  compact?: boolean;
};

export function HomeTopBar({
  childName,
  grade,
  streak,
  stars,
  compact = false,
}: HomeTopBarProps) {
  const displayName = childName.trim() || 'Öğrenci';
  const initial = Array.from(displayName)[0]?.toLocaleUpperCase('tr-TR') ?? '?';

  return (
    <View style={[styles.bar, compact ? styles.barCompact : null]}>
      <View
        accessible
        accessibilityLabel={`${displayName}, ${grade}. sınıf`}
        style={[styles.childIdentity, compact ? styles.childIdentityCompact : null]}
      >
        <View style={styles.avatar} accessibilityElementsHidden importantForAccessibility="no">
          <Text style={styles.avatarText}>{initial}</Text>
        </View>
        <View style={styles.identity}>
          <Text
            style={[styles.name, compact ? styles.nameCompact : null]}
            numberOfLines={1}
            ellipsizeMode="tail"
          >
            {displayName}
          </Text>
          <Text style={styles.grade} numberOfLines={1} ellipsizeMode="tail">
            {grade}. sınıf
          </Text>
        </View>
      </View>

      <View style={styles.rightGroup}>
        <CounterPill
          value={streak}
          label={streak > 0 ? `${streak} gün üst üste günlük hedef tamamlandı` : 'Seri yok, bugün günlük hedefi tamamla'}
          compact={compact}
          tone="streak"
          icon={<FlameIcon size={16} lit={streak > 0} />}
        />
        <CounterPill
          value={stars}
          label={`Konu testlerinde ${stars} yıldız kazanıldı`}
          compact={compact}
          tone="star"
          icon={<StarIcon size={15} filled />}
        />
      </View>
    </View>
  );
}

/** Sayaç hapı: değer artınca kısa "pop" (ilk açılışta değil; Hareketi Azalt açıksa yok). */
function CounterPill({
  value,
  label,
  compact,
  tone,
  icon,
}: {
  value: number;
  label: string;
  compact: boolean;
  tone: 'streak' | 'star';
  icon: ReactNode;
}) {
  const reduceMotion = useReduceMotion();
  const [scale] = useState(() => new Animated.Value(1));
  const prevRef = useRef(value);

  useEffect(() => {
    const prev = prevRef.current;
    prevRef.current = value;
    if (value <= prev || reduceMotion) return;
    scale.setValue(1);
    const anim = Animated.sequence([
      Animated.timing(scale, { toValue: 1.22, duration: 140, useNativeDriver: USE_NATIVE_DRIVER }),
      Animated.spring(scale, { toValue: 1, bounciness: 12, speed: 14, useNativeDriver: USE_NATIVE_DRIVER }),
    ]);
    anim.start();
    return () => {
      anim.stop();
      scale.setValue(1);
    };
  }, [reduceMotion, scale, value]);

  return (
    <Animated.View
      accessible
      accessibilityLabel={label}
      style={[
        styles.starPill,
        tone === 'streak' ? styles.streakPill : null,
        compact ? styles.starPillCompact : null,
        { transform: [{ scale }] },
      ]}
    >
      {icon}
      <Text
        style={[
          styles.starText,
          tone === 'streak' ? styles.streakText : null,
          compact ? styles.starTextCompact : null,
        ]}
        numberOfLines={1}
      >
        {value}
      </Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  streakPill: {
    backgroundColor: '#FFE8DC',
  },
  streakText: {
    color: C.warmText,
  },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: S.xs,
    backgroundColor: C.card,
    borderWidth: 2,
    borderColor: C.border,
    borderRadius: R.xl,
    paddingHorizontal: S.md,
    paddingVertical: S.xs + 2,
    ...SHADOW.card,
  },
  barCompact: {
    paddingHorizontal: S.sm,
    paddingVertical: S.xs,
  },
  childIdentity: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: S.sm,
    flexShrink: 1,
    minWidth: 0,
    minHeight: 44,
    paddingRight: S.xs,
  },
  childIdentityCompact: {
    gap: S.xs + 2,
    paddingRight: 2,
  },
  avatar: {
    width: 38,
    height: 38,
    borderRadius: R.pill,
    backgroundColor: C.primary,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  avatarText: {
    color: C.primaryText,
    fontSize: 17,
    fontWeight: '800',
  },
  identity: {
    flexShrink: 1,
    minWidth: 0,
  },
  name: {
    color: C.text,
    fontSize: 16,
    lineHeight: 20,
    fontWeight: '800',
  },
  nameCompact: {
    fontSize: 15,
    lineHeight: 19,
  },
  grade: {
    color: C.muted,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '600',
  },
  rightGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: S.xs,
    flexShrink: 0,
  },
  starPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: C.warmSoft,
    borderWidth: 1.5,
    borderColor: C.border,
    borderRadius: R.pill,
    paddingHorizontal: S.sm,
    paddingVertical: 7,
  },
  starPillCompact: {
    paddingHorizontal: 8,
    paddingVertical: 6,
  },
  starText: {
    color: C.warmText,
    fontSize: 14,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  starTextCompact: {
    fontSize: 13,
  },
});
