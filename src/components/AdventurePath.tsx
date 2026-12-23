import { useEffect, useState, type ReactNode } from 'react';
import {
  Animated,
  Easing,
  Image,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  type LayoutChangeEvent,
} from 'react-native';
import Svg, { Circle, Ellipse, G, Line, Path, Polygon, Rect } from 'react-native-svg';

import { STOP_COUNT, type AdventureState } from '@/core/adventure';

import { LockShieldIcon, StarIcon } from './HomeIcons';
import { C, FIGURE_COLORS, R, S, SHADOW, T } from './theme';
import { useReduceMotion } from './useReduceMotion';

export type AdventurePathProps = {
  adventure: AdventureState;
  onOpenStop: (n: number) => void;
  /** Harita kabının en üstüne oturan kart (ör. Günlük hedef). */
  header?: ReactNode;
};

/** Maskot değişirse yalnızca bu dosya (diğer ekranlarla ortak) değiştirilir. */
const MASCOT = require('@/assets/images/maskot.png');

type RegionKind = 'forest' | 'lake' | 'mountain' | 'desert' | 'sky';
type Region = { kind: RegionKind; name: string; bg: string; label: string };

/** Her bölge 6 durak; renkler temanın yumuşak zeminlerinden. */
const REGIONS: readonly Region[] = [
  { kind: 'forest', name: 'Çiçekli Orman', bg: C.successBg, label: C.success },
  { kind: 'lake', name: 'Mavi Göl', bg: C.accentSoft, label: C.accent },
  { kind: 'mountain', name: 'Karlı Dağlar', bg: C.primarySoft, label: C.primary },
  { kind: 'desert', name: 'Sıcak Çöl', bg: C.warmSoft, label: C.warmText },
  { kind: 'sky', name: 'Yıldız Şatosu', bg: '#E7E2FB', label: C.primaryDark },
];
const REGION_SIZE = Math.ceil(STOP_COUNT / REGIONS.length);
const regionOf = (n: number) => REGIONS[Math.min(REGIONS.length - 1, Math.floor((n - 1) / REGION_SIZE))];
const isRegionStart = (n: number) => (n - 1) % REGION_SIZE === 0;
const isTreasure = (n: number) => n % REGION_SIZE === 0 && n < STOP_COUNT;

const USE_NATIVE_DRIVER = Platform.OS !== 'web';
const ZIGZAG = [0, 0.5, 1, 0.5] as const;
const STOPS = Array.from({ length: STOP_COUNT }, (_, i) => i + 1);

const PASSED_SIZE = 54;
const CURRENT_SIZE = 64;
const CURRENT_RING_SIZE = 78;
const NODE_BOX_W = 88;
const ROW_HEIGHT = 100;
const TOP_PAD = 64;
const BOTTOM_PAD = 190;
const TOTAL_HEIGHT = TOP_PAD + (STOP_COUNT - 1) * ROW_HEIGHT + BOTTOM_PAD;
const MASCOT_SIZE = 84;

