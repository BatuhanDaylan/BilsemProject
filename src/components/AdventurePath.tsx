import { useEffect, useState, type ReactNode } from 'react';
import {
  Animated,
  Easing,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  type LayoutChangeEvent,
} from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { STOP_COUNT, type AdventureState } from '@/core/adventure';

import { LockShieldIcon, StarIcon } from './HomeIcons';
import { C, R, S, SHADOW, T } from './theme';
import { useReduceMotion } from './useReduceMotion';

export type AdventurePathProps = {
  adventure: AdventureState;
  onOpenStop: (n: number) => void;
  /** Harita kabının en üstüne oturan kart (ör. Günlük hedef). */
  header?: ReactNode;
};

const USE_NATIVE_DRIVER = Platform.OS !== 'web';
const ZIGZAG = [0, 0.5, 1, 0.5] as const;
const DECOR_EMOJIS = ['🌳', '🌼', '🍄', '⭐', '🪨'] as const;
const STOPS = Array.from({ length: STOP_COUNT }, (_, i) => i + 1);

const PASSED_SIZE = 52;
const CURRENT_SIZE = 62;
const CURRENT_RING_SIZE = 74;
const NODE_BOX_W = 86;
const ROW_HEIGHT = 92;
const TOP_PAD = 48;
const BOTTOM_PAD = 70;
const TOTAL_HEIGHT = TOP_PAD + (STOP_COUNT - 1) * ROW_HEIGHT + BOTTOM_PAD;

