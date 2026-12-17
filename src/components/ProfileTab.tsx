import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { HomeSummary } from '@/core/homeSummary';
import { strengthText } from '@/core/profileStats';

import { LockShieldIcon, StarIcon } from './HomeIcons';
import { C, R, S, SHADOW, T } from './theme';
import { Badge, Card } from './ui';

export type ProfileTabProps = {
  childName: string;
  grade: number;
  summary: HomeSummary;
  streakDays: number;
  totalStars: number;
  currentStop: number;
  landscape: boolean;
  narrow: boolean;
  onOpenSettings: () => void;
  onSwitchChild: () => void;
  onOpenParent: () => void;
};

const STAR_SLOTS = [1, 2, 3] as const;

export function ProfileTab({
  childName,
  grade,
  summary,
  streakDays,
  totalStars,
  currentStop,
  landscape,
  narrow,
  onOpenSettings,
  onSwitchChild,
  onOpenParent,
}: ProfileTabProps) {
  const displayName = childName.trim() || 'Öğrenci';
  const initial = Array.from(displayName)[0]?.toLocaleUpperCase('tr-TR') ?? '?';

  const childCard = (
    <Card style={[styles.card, narrow ? styles.cardNarrow : null]}>
      <View style={styles.childRow}>
        <View
          style={styles.avatar}
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
        >
          <Text style={styles.avatarText}>{initial}</Text>
        </View>
        <View style={styles.childIdentity}>
          <Text style={styles.childName} numberOfLines={1} ellipsizeMode="tail">
            {displayName}
          </Text>
          <Badge label={`${grade}. sınıf`} tone="accent" />
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Çocuk değiştir, veli onayı gerekir"
          onPress={onSwitchChild}
          hitSlop={4}
          style={({ pressed }) => [styles.switchBtn, pressed ? styles.switchBtnPressed : null]}
        >
          <Text style={styles.switchBtnText}>Değiştir</Text>
        </Pressable>
      </View>

      <View style={styles.pillsRow}>
        <View
          style={[styles.pill, styles.pillWarm]}
          accessible
          accessibilityLabel={`${streakDays} gün seri`}
        >
          <Text style={[styles.pillText, styles.pillTextWarm]}>🔥 {streakDays} gün seri</Text>
        </View>
        <View
          style={[styles.pill, styles.pillPrimary]}
          accessible
          accessibilityLabel={`${totalStars} yıldız`}
        >
          <Text style={[styles.pillText, styles.pillTextPrimary]}>⭐ {totalStars} yıldız</Text>
        </View>
        <View
          style={[styles.pill, styles.pillAccent]}
          accessible
          accessibilityLabel={`${currentStop}. durak`}
        >
          <Text style={[styles.pillText, styles.pillTextAccent]}>📍 {currentStop}. durak</Text>
        </View>
      </View>
    </Card>
  );

  const strengthsCard = (
    <Card style={[styles.card, narrow ? styles.cardNarrow : null]}>
      <Text accessibilityRole="header" style={styles.sectionTitle}>
        Güçlerim
      </Text>

      <View style={styles.strengthList}>
        {summary.cards.map((card, index) => {
          const text = strengthText(card.stars);
          return (
            <View
              key={card.category}
              accessible
              accessibilityLabel={`${card.shortLabel}, ${card.stars} yıldız, ${text}`}
              style={[styles.strengthRow, index > 0 ? styles.strengthRowBorder : null]}
            >
              <View style={styles.strengthTop}>
                <Text style={styles.strengthName} numberOfLines={1} ellipsizeMode="tail">
                  {card.shortLabel}
                </Text>
                <View
                  style={styles.starsRow}
                  accessibilityElementsHidden
                  importantForAccessibility="no-hide-descendants"
                >
                  {STAR_SLOTS.map((slot) => (
                    <StarIcon key={slot} size={18} filled={slot <= card.stars} />
                  ))}
                </View>
              </View>
              <Text style={styles.strengthCaption}>{text}</Text>
            </View>
          );
        })}
      </View>
    </Card>
  );

  const parentCard = (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Gelişim raporu, Haftalık grafik ve beceri analizi, veli onayı gerekir"
      onPress={onOpenParent}
      style={({ pressed }) => [
        styles.parentCard,
        narrow ? styles.cardNarrow : null,
        pressed ? styles.parentCardPressed : null,
      ]}
    >
      <View style={styles.parentTop}>
        <View
          style={styles.parentIconBox}
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
        >
          <LockShieldIcon size={24} color={C.primary} />
        </View>
        <View style={styles.parentTextWrap}>
          <Text style={styles.parentTitle}>Gelişim raporu</Text>
          <Text style={styles.parentSub}>Haftalık grafik ve beceri analizi</Text>
        </View>
      </View>

      <View style={styles.parentPill}>
        <Text style={styles.parentPillText}>Veli onayı ile aç</Text>
      </View>
    </Pressable>
  );

  return (
    <View style={styles.root}>
      <View style={styles.headerRow}>
        <Text accessibilityRole="header" style={styles.headerTitle}>
          Profil
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Ayarlar"
          onPress={onOpenSettings}
          hitSlop={6}
          style={({ pressed }) => [styles.settingsBtn, pressed ? styles.settingsBtnPressed : null]}
        >
          <Text
            style={styles.settingsIcon}
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
          >
            ⚙️
          </Text>
        </Pressable>
      </View>

      {landscape ? (
        <View style={styles.bodyLandscape}>
          <View style={[styles.column, styles.colHalf]}>
            {childCard}
            {parentCard}
          </View>
          <View style={[styles.column, styles.colHalf]}>{strengthsCard}</View>
        </View>
      ) : (
        <View style={styles.column}>
          {childCard}
          {strengthsCard}
          {parentCard}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    width: '100%',
    gap: S.md,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: S.sm,
  },
  headerTitle: {
    ...T.title,
  },
  settingsBtn: {
    width: 44,
    height: 44,
    borderRadius: R.pill,
    backgroundColor: C.card,
    borderWidth: 2,
    borderColor: C.border,
    alignItems: 'center',
    justifyContent: 'center',
    ...SHADOW.card,
  },
  settingsBtnPressed: {
    backgroundColor: C.primarySoft,
    borderColor: C.primary,
    transform: [{ scale: 0.95 }],
  },
  settingsIcon: {
    fontSize: 20,
    lineHeight: 24,
  },
  bodyLandscape: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: S.lg,
  },
  column: {
    width: '100%',
    gap: S.md,
  },
  colHalf: {
    flex: 1,
    flexBasis: 0,
    minWidth: 0,
  },
  card: {
    gap: S.md,
  },
  cardNarrow: {
    padding: S.md,
  },
  childRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: S.md,
  },
  avatar: {
    width: 60,
    height: 60,
    borderRadius: R.pill,
    backgroundColor: C.primary,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  avatarText: {
    color: C.primaryText,
    fontSize: 26,
    fontWeight: '800',
  },
  childIdentity: {
    flex: 1,
    minWidth: 0,
    alignItems: 'flex-start',
    gap: S.xs,
  },
  childName: {
    ...T.title,
    maxWidth: '100%',
  },
  switchBtn: {
    minHeight: 44,
    paddingHorizontal: S.md,
    paddingVertical: S.xs + 2,
    borderRadius: R.pill,
    backgroundColor: C.primarySoft,
    borderWidth: 1.5,
    borderColor: C.primary,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  switchBtnPressed: {
    opacity: 0.78,
    transform: [{ scale: 0.97 }],
  },
  switchBtnText: {
    fontSize: 14,
    lineHeight: 18,
    fontWeight: '700',
    color: C.primary,
  },
  pillsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: S.xs + 2,
  },
  pill: {
    paddingHorizontal: S.sm + 2,
    paddingVertical: S.xs,
    borderRadius: R.pill,
  },
  pillWarm: {
    backgroundColor: C.warmSoft,
  },
  pillPrimary: {
    backgroundColor: C.primarySoft,
  },
  pillAccent: {
    backgroundColor: C.accentSoft,
  },
  pillText: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  pillTextWarm: {
    color: C.warmText,
  },
  pillTextPrimary: {
    color: C.primary,
  },
  pillTextAccent: {
    color: C.accent,
  },
  sectionTitle: {
    ...T.heading,
  },
  strengthList: {
    gap: 0,
  },
  strengthRow: {
    paddingVertical: S.sm,
    gap: 2,
  },
  strengthRowBorder: {
    borderTopWidth: 1,
    borderTopColor: C.border,
  },
  strengthTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: S.sm,
  },
  strengthName: {
    ...T.label,
    flex: 1,
    minWidth: 0,
  },
  starsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    flexShrink: 0,
  },
  strengthCaption: {
    ...T.caption,
  },
  parentCard: {
    backgroundColor: C.primarySoft,
    borderColor: C.primary,
    borderWidth: 2,
    borderBottomWidth: 5,
    borderRadius: R.xl,
    padding: S.lg,
    gap: S.md,
    ...SHADOW.card,
  },
  parentCardPressed: {
    borderBottomWidth: 3,
    transform: [{ scale: 0.98 }, { translateY: 1 }],
  },
  parentTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: S.md,
  },
  parentIconBox: {
    width: 46,
    height: 46,
    borderRadius: R.md,
    backgroundColor: C.card,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  parentTextWrap: {
    flex: 1,
    minWidth: 0,
    gap: 4,
  },
  parentTitle: {
    ...T.heading,
    color: C.text,
  },
  parentSub: {
    ...T.caption,
    color: C.muted,
  },
  parentPill: {
    alignSelf: 'flex-start',
    backgroundColor: C.primary,
    borderRadius: R.pill,
    paddingHorizontal: S.md,
    paddingVertical: S.xs + 2,
  },
  parentPillText: {
    color: C.primaryText,
    fontSize: 14,
    lineHeight: 19,
    fontWeight: '800',
  },
});