export function AdventurePath({ adventure, onOpenStop, header }: AdventurePathProps) {
  const reduceMotion = useReduceMotion();
  const [pathWidth, setPathWidth] = useState(360);
  const [pulse] = useState(() => new Animated.Value(0));

  useEffect(() => {
    pulse.setValue(0);
    if (reduceMotion) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: 800, easing: Easing.inOut(Easing.sin), useNativeDriver: USE_NATIVE_DRIVER }),
        Animated.timing(pulse, { toValue: 0, duration: 800, easing: Easing.inOut(Easing.sin), useNativeDriver: USE_NATIVE_DRIVER }),
      ]),
    );
    loop.start();
    return () => {
      loop.stop();
      pulse.setValue(0);
    };
  }, [pulse, reduceMotion]);

  const handleLayout = (e: LayoutChangeEvent) => {
    const w = Math.round(e.nativeEvent.layout.width);
    if (w > 0 && w !== pathWidth) setPathWidth(w);
  };

  const w = pathWidth;
  const midX = w / 2;
  const swing = Math.max(0, Math.min((w - 110) / 2, 112));
  const points = STOPS.map((n) => {
    const t = ZIGZAG[(n - 1) % ZIGZAG.length];
    return { n, t, cx: midX + (t - 0.5) * 2 * swing, cy: TOP_PAD + (n - 1) * ROW_HEIGHT };
  });
  const reached = adventure.reached;
  const current = points[reached - 1];
  // Maskot durağın hizasında, yolun boş tarafında: kenardaki durakta içeride, ortadakinde sonraki yolun ters yanında.
  const nextT = ZIGZAG[reached % ZIGZAG.length];
  const mascotRight = current.t === 0 || (current.t === 0.5 && nextT === 0);
  const mascotLeft = mascotRight ? current.cx + 56 : current.cx - 56 - MASCOT_SIZE;
  const nodeScale = pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.06] });
  const mascotLift = pulse.interpolate({ inputRange: [0, 1], outputRange: [0, -6] });

  const road = points
    .slice(1)
    .reduce((d, to, i) => {
      const from = points[i];
      const my = (from.cy + to.cy) / 2;
      return `${d} C ${from.cx} ${my}, ${to.cx} ${my}, ${to.cx} ${to.cy}`;
    }, `M ${points[0].cx} ${points[0].cy - TOP_PAD}  L ${points[0].cx} ${points[0].cy}`);
  const roadDone = points.slice(1, reached).reduce((d, to, i) => {
    const from = points[i];
    const my = (from.cy + to.cy) / 2;
    return `${d} C ${from.cx} ${my}, ${to.cx} ${my}, ${to.cx} ${to.cy}`;
  }, `M ${points[0].cx} ${points[0].cy - TOP_PAD} L ${points[0].cx} ${points[0].cy}`);
  const last = points[points.length - 1];
  const roadEnd = `M ${last.cx} ${last.cy} C ${last.cx} ${last.cy + 50}, ${midX} ${last.cy + 60}, ${midX} ${last.cy + 120}`;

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
          style={styles.layer}
          pointerEvents="none"
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
        >
          <Svg width={w} height={TOTAL_HEIGHT}>
            {REGIONS.map((r, i) => {
              const firstRow = TOP_PAD + i * REGION_SIZE * ROW_HEIGHT;
              const top = i === 0 ? 0 : firstRow - ROW_HEIGHT / 2;
              const wave = i === 0 ? `M 0 0 L ${w} 0` : `M 0 ${top + 6} Q ${w / 4} ${top - 10}, ${w / 2} ${top + 2} T ${w} ${top - 4}`;
              return <Path key={r.kind} d={`${wave} L ${w} ${TOTAL_HEIGHT} L 0 ${TOTAL_HEIGHT} Z`} fill={r.bg} />;
            })}

            {points.map((p) => {
              if (p.n === reached || isRegionStart(p.n)) return null;
              const kind = regionOf(p.n).kind;
              if (p.t === 0.5) {
                return (
                  <G key={`d${p.n}`}>
                    <Decor kind={kind} x={38} y={p.cy + 6} size={44} seed={p.n} />
                    <Decor kind={kind} x={w - 38} y={p.cy - 4} size={44} seed={p.n + 3} />
                  </G>
                );
              }
              return <Decor key={`d${p.n}`} kind={kind} x={p.t === 0 ? w - 62 : 62} y={p.cy} size={72} seed={p.n} />;
            })}
            {/* Duraklar arası: yol ortadan geçer, kenarlar boş kalmasın. */}
            {points.slice(0, -1).map((p) =>
              p.n % REGION_SIZE === 0 || p.n === reached - 1 ? null : (
                <Decor
                  key={`m${p.n}`}
                  kind={regionOf(p.n).kind}
                  x={p.n % 2 ? 30 : w - 30}
                  y={p.cy + ROW_HEIGHT / 2}
                  size={34}
                  seed={p.n + 1}
                />
              ),
            )}

            <Path d={`${road} ${roadEnd}`} stroke="#E2C88F" strokeWidth={30} strokeLinecap="round" fill="none" />
            <Path d={`${road} ${roadEnd}`} stroke="#F6E3B8" strokeWidth={24} strokeLinecap="round" fill="none" />
            <Path d={`${road} ${roadEnd}`} stroke={C.card} strokeWidth={3} strokeDasharray="8 10" strokeLinecap="round" fill="none" />
            {reached > 1 ? (
              <Path d={roadDone} stroke={C.successBright} strokeWidth={5} strokeDasharray="8 10" strokeLinecap="round" fill="none" />
            ) : null}

            {points.filter((p) => isTreasure(p.n)).map((p) => (
              <Flag key={`f${p.n}`} x={p.cx + 24} y={p.cy - 30} done={p.n < reached} />
            ))}
            <Castle x={midX} y={last.cy + 158} lit={reached === STOP_COUNT && STOP_COUNT in adventure.stars} />
          </Svg>
        </View>

        {REGIONS.map((r, i) => {
          const first = points[i * REGION_SIZE];
          if (!first) return null;
          const onLeft = first.t !== 0;
          return (
            <View
              key={r.kind}
              pointerEvents="none"
              style={[styles.regionPill, { top: first.cy - 14, borderColor: r.label }, onLeft ? { left: S.sm } : { right: S.sm }]}
            >
              <Text style={[styles.regionText, { color: r.label }]}>{r.name}</Text>
            </View>
          );
        })}

        <Animated.View
          pointerEvents="none"
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          style={[
            styles.mascot,
            { left: Math.max(2, Math.min(w - MASCOT_SIZE - 2, mascotLeft)), top: current.cy - 36 },
            { transform: [{ translateY: mascotLift }] },
          ]}
        >
          <Image source={MASCOT} style={styles.mascotImage} resizeMode="contain" />
        </Animated.View>

        {points.map(({ n, cx, cy }) => {
          const region = regionOf(n).name;
          if (n < reached) {
            const earned = adventure.stars[n] ?? 0;
            return (
              <Pressable
                key={n}
                accessibilityRole="button"
                accessibilityLabel={`${n}. durak, ${region}, ${earned} yıldız`}
                onPress={() => onOpenStop(n)}
                style={({ pressed }) => [
                  styles.nodeWrap,
                  { left: cx - NODE_BOX_W / 2, top: cy - PASSED_SIZE / 2 },
                  pressed ? styles.nodePressed : null,
                ]}
              >
                <View style={[styles.passedCircle, isTreasure(n) ? styles.treasureRing : null]}>
                  <Text style={styles.passedNumber}>{n}</Text>
                </View>
                <Stars earned={earned} />
              </Pressable>
            );
          }

          if (n === reached) {
            const hasStars = n in adventure.stars;
            return (
              <Animated.View
                key={n}
                style={[
                  styles.nodeWrap,
                  { left: cx - NODE_BOX_W / 2, top: cy - CURRENT_RING_SIZE / 2, transform: [{ scale: nodeScale }] },
                ]}
              >
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`${n}. durak, ${region}, başla`}
                  onPress={() => onOpenStop(n)}
                  style={({ pressed }) => [styles.currentPress, pressed ? styles.nodePressed : null]}
                >
                  <View style={styles.currentRing}>
                    <View style={styles.currentCircle}>
                      <Text style={styles.currentNumber}>{n}</Text>
                    </View>
                  </View>
                  <View style={styles.startPill}>
                    <Text style={styles.startPillText}>Başla</Text>
                  </View>
                  {hasStars ? <Stars earned={adventure.stars[n] ?? 0} /> : null}
                </Pressable>
              </Animated.View>
            );
          }

          return (
            <View
              key={n}
              accessible
              accessibilityLabel={`${n}. durak, ${region}, kilitli`}
              style={[styles.nodeWrap, { left: cx - NODE_BOX_W / 2, top: cy - PASSED_SIZE / 2 }]}
            >
              <View style={styles.lockedCircle}>
                <LockShieldIcon size={20} color={C.muted} />
              </View>
            </View>
          );
        })}
      </View>
    </View>
  );
}

