import { Image } from 'expo-image';
import { useEffect, useState } from 'react';
import { Animated, Easing, Platform, StyleSheet, Text, View } from 'react-native';

import { DAILY_GOAL, goalView } from '@/core/dailyGoal';

import { StarIcon } from './HomeIcons';
import { C, R, S, T } from './theme';
import { Badge, Card } from './ui';
import { useReduceMotion } from './useReduceMotion';

export type DailyGoalCardProps = {
  count: number;
  /** Kutlamanın tekrar etmemesi için çocuk + gün anahtarı (ör. `childId:2026-12-16`). */
  celebrationKey: string;
  compact?: boolean;
};

const USE_NATIVE_DRIVER = Platform.OS !== 'web';

const BURST_STARS = [
  { key: 'tl', x: -46, y: -44, size: 18, rotate: '-24deg' },
  { key: 'tc', x: 0, y: -56, size: 20, rotate: '12deg' },
  { key: 'tr', x: 46, y: -42, size: 18, rotate: '28deg' },
  { key: 'ml', x: -52, y: 6, size: 15, rotate: '-34deg' },
  { key: 'mr', x: 52, y: 8, size: 16, rotate: '32deg' },
  { key: 'bl', x: -24, y: 40, size: 14, rotate: '-18deg' },
] as const;

/** Bu oturumda kutlaması gösterilen çocuk+gün anahtarları: sekme değişip kart yeniden açılınca tekrar oynamaz. */
const celebratedKeys = new Set<string>();

