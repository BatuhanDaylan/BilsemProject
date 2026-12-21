import { StyleSheet, Text, View } from 'react-native';
import Svg, { Line, Rect } from 'react-native-svg';

import type { ColorKey, Grid } from '@/core/types';

import { C, FIGURE_COLORS, R, S, SHADOW, T, useLayout } from '../theme';

const STROKE_COLORS: Record<ColorKey, string> = {
  red: '#9E2318',
  blue: '#114F82',
  green: '#006B4E',
  orange: '#B57100',
  purple: '#61248F',
};

const HALF_LABELS = {
  left: 'Sol yarı terslenir',
  right: 'Sağ yarı terslenir',
  top: 'Üst yarı terslenir',
  bottom: 'Alt yarı terslenir',
} as const;

export function NegativeCutoutStimulusView({
  size,
  cutout,
  color,
}: {
  size: number;
  cutout: number[];
  color: ColorKey;
}) {
  const { stimW, unit, landscape, height } = useLayout();
  const viewSize = Math.min(stimW, unit * 2.8, landscape ? height - 180 : height * 0.36);
  const inner = Math.max(48, viewSize - 12);
  const pad = 6;
  const span = 100 - pad * 2;
  const cell = span / size;
  const cutoutSet = new Set(cutout);

  return (
    <View
      accessible
      accessibilityLabel={`${size}x${size} renkli kare, içinden ${cutout.length} karelik parça kesilmiş`}
      style={[styles.frame, { width: viewSize, height: viewSize }]}
    >
      <Svg width={inner} height={inner} viewBox="0 0 100 100">
        <Rect
          x={pad}
          y={pad}
          width={span}
          height={span}
          rx={4}
          fill={FIGURE_COLORS[color]}
          stroke={STROKE_COLORS[color]}
          strokeWidth={2}
        />
        {Array.from({ length: size * size }, (_, idx) => {
          if (!cutoutSet.has(idx)) return null;
          const r = Math.floor(idx / size);
          const c = idx % size;
          return (
            <Rect
              key={idx}
              x={pad + c * cell + 0.5}
              y={pad + r * cell + 0.5}
              width={cell - 1}
              height={cell - 1}
              rx={1.4}
              fill={C.card}
              stroke={C.borderStrong}
              strokeWidth={0.9}
              strokeDasharray="2.5,2"
            />
          );
        })}
      </Svg>
    </View>
  );
}

export function NegativeHalfStimulusView({
  grid,
  half,
}: {
  grid: Grid;
  half: 'left' | 'right' | 'top' | 'bottom';
}) {
  const { stimW, unit, landscape, height } = useLayout();
  const viewSize = Math.min(stimW, unit * 2.7, landscape ? height - 200 : height * 0.34);
  const inner = Math.max(48, viewSize - 12);
  const pad = 6;
  const span = 100 - pad * 2;
  const cell = span / grid.size;
  const litSet = new Set(grid.lit);

  const highlight =
    half === 'left'
      ? { x: pad, y: pad, w: span / 2, h: span }
      : half === 'right'
        ? { x: pad + span / 2, y: pad, w: span / 2, h: span }
        : half === 'top'
          ? { x: pad, y: pad, w: span, h: span / 2 }
          : { x: pad, y: pad + span / 2, w: span, h: span / 2 };

  const isVertical = half === 'left' || half === 'right';

  return (
    <View
      accessible
      accessibilityLabel={`${grid.size}x${grid.size} ızgara, ${HALF_LABELS[half]}`}
      style={styles.col}
    >
      <View style={[styles.frame, { width: viewSize, height: viewSize }]}>
        <Svg width={inner} height={inner} viewBox="0 0 100 100">
          <Rect
            x={highlight.x}
            y={highlight.y}
            width={highlight.w}
            height={highlight.h}
            rx={3}
            fill={C.accentSoft}
          />
          {Array.from({ length: grid.size * grid.size }, (_, idx) => {
            const r = Math.floor(idx / grid.size);
            const c = idx % grid.size;
            const inset = Math.max(0.8, cell * 0.07);
            const lit = litSet.has(idx);
            return (
              <Rect
                key={idx}
                x={pad + c * cell + inset}
                y={pad + r * cell + inset}
                width={cell - inset * 2}
                height={cell - inset * 2}
                rx={Math.max(1.5, cell * 0.14)}
                fill={lit ? C.lit : C.card}
                stroke={lit ? C.primaryDark : C.borderStrong}
                strokeWidth={1.2}
              />
            );
          })}
          {isVertical ? (
            <Line
              x1={50}
              y1={2}
              x2={50}
              y2={98}
              stroke={C.accent}
              strokeWidth={3}
              strokeDasharray="6,4"
              strokeLinecap="round"
            />
          ) : (
            <Line
              x1={2}
              y1={50}
              x2={98}
              y2={50}
              stroke={C.accent}
              strokeWidth={3}
              strokeDasharray="6,4"
              strokeLinecap="round"
            />
          )}
        </Svg>
      </View>
      <View style={styles.badge}>
        <Text style={styles.badgeText}>{HALF_LABELS[half]}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  col: { alignItems: 'center', gap: S.xs },
  frame: {
    backgroundColor: C.card,
    borderRadius: R.md,
    borderWidth: 2,
    borderColor: C.border,
    padding: 6,
    alignItems: 'center',
    justifyContent: 'center',
    ...SHADOW.card,
  },
  badge: {
    backgroundColor: C.accentSoft,
    borderColor: C.accent,
    borderWidth: 1.5,
    borderRadius: R.pill,
    paddingHorizontal: 12,
    paddingVertical: 4,
  },
  badgeText: { ...T.label, color: C.accent },
});