export function AdventurePath({ adventure, onOpenStop, header }: AdventurePathProps) {
  const reduceMotion = useReduceMotion();
  const [pathWidth, setPathWidth] = useState(320);
  const [pulse] = useState(() => new Animated.Value(1));

  useEffect(() => {
    if (reduceMotion) {
      pulse.setValue(1);
      return;
    }
    pulse.setValue(1);
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1.06,
          duration: 750,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(pulse, {
          toValue: 1,
          duration: 750,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ]),
    );
    loop.start();
    return () => {
      loop.stop();
      pulse.setValue(1);
    };
  }, [pulse, reduceMotion]);

  const handleLayout = (e: LayoutChangeEvent) => {
    const w = Math.round(e.nativeEvent.layout.width);
    if (w > 0 && w !== pathWidth) setPathWidth(w);
  };

  const midX = pathWidth / 2;
  const swing = Math.max(0, Math.min((pathWidth - 104) / 2, 108));
  const points = STOPS.map((n) => {
    const t = ZIGZAG[(n - 1) % ZIGZAG.length];
    return {
      n,
      t,
      cx: midX + (t - 0.5) * 2 * swing,
      cy: TOP_PAD + (n - 1) * ROW_HEIGHT,
    };
  });

  const reached = adventure.reached;

  return (
    <View style={styles.mapCard}>
      {header ? (
        <View style={styles.headerSlot}>{header}</View>
      ) : (
        <View style={styles.headerRow}>
          <Text accessibilityRole="header" style={styles.heading}>
            Macera yolu
          </Text>
        </View>
      )}

      <View style={[styles.canvas, { height: TOTAL_HEIGHT }]} onLayout={handleLayout}>
        <View
          style={styles.pathSvg}
          pointerEvents="none"
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
        >
          <Svg width={pathWidth} height={TOTAL_HEIGHT}>
            {points.slice(0, -1).map((from, idx) => {
              const to = points[idx + 1];
              const midY = (from.cy + to.cy) / 2;
              const d = `M ${from.cx} ${from.cy} C ${from.cx} ${midY}, ${to.cx} ${midY}, ${to.cx} ${to.cy}`;
              const passedSegment = from.n < reached;
              return (
                <Path
                  key={`seg-${from.n}`}
                  d={d}
                  stroke={passedSegment ? C.primary : C.borderStrong}
                  strokeOpacity={passedSegment ? 0.5 : 0.9}
                  strokeWidth={3.5}
                  strokeDasharray="6 7"
                  strokeLinecap="round"
                  fill="none"
                />
              );
            })}
          </Svg>
        </View>

        {points.map((p) => {
          if (p.t === 0.5) return null;
          const emoji = DECOR_EMOJIS[Math.floor((p.n - 1) / 2) % DECOR_EMOJIS.length];
          const decorX =
            p.t === 0
              ? Math.min(pathWidth - 22, midX + swing + 6)
              : Math.max(22, midX - swing - 6);
          return (
            <View
              key={`decor-${p.n}`}
              pointerEvents="none"
              accessibilityElementsHidden
              importantForAccessibility="no-hide-descendants"
              style={[styles.decorWrap, { left: decorX - 13, top: p.cy - 13 }]}
            >
              <Text style={styles.decorEmoji}>{emoji}</Text>
            </View>
          );
        })}

        {points.map(({ n, cx, cy }) => {
          if (n < reached) {
            const earned = adventure.stars[n] ?? 0;
            return (
              <Pressable
                key={n}
                accessibilityRole="button"
                accessibilityLabel={`${n}. durak, ${earned} yıldız`}
                onPress={() => onOpenStop(n)}
                style={({ pressed }) => [
                  styles.nodeWrap,
                  { left: cx - NODE_BOX_W / 2, top: cy - PASSED_SIZE / 2 },
                  pressed ? styles.nodePressed : null,
                ]}
              >
                <View
                  style={styles.passedCircle}
                  accessibilityElementsHidden
                  importantForAccessibility="no-hide-descendants"
                >
                  <Text style={styles.passedNumber}>{n}</Text>
                </View>
                <View
                  style={styles.starsRow}
                  accessibilityElementsHidden
                  importantForAccessibility="no-hide-descendants"
                >
                  {[0, 1, 2].map((i) => (
                    <View key={i} style={i === 1 ? styles.starMid : null}>
                      <StarIcon size={12} filled={i < earned} />
                    </View>
                  ))}
                </View>
              </Pressable>
            );
          }

          if (n === reached) {
            const hasStars = n in adventure.stars;
            const earned = adventure.stars[n] ?? 0;
            return (
              <Animated.View
                key={n}
                style={[
                  styles.nodeWrap,
                  {
                    left: cx - NODE_BOX_W / 2,
                    top: cy - CURRENT_RING_SIZE / 2,
                    transform: [{ scale: pulse }],
                  },
                ]}
              >
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`${n}. durak, başla`}
                  onPress={() => onOpenStop(n)}
                  style={({ pressed }) => [
                    styles.currentPress,
                    pressed ? styles.nodePressed : null,
                  ]}
                >
                  <View
                    style={styles.currentRing}
                    accessibilityElementsHidden
                    importantForAccessibility="no-hide-descendants"
                  >
                    <View style={styles.currentCircle}>
                      <Text style={styles.currentNumber}>{n}</Text>
                    </View>
                  </View>
                  <View
                    style={styles.startPill}
                    accessibilityElementsHidden
                    importantForAccessibility="no-hide-descendants"
                  >
                    <Text style={styles.startPillText}>Başla</Text>
                  </View>
                  {hasStars ? (
                    <View
                      style={styles.starsRow}
                      accessibilityElementsHidden
                      importantForAccessibility="no-hide-descendants"
                    >
                      {[0, 1, 2].map((i) => (
                        <View key={i} style={i === 1 ? styles.starMid : null}>
                          <StarIcon size={12} filled={i < earned} />
                        </View>
                      ))}
                    </View>
                  ) : null}
                </Pressable>
              </Animated.View>
            );
          }

          return (
            <View
              key={n}
              accessible
              accessibilityLabel={`${n}. durak, kilitli`}
              style={[styles.nodeWrap, { left: cx - NODE_BOX_W / 2, top: cy - PASSED_SIZE / 2 }]}
            >
              <View
                style={styles.lockedCircle}
                accessibilityElementsHidden
                importantForAccessibility="no-hide-descendants"
              >
                <LockShieldIcon size={18} color={C.muted} />
              </View>
            </View>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  mapCard: {
    width: '100%',
    backgroundColor: C.successBg,
    borderRadius: R.lg,
    borderWidth: 1.5,
    borderColor: '#CBEBD9',
    paddingTop: S.md,
    overflow: 'hidden',
  },
  headerSlot: {
    width: '100%',
    paddingHorizontal: S.md,
  },
  headerRow: {
    paddingHorizontal: S.md,
  },
  heading: {
    ...T.heading,
    fontWeight: '800',
  },
  canvas: {
    width: '100%',
    position: 'relative',
  },
  pathSvg: {
    position: 'absolute',
    left: 0,
    top: 0,
  },
  decorWrap: {
    position: 'absolute',
    width: 26,
    height: 26,
    alignItems: 'center',
    justifyContent: 'center',
  },
  decorEmoji: {
    fontSize: 18,
    lineHeight: 22,
    opacity: 0.78,
  },
  nodeWrap: {
    position: 'absolute',
    width: NODE_BOX_W,
    alignItems: 'center',
  },
  nodePressed: {
    transform: [{ scale: 0.95 }],
  },
  passedCircle: {
    width: PASSED_SIZE,
    height: PASSED_SIZE,
    borderRadius: PASSED_SIZE / 2,
    backgroundColor: C.success,
    borderWidth: 2.5,
    borderBottomWidth: 4,
    borderColor: '#115A3A',
    alignItems: 'center',
    justifyContent: 'center',
    ...SHADOW.button,
  },
  passedNumber: {
    fontSize: 20,
    lineHeight: 24,
    fontWeight: '800',
    color: C.primaryText,
    fontVariant: ['tabular-nums'],
  },
  starsRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'center',
    gap: 2,
    marginTop: 4,
  },
  starMid: {
    marginBottom: 2,
  },
  currentPress: {
    alignItems: 'center',
  },
  currentRing: {
    width: CURRENT_RING_SIZE,
    height: CURRENT_RING_SIZE,
    borderRadius: CURRENT_RING_SIZE / 2,
    borderWidth: 3,
    borderColor: C.primary,
    backgroundColor: C.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  currentCircle: {
    width: CURRENT_SIZE,
    height: CURRENT_SIZE,
    borderRadius: CURRENT_SIZE / 2,
    backgroundColor: C.primary,
    borderWidth: 2.5,
    borderBottomWidth: 4,
    borderColor: C.primaryDark,
    alignItems: 'center',
    justifyContent: 'center',
    ...SHADOW.button,
  },
  currentNumber: {
    fontSize: 24,
    lineHeight: 28,
    fontWeight: '800',
    color: C.primaryText,
    fontVariant: ['tabular-nums'],
  },
  startPill: {
    marginTop: -8,
    backgroundColor: C.card,
    borderWidth: 1.5,
    borderColor: C.primary,
    borderRadius: R.pill,
    paddingHorizontal: S.sm,
    paddingVertical: 2,
    ...SHADOW.card,
  },
  startPillText: {
    fontSize: 11,
    lineHeight: 14,
    fontWeight: '800',
    color: C.primary,
  },
  lockedCircle: {
    width: PASSED_SIZE,
    height: PASSED_SIZE,
    borderRadius: PASSED_SIZE / 2,
    backgroundColor: C.surface,
    borderWidth: 2,
    borderBottomWidth: 3.5,
    borderColor: C.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