function Stars({ earned }: { earned: number }) {
  return (
    <View style={styles.starsRow} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {[0, 1, 2].map((i) => (
        <View key={i} style={i === 1 ? styles.starMid : null}>
          <StarIcon size={14} filled={i < earned} />
        </View>
      ))}
    </View>
  );
}

const star = (x: number, y: number, r: number) =>
  Array.from({ length: 10 }, (_, i) => {
    const a = (Math.PI / 5) * i - Math.PI / 2;
    const k = i % 2 ? r * 0.45 : r;
    return `${x + k * Math.cos(a)},${y + k * Math.sin(a)}`;
  }).join(' ');

/** Bölgeye göre küçük süs (merkez x,y; boyut ≈ size). Düz renkli, çizgisiz: maskot ve resimlerle aynı üslup. */
function Decor({ kind, x, y, size, seed }: { kind: RegionKind; x: number; y: number; size: number; seed: number }) {
  const s = size / 50;
  const v = seed % 3;
  const at = `translate(${x} ${y}) scale(${s})`;
  if (kind === 'forest') {
    if (v === 0)
      return (
        <G transform={at}>
          <Rect x={-4} y={4} width={8} height={18} rx={3} fill="#8D5524" />
          <Circle cx={0} cy={-6} r={17} fill={C.successBright} />
          <Circle cx={-9} cy={2} r={11} fill="#22A266" />
          <Circle cx={9} cy={-12} r={4} fill={C.pink} />
        </G>
      );
    if (v === 1)
      return (
        <G transform={at}>
          {[0, 72, 144, 216, 288].map((a) => (
            <Circle key={a} cx={9 * Math.cos((a * Math.PI) / 180)} cy={-4 + 9 * Math.sin((a * Math.PI) / 180)} r={7} fill={C.pink} />
          ))}
          <Circle cx={0} cy={-4} r={6} fill={C.gold} />
          <Rect x={-1.5} y={6} width={3} height={14} fill={C.success} />
        </G>
      );
    return (
      <G transform={at}>
        <Rect x={-6} y={-2} width={12} height={16} rx={4} fill="#FFF1D9" />
        <Path d="M -20 0 Q 0 -30 20 0 Z" fill={FIGURE_COLORS.red} />
        <Circle cx={-7} cy={-8} r={3} fill={C.card} />
        <Circle cx={6} cy={-11} r={2.5} fill={C.card} />
      </G>
    );
  }
  if (kind === 'lake') {
    if (v === 0)
      return (
        <G transform={at}>
          <Ellipse cx={-2} cy={0} rx={16} ry={10} fill={C.warm} />
          <Polygon points="12,0 24,-10 24,10" fill={C.warm} />
          <Circle cx={-9} cy={-3} r={2.5} fill={C.text} />
        </G>
      );
    if (v === 1)
      return (
        <G transform={at}>
          <Path d="M -24 -4 q 6 -8 12 0 t 12 0 t 12 0 t 12 0" stroke={C.accentBright} strokeWidth={4} strokeLinecap="round" fill="none" />
          <Path d="M -18 10 q 6 -8 12 0 t 12 0 t 12 0" stroke={C.accentBright} strokeWidth={4} strokeLinecap="round" fill="none" />
        </G>
      );
    return (
      <G transform={at}>
        <Path d="M -20 4 L 20 4 L 13 15 L -13 15 Z" fill={FIGURE_COLORS.red} />
        <Rect x={-1.5} y={-22} width={3} height={26} fill="#8D5524" />
        <Polygon points="2,-20 18,0 2,0" fill={C.card} />
      </G>
    );
  }
  if (kind === 'mountain') {
    if (v === 2)
      return (
        <G transform={at}>
          <Circle cx={-10} cy={2} r={10} fill={C.card} />
          <Circle cx={4} cy={-3} r={13} fill={C.card} />
          <Circle cx={16} cy={4} r={8} fill={C.card} />
        </G>
      );
    return (
      <G transform={at}>
        <Polygon points="-26,18 -2,-22 22,18" fill={v ? '#8E7CC3' : '#A193D6'} />
        <Polygon points="-10,-8 -2,-22 6,-8 1,-4 -3,-9 -7,-4" fill={C.card} />
        <Polygon points="8,18 20,-2 32,18" fill="#7563B8" />
      </G>
    );
  }
  if (kind === 'desert') {
    if (v === 0)
      return (
        <G transform={at}>
          <Rect x={-6} y={-22} width={12} height={40} rx={6} fill={C.successBright} />
          <Rect x={-18} y={-10} width={8} height={18} rx={4} fill={C.successBright} />
          <Rect x={10} y={-16} width={8} height={16} rx={4} fill={C.successBright} />
          <Rect x={-14} y={4} width={10} height={6} rx={3} fill={C.successBright} />
          <Rect x={4} y={-4} width={10} height={6} rx={3} fill={C.successBright} />
        </G>
      );
    if (v === 1)
      return (
        <G transform={at}>
          {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
            <Line
              key={a}
              x1={15 * Math.cos((a * Math.PI) / 180)}
              y1={15 * Math.sin((a * Math.PI) / 180)}
              x2={22 * Math.cos((a * Math.PI) / 180)}
              y2={22 * Math.sin((a * Math.PI) / 180)}
              stroke={C.warm}
              strokeWidth={4}
              strokeLinecap="round"
            />
          ))}
          <Circle cx={0} cy={0} r={11} fill={C.gold} />
        </G>
      );
    return (
      <G transform={at}>
        <Path d="M -28 16 Q -10 -10 8 16 Z" fill="#F2C879" />
        <Path d="M -4 16 Q 14 -4 30 16 Z" fill="#E9B85E" />
      </G>
    );
  }
  if (v === 0) return <Polygon transform={at} points={star(0, 0, 18)} fill={C.gold} />;
  if (v === 1)
    return (
      <G transform={at}>
        <Circle cx={0} cy={0} r={14} fill={C.pink} />
        <Ellipse cx={0} cy={0} rx={24} ry={6} stroke={C.warm} strokeWidth={4} fill="none" />
        <Path d="M -14 0 A 14 14 0 0 1 14 0" fill={C.pink} />
      </G>
    );
  return (
    <G transform={at}>
      <Circle cx={-10} cy={2} r={9} fill={C.card} />
      <Circle cx={4} cy={-3} r={12} fill={C.card} />
      <Circle cx={15} cy={4} r={7} fill={C.card} />
      <Polygon points={star(-18, -18, 6)} fill={C.gold} />
    </G>
  );
}