export function DailyGoalCard({
  count,
  celebrationKey,
  compact = false,
}: DailyGoalCardProps) {
  const reduceMotion = useReduceMotion();
  const safeCount = Math.max(0, count);
  const view = goalView(safeCount);
  const targetRatio = view.filled / DAILY_GOAL;
  const title = view.done ? 'Günlük hedef tamamlandı ✓' : 'Günlük hedef';
  const titleA11y = view.done ? 'Günlük hedef tamamlandı' : 'Günlük hedef';

  const [burstAnim] = useState(() => new Animated.Value(0));
  const [bubbleScale] = useState(() => new Animated.Value(1));
  const [bubbleOpacity] = useState(() => new Animated.Value(1));
  // Kart her açıldığında çubuk boştan dolarak akar.
  const [progressAnim] = useState(() => new Animated.Value(0));

  // Konuşma balonu: açılışta ve başlık değişince yaylı pop.
  useEffect(() => {
    if (reduceMotion) {
      bubbleScale.setValue(1);
      bubbleOpacity.setValue(1);
      return;
    }
    bubbleScale.setValue(0.85);
    bubbleOpacity.setValue(0);
    const anim = Animated.parallel([
      Animated.spring(bubbleScale, {
        toValue: 1,
        bounciness: 10,
        speed: 14,
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
      Animated.timing(bubbleOpacity, {
        toValue: 1,
        duration: 220,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
    ]);
    anim.start();
    return () => {
      anim.stop();
    };
  }, [bubbleOpacity, bubbleScale, reduceMotion, title]);

  // İlerleme çubuğu: yeni doluluk oranına akar (genişlik animasyonu native sürücüde desteklenmez).
  useEffect(() => {
    if (reduceMotion) {
      progressAnim.setValue(targetRatio);
      return;
    }
    const anim = Animated.timing(progressAnim, {
      toValue: targetRatio,
      duration: 600,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    });
    anim.start();
    return () => {
      anim.stop();
    };
  }, [progressAnim, reduceMotion, targetRatio]);

  // Kutlama: hedef dolunca (veya kart dolu açılınca) bir kez yıldız saçılması (maskot sabit).
  useEffect(() => {
    if (!view.done) {
      burstAnim.setValue(0);
      return;
    }
    if (reduceMotion) {
      celebratedKeys.add(celebrationKey);
      burstAnim.setValue(0);
      return;
    }
    if (celebratedKeys.has(celebrationKey)) return;
    celebratedKeys.add(celebrationKey);

    burstAnim.setValue(0);
    const anim = Animated.parallel([
      Animated.timing(burstAnim, {
        toValue: 1,
        duration: 700,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
    ]);
    anim.start();
    return () => {
      anim.stop();
    };
  }, [burstAnim, celebrationKey, reduceMotion, view.done]);

  const fillWidth = progressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0%', '100%'],
    extrapolate: 'clamp',
  });

  const starOpacity = burstAnim.interpolate({
    inputRange: [0, 0.15, 0.65, 1],
    outputRange: [0, 1, 0.85, 0],
    extrapolate: 'clamp',
  });

  const starScale = burstAnim.interpolate({
    inputRange: [0, 0.2, 1],
    outputRange: [0.3, 1.15, 0.5],
    extrapolate: 'clamp',
  });

  return (
    <Card style={[styles.card, compact ? styles.cardCompact : null]}>
      <View
        style={styles.badgeWrap}
        accessible
        accessibilityRole="header"
        accessibilityLabel="Günlük hedef"
      >
        <Badge label="Günlük hedef" tone="primary" />
      </View>

      <View style={[styles.mascotRow, compact ? styles.mascotRowCompact : null]}>
        <View style={[styles.mascotStage, compact ? styles.mascotStageCompact : null]}>
          <View
            style={styles.burstLayer}
            pointerEvents="none"
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
          >
            {BURST_STARS.map((star) => (
              <Animated.View
                key={star.key}
                style={[
                  styles.burstStar,
                  {
                    opacity: starOpacity,
                    transform: [
                      {
                        translateX: burstAnim.interpolate({
                          inputRange: [0, 1],
                          outputRange: [0, star.x],
                          extrapolate: 'clamp',
                        }),
                      },
                      {
                        translateY: burstAnim.interpolate({
                          inputRange: [0, 1],
                          outputRange: [0, star.y],
                          extrapolate: 'clamp',
                        }),
                      },
                      { scale: starScale },
                      {
                        rotate: burstAnim.interpolate({
                          inputRange: [0, 1],
                          outputRange: ['0deg', star.rotate],
                          extrapolate: 'clamp',
                        }),
                      },
                    ],
                  },
                ]}
              >
                <StarIcon size={star.size} filled />
              </Animated.View>
            ))}
          </View>

          <Image
            source={require('@/assets/images/maskot.png')}
            contentFit="contain"
            accessible
            accessibilityLabel="Bilsem maskotu"
            style={[styles.mascot, compact ? styles.mascotCompact : null]}
          />
        </View>

        <Animated.View
          style={[
            styles.bubbleWrap,
            { opacity: bubbleOpacity, transform: [{ scale: bubbleScale }] },
          ]}
        >
          <View style={[styles.bubble, compact ? styles.bubbleCompact : null]}>
            <Text
              accessibilityLabel={titleA11y}
              style={[styles.bubbleText, compact ? styles.bubbleTextCompact : null]}
            >
              {title}
            </Text>
          </View>
          <View
            style={styles.bubbleTail}
            pointerEvents="none"
            accessibilityElementsHidden
            importantForAccessibility="no"
          />
        </Animated.View>
      </View>

      <View
        accessible
        accessibilityRole="progressbar"
        accessibilityLabel={`Bugün ${safeCount} soru çözüldü, hedef ${DAILY_GOAL} soru`}
        accessibilityValue={{ min: 0, max: DAILY_GOAL, now: view.filled }}
        style={styles.progressRow}
      >
        <View style={styles.progressTrack}>
          <Animated.View
            style={[
              styles.progressFill,
              view.done ? styles.progressFillDone : null,
              { width: fillWidth },
            ]}
          >
            <View style={styles.progressShine} pointerEvents="none" />
          </Animated.View>
        </View>
        <Text
          style={[styles.progressLabel, view.done ? styles.progressLabelDone : null]}
          accessibilityElementsHidden
          importantForAccessibility="no"
        >
          {view.filled}/{DAILY_GOAL}
        </Text>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    width: '100%',
    maxWidth: 600,
    alignSelf: 'center',
    gap: S.md + 4,
  },
  cardCompact: {
    padding: S.md,
    gap: S.md,
  },
  badgeWrap: {
    alignItems: 'flex-start',
  },
  mascotRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: S.sm,
  },
  mascotRowCompact: {
    gap: S.xs,
  },
  mascotStage: {
    width: 120,
    height: 120,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
    overflow: 'visible',
  },
  mascotStageCompact: {
    width: 92,
    height: 92,
  },
  burstLayer: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'visible',
  },
  burstStar: {
    position: 'absolute',
  },
  mascot: {
    width: 120,
    height: 120,
  },
  mascotCompact: {
    width: 92,
    height: 92,
  },
  bubbleWrap: {
    flex: 1,
    minWidth: 0,
    paddingLeft: 8,
    justifyContent: 'center',
  },
  bubble: {
    backgroundColor: C.card,
    borderWidth: 2.5,
    borderColor: C.border,
    borderRadius: R.lg,
    paddingHorizontal: S.md,
    paddingVertical: S.sm + 4,
  },
  bubbleCompact: {
    paddingHorizontal: 12,
    paddingVertical: S.sm,
  },
  bubbleTail: {
    position: 'absolute',
    left: 2,
    top: '50%',
    marginTop: -7,
    width: 14,
    height: 14,
    backgroundColor: C.card,
    borderLeftWidth: 2.5,
    borderBottomWidth: 2.5,
    borderBottomLeftRadius: 3,
    borderColor: C.border,
    transform: [{ rotate: '45deg' }],
  },
  bubbleText: {
    ...T.heading,
    color: C.text,
  },
  bubbleTextCompact: {
    fontSize: 17,
    lineHeight: 23,
  },
  progressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: S.sm,
  },
  progressTrack: {
    flex: 1,
    height: 18,
    borderRadius: R.pill,
    backgroundColor: C.primarySoft,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: R.pill,
    backgroundColor: C.primary,
    overflow: 'hidden',
  },
  progressFillDone: {
    backgroundColor: C.success,
  },
  progressShine: {
    height: 5,
    marginHorizontal: 6,
    marginTop: 3,
    borderRadius: R.pill,
    backgroundColor: 'rgba(255, 255, 255, 0.28)',
  },
  progressLabel: {
    fontSize: 16,
    lineHeight: 20,
    fontWeight: '800',
    color: C.primary,
    fontVariant: ['tabular-nums'],
    flexShrink: 0,
  },
  progressLabelDone: {
    color: C.success,
  },
});
