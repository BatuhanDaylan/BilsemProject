import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { isUnlocked, UNLOCK_STARS, type TestResults, type TopicTest } from '@/core/topicTests';

import { LockShieldIcon, PlayIcon, StarIcon } from './HomeIcons';
import { C, R, S, SHADOW } from './theme';

const STAR_SLOTS = [1, 2, 3] as const;

function levelLabel(difficulty: number): string {
  if (difficulty <= 2) return 'Kolay';
  if (difficulty < 4) return 'Orta';
  return 'Zor';
}

function CheckBadgeIcon({ size = 16 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M5 12.5l4.5 4.5L19 7.5" stroke={C.primaryText} strokeWidth={3.2} fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

/**
 * Konunun numaralı testleri (DECISIONS #8): sırayla açılır (önceki ≥ UNLOCK_STARS yıldız). Sıradaki geçilmemiş açık
 * test öne çıkar ("Başla" / denendiyse "Devam"); geçilenler yeşil tik + yıldızla, kilitliler sade görünür.
 * Renkler konunun kategorisinden (Konular sekmesindeki kartlarla aynı).
 */
export function TestList({
  tests,
  results,
  theme,
}: {
  tests: readonly TopicTest[];
  results: TestResults;
  theme: { bg: string; border: string };
}) {
  const passed = (t: TopicTest) => (results[t.id]?.bestStars ?? 0) >= UNLOCK_STARS;
  const current = tests.findIndex((t, i) => isUnlocked(tests, i, results) && !passed(t));
  const passedCount = tests.filter(passed).length;

  return (
    <View style={styles.wrap}>
      <View style={styles.header}>
        <Text accessibilityRole="header" style={styles.heading}>
          Testler
        </Text>
        <Text style={styles.headerCount}>
          {passedCount} / {tests.length} geçildi
        </Text>
      </View>

      <View style={styles.list}>
        {tests.map((t, i) => {
          const open = isUnlocked(tests, i, results);
          const r = results[t.id];
          const done = passed(t);
          const isCurrent = i === current;
          const level = levelLabel(t.difficulty);
          const label = !open
            ? `Test ${t.number}, ${level}, kilitli. Açmak için önceki testten en az ${UNLOCK_STARS} yıldız al`
            : r
              ? `Test ${t.number}, ${level}, ${r.bestStars} / 3 yıldız, ${r.bestCorrect} / 10 doğru. ${done ? 'Yeniden çöz' : 'Devam et'}`
              : `Test ${t.number}, ${level}, başla`;
          return (
            <Pressable
              key={t.id}
              accessibilityRole="button"
              accessibilityLabel={label}
              accessibilityState={{ disabled: !open }}
              disabled={!open}
              onPress={() => router.push({ pathname: '/study', params: { test: t.id } })}
              style={({ pressed }) => [
                styles.row,
                open ? { backgroundColor: theme.bg, borderColor: theme.border } : styles.rowLocked,
                isCurrent ? styles.rowCurrent : null,
                pressed ? styles.rowPressed : null,
              ]}
            >
              <View
                style={[
                  styles.badge,
                  done ? styles.badgeDone : null,
                  isCurrent ? styles.badgeCurrent : null,
                  !open ? styles.badgeLocked : null,
                ]}
                accessibilityElementsHidden
                importantForAccessibility="no-hide-descendants"
              >
                {done ? (
                  <CheckBadgeIcon size={18} />
                ) : (
                  <Text style={[styles.badgeText, isCurrent ? styles.badgeTextOn : null, !open ? styles.badgeTextLocked : null]}>
                    {t.number}
                  </Text>
                )}
              </View>

              <View style={styles.titleBlock}>
                <Text style={[styles.title, !open ? styles.textLocked : null]}>Test {t.number}</Text>
                <Text style={[styles.level, !open ? styles.textLocked : null]}>{level}</Text>
              </View>

              <View style={styles.end} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
                {!open ? (
                  <LockShieldIcon size={22} color={C.muted} />
                ) : isCurrent ? (
                  <View style={styles.start}>
                    <PlayIcon size={14} color={C.primaryText} />
                    <Text style={styles.startText}>{r ? 'Devam' : 'Başla'}</Text>
                  </View>
                ) : (
                  <View style={styles.stars}>
                    {STAR_SLOTS.map((slot) => (
                      <StarIcon key={slot} size={18} filled={slot <= (r?.bestStars ?? 0)} />
                    ))}
                  </View>
                )}
              </View>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: S.sm },
  header: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', paddingHorizontal: 2 },
  heading: { fontSize: 18, fontWeight: '800', color: C.text },
  headerCount: { fontSize: 14, fontWeight: '700', color: C.muted, fontVariant: ['tabular-nums'] },
  list: { gap: S.sm },
  row: {
    minHeight: 64,
    flexDirection: 'row',
    alignItems: 'center',
    gap: S.sm,
    paddingVertical: S.sm,
    paddingHorizontal: S.md,
    borderRadius: R.lg,
    borderWidth: 2,
    borderBottomWidth: 4,
    ...SHADOW.card,
  },
  rowCurrent: { borderColor: C.primary },
  rowLocked: {
    backgroundColor: C.card,
    borderColor: C.border,
    borderBottomWidth: 2,
    shadowOpacity: 0,
    elevation: 0,
  },
  rowPressed: { transform: [{ scale: 0.98 }] },
  badge: {
    width: 38,
    height: 38,
    borderRadius: R.pill,
    backgroundColor: C.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeDone: { backgroundColor: C.successBright },
  badgeCurrent: { backgroundColor: C.primary },
  badgeLocked: { backgroundColor: C.surface },
  badgeText: { fontSize: 16, fontWeight: '800', color: C.primary, fontVariant: ['tabular-nums'] },
  badgeTextOn: { color: C.primaryText },
  badgeTextLocked: { color: C.muted },
  titleBlock: { flex: 1, gap: 1 },
  title: { fontSize: 17, fontWeight: '800', color: C.text },
  level: { fontSize: 13, fontWeight: '700', color: C.muted },
  textLocked: { color: C.muted },
  end: { minWidth: 72, alignItems: 'flex-end' },
  stars: { flexDirection: 'row', gap: 2 },
  start: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: C.primary,
    borderRadius: R.pill,
    paddingVertical: 7,
    paddingHorizontal: 14,
  },
  startText: { color: C.primaryText, fontSize: 15, fontWeight: '800' },
});