/** Bölge sonu (hazine) durağının bayrağı; geçilince altın olur. */
function Flag({ x, y, done }: { x: number; y: number; done: boolean }) {
  return (
    <G>
      <Line x1={x} y1={y} x2={x} y2={y + 30} stroke={C.text} strokeWidth={3} strokeLinecap="round" />
      <Path d={`M ${x} ${y} L ${x + 20} ${y + 6} L ${x} ${y + 13} Z`} fill={done ? C.gold : C.pink} />
    </G>
  );
}

/** Yolun sonundaki şato; son durak bitince bayrakları altın olur. */
function Castle({ x, y, lit }: { x: number; y: number; lit: boolean }) {
  const flag = lit ? C.gold : C.pink;
  return (
    <G transform={`translate(${x} ${y})`}>
      <Rect x={-34} y={-30} width={68} height={40} fill={C.card} />
      <Rect x={-46} y={-48} width={22} height={58} fill="#D9D1F7" />
      <Rect x={24} y={-48} width={22} height={58} fill="#D9D1F7" />
      <Polygon points="-50,-48 -35,-70 -20,-48" fill={C.primary} />
      <Polygon points="20,-48 35,-70 50,-48" fill={C.primary} />
      {[-30, -18, -6, 6, 18].map((bx) => (
        <Rect key={bx} x={bx} y={-38} width={8} height={8} fill={C.card} />
      ))}
      <Path d="M -11 10 L -11 -8 A 11 11 0 0 1 11 -8 L 11 10 Z" fill={C.primaryDark} />
      <Line x1={-35} y1={-70} x2={-35} y2={-84} stroke={C.text} strokeWidth={2.5} />
      <Polygon points="-35,-84 -22,-80 -35,-76" fill={flag} />
      <Line x1={35} y1={-70} x2={35} y2={-84} stroke={C.text} strokeWidth={2.5} />
      <Polygon points="35,-84 48,-80 35,-76" fill={flag} />
    </G>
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
  headerSlot: { width: '100%', paddingHorizontal: S.md },
  headerRow: { paddingHorizontal: S.md },
  heading: { ...T.heading, fontWeight: '800' },
  canvas: { width: '100%', position: 'relative' },
  layer: { position: 'absolute', left: 0, top: 0 },
  regionPill: {
    position: 'absolute',
    backgroundColor: C.card,
    borderWidth: 2,
    borderBottomWidth: 3.5,
    borderRadius: R.pill,
    paddingHorizontal: S.sm,
    paddingVertical: 3,
    ...SHADOW.card,
  },
  regionText: { fontSize: 13, lineHeight: 17, fontWeight: '800' },
  mascot: { position: 'absolute', width: MASCOT_SIZE, height: MASCOT_SIZE },
  mascotImage: { width: MASCOT_SIZE, height: MASCOT_SIZE },
  nodeWrap: { position: 'absolute', width: NODE_BOX_W, alignItems: 'center' },
  nodePressed: { transform: [{ scale: 0.95 }] },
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
  treasureRing: { borderColor: '#6E4E00', backgroundColor: '#9A6B00' },
  passedNumber: { fontSize: 21, lineHeight: 25, fontWeight: '800', color: C.primaryText, fontVariant: ['tabular-nums'] },
  starsRow: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'center', gap: 2, marginTop: 4 },
  starMid: { marginBottom: 2 },
  currentPress: { alignItems: 'center' },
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
  currentNumber: { fontSize: 25, lineHeight: 29, fontWeight: '800', color: C.primaryText, fontVariant: ['tabular-nums'] },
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
  startPillText: { fontSize: 12, lineHeight: 15, fontWeight: '800', color: C.primary },
  lockedCircle: {
    width: PASSED_SIZE,
    height: PASSED_SIZE,
    borderRadius: PASSED_SIZE / 2,
    backgroundColor: C.card,
    borderWidth: 2,
    borderBottomWidth: 3.5,
    borderColor: C.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
