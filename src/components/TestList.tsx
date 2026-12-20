import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { isUnlocked, UNLOCK_STARS, type TestResults, type TopicTest } from '@/core/topicTests';

import { LockShieldIcon, PlayIcon, StarIcon } from './HomeIcons';
import { C, R, S, SHADOW } from './theme';

const STAR_SLOTS = [1, 2, 3] as const;

/**
 * Konunun numaralı testleri (DECISIONS #8): sırayla açılır (önceki ≥ UNLOCK_STARS yıldız). Sıradaki çözülmemiş açık
 * test öne çıkar ("Başla"); çözülenler yıldızıyla, kilitliler kilitle görünür.
 */
export function TestList({ tests, results }: { tests: readonly TopicTest[]; results: TestResults }) {
  const current = tests.findIndex((t, i) => isUnlocked(tests, i, results) && !results[t.id]);
  return (
    <View style={styles.list}>
      {tests.map((t, i) => {
        const open = isUnlocked(tests, i, results);
        const r = results[t.id];
        const isCurrent = i === current;
        const label = !open
          ? `Test ${t.number}, kilitli. Açmak için önceki testten en az ${UNLOCK_STARS} yıldız al`
          : r
            ? `Test ${t.number}, ${r.bestStars} / 3 yıldız, ${r.bestCorrect} / 10 doğru. Yeniden çöz`
            : `Test ${t.number}, başla`;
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
              isCurrent ? styles.rowCurrent : null,
              !open ? styles.rowLocked : null,
              pressed ? styles.rowPressed : null,
            ]}
          >
            <View style={[styles.badge, isCurrent ? styles.badgeCurrent : null, !open ? styles.badgeLocked : null]}>
              <Text style={[styles.badgeText, isCurrent ? styles.badgeTextCurrent : null]}>{t.number}</Text>
            </View>
            <Text style={[styles.title, !open ? styles.titleLocked : null]}>Test {t.number}</Text>
            <View style={styles.end} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
              {!open ? (
                <LockShieldIcon size={22} color={C.muted} />
              ) : r ? (
                <View style={styles.stars}>
                  {STAR_SLOTS.map((slot) => (
                    <StarIcon key={slot} size={18} filled={slot <= r.bestStars} />
                  ))}
                </View>
              ) : (
                <View style={styles.start}>
                  <PlayIcon size={14} color={C.primaryText} />
                  <Text style={styles.startText}>Başla</Text>
                </View>
              )}
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: S.sm },
  row: {
    minHeight: 60,
    flexDirection: 'row',
    alignItems: 'center',
    gap: S.sm,
    paddingVertical: S.sm,
    paddingHorizontal: S.md,
    backgroundColor: C.card,
    borderRadius: R.lg,
    borderWidth: 2,
    borderBottomWidth: 4,
    borderColor: C.border,
    ...SHADOW.card,
  },
  rowCurrent: { borderColor: C.primary, backgroundColor: C.primarySoft },
  rowLocked: { backgroundColor: C.surface, shadowOpacity: 0, elevation: 0 },
  rowPressed: { transform: [{ scale: 0.98 }] },
  badge: {
    width: 36,
    height: 36,
    borderRadius: R.pill,
    backgroundColor: C.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeCurrent: { backgroundColor: C.primary },
  badgeLocked: { backgroundColor: C.border },
  badgeText: { fontSize: 16, fontWeight: '800', color: C.primary, fontVariant: ['tabular-nums'] },
  badgeTextCurrent: { color: C.primaryText },
  title: { flex: 1, fontSize: 17, fontWeight: '800', color: C.text },
  titleLocked: { color: C.muted },
  end: { minWidth: 72, alignItems: 'flex-end' },
  stars: { flexDirection: 'row', gap: 2 },
  start: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: C.primary,
    borderRadius: R.pill,
    paddingVertical: 6,
    paddingHorizontal: 12,
  },
  startText: { color: C.primaryText, fontSize: 15, fontWeight: '800' },
});
