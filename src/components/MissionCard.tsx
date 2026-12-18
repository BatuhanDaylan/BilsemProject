import { Image } from 'expo-image';
import { StyleSheet, Text, View } from 'react-native';

import { istanbulDayKey } from '@/core/dailyGoal';
import { missionForDay, missionProgress, missionText, type MissionCounts } from '@/core/missions';

import { C, R, S, T } from './theme';
import { Card } from './ui';

export type MissionCardProps = {
  now: Date;
  missionCounts: MissionCounts | null;
  compact?: boolean;
};

const SEGMENT_EMPTY = '#E5E7EB';

export function MissionCard({ now, missionCounts, compact = false }: MissionCardProps) {
  const day = istanbulDayKey(now);
  const mission = missionForDay(day);
  const { current, target, done } = missionProgress(mission, missionCounts, day);
  const text = missionText(mission);
  const segmentCount = Math.max(1, target);
  const segments = Array.from({ length: segmentCount }, (_, i) => i);

  const a11yLabel = done
    ? 'Günlük hedef tamamlandı'
    : `Günlük hedef: ${text}, ${current}/${target}`;

  return (
    <Card style={[styles.card, compact ? styles.cardCompact : null, done ? styles.cardDone : null]}>
      <View
        accessible
        accessibilityLabel={a11yLabel}
        style={[styles.row, compact ? styles.rowCompact : null]}
      >
        <Image
          source={require('@/assets/images/maskot.png')}
          contentFit="contain"
          accessible={false}
          style={styles.mascot}
        />

        <View
          style={styles.body}
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
        >
          <View style={styles.topRow}>
            <Text
              style={[
                styles.title,
                compact ? styles.titleCompact : null,
                done ? styles.titleDone : null,
              ]}
            >
              ✨ Günlük hedef
            </Text>
            <Text style={[styles.count, done ? styles.countDone : null]}>
              {`${current}/${target}`}
            </Text>
          </View>

          <View style={styles.segmentsRow}>
            {segments.map((idx) => (
              <View
                key={idx}
                style={[styles.segment, idx < current ? styles.segmentFilled : null]}
              />
            ))}
          </View>

          <Text style={[styles.subtitle, done ? styles.subtitleDone : null]}>
            {done ? 'Bugünkü hedef tamamlandı ✓' : text}
          </Text>
        </View>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    width: '100%',
    maxWidth: 600,
    alignSelf: 'center',
    borderRadius: R.lg,
    padding: S.md,
    gap: 0,
  },
  cardCompact: {
    padding: S.sm + 2,
  },
  cardDone: {
    borderColor: C.success,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: S.sm + 2,
  },
  rowCompact: {
    gap: S.sm,
  },
  mascot: {
    width: 56,
    height: 56,
    flexShrink: 0,
  },
  body: {
    flex: 1,
    minWidth: 0,
    gap: S.xs,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: S.xs,
  },
  title: {
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '800',
    color: C.text,
    flexShrink: 1,
  },
  titleCompact: {
    fontSize: 15,
    lineHeight: 20,
  },
  titleDone: {
    color: C.success,
  },
  count: {
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '800',
    color: C.primary,
    fontVariant: ['tabular-nums'],
    flexShrink: 0,
  },
  countDone: {
    color: C.success,
  },
  segmentsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  segment: {
    flex: 1,
    height: 10,
    borderRadius: R.pill,
    backgroundColor: SEGMENT_EMPTY,
  },
  segmentFilled: {
    backgroundColor: C.primary,
  },
  subtitle: {
    ...T.caption,
    fontWeight: '600',
    color: C.muted,
  },
  subtitleDone: {
    color: C.success,
    fontWeight: '700',
  },
});
