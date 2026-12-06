import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Polygon, Rect } from 'react-native-svg';

import type { ColorKey, ShadowFigure, ShadowSilhouettePart, ShadowTheme } from '@/core/types';

import { C, FIGURE_COLORS, R, SHADOW, T } from '../theme';

const FIGURE_STROKES: Record<ColorKey, string> = {
  red: '#9E2318',
  blue: '#114F82',
  green: '#006B4E',
  orange: '#B57100',
  purple: '#61248F',
};

const THEME_LABELS: Record<ShadowTheme, string> = {
  robot: 'robot',
  house: 'ev',
  vehicle: 'araç',
};

const SILHOUETTE_FILL = '#1E1B2E';

function renderPart(
  part: ShadowSilhouettePart,
  key: number,
  fill: string,
  stroke: string,
  strokeWidth: number,
) {
  if (part.kind === 'rect') {
    return (
      <Rect
        key={key}
        x={part.x}
        y={part.y}
        width={part.w}
        height={part.h}
        rx={part.rx ?? 0}
        fill={fill}
        stroke={stroke}
        strokeWidth={strokeWidth}
        strokeLinejoin="round"
      />
    );
  }
  if (part.kind === 'circle') {
    return (
      <Circle
        key={key}
        cx={part.cx}
        cy={part.cy}
        r={part.r}
        fill={fill}
        stroke={stroke}
        strokeWidth={strokeWidth}
      />
    );
  }
  return (
    <Polygon
      key={key}
      points={part.points.map(([x, y]) => `${x},${y}`).join(' ')}
      fill={fill}
      stroke={stroke}
      strokeWidth={strokeWidth}
      strokeLinejoin="round"
    />
  );
}

export function describeShadowStimulus(mirrored?: boolean): string {
  return mirrored ? 'Aynada ters dönmüş siyah gölge' : 'Siyah gölge';
}

export function describeShadowFigure(figure: ShadowFigure): string {
  return `Renkli ${THEME_LABELS[figure.theme]} resmi`;
}

export function ShadowSilhouetteView({
  parts,
  mirrored,
  size,
}: {
  parts: ShadowSilhouettePart[];
  mirrored?: boolean;
  size: number;
}) {
  const innerSize = Math.max(48, size - 16);
  return (
    <View style={styles.wrap}>
      <View
        accessible
        accessibilityLabel={describeShadowStimulus(mirrored)}
        style={[styles.frame, { width: size, height: size }]}
      >
        <Svg width={innerSize} height={innerSize} viewBox="0 0 100 100">
          {parts.map((part, i) => renderPart(part, i, SILHOUETTE_FILL, SILHOUETTE_FILL, 0.8))}
        </Svg>
      </View>
      {mirrored ? (
        <View style={styles.mirrorBadge}>
          <Text style={styles.mirrorBadgeText}>Aynada ters</Text>
        </View>
      ) : null}
    </View>
  );
}

export function ShadowFigureView({ figure, size }: { figure: ShadowFigure; size: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      {figure.parts.map((part, i) =>
        renderPart(part, i, FIGURE_COLORS[part.color], FIGURE_STROKES[part.color], 2),
      )}
      {figure.details.map((d, i) =>
        d.kind === 'rect' ? (
          <Rect key={`d-${i}`} x={d.x} y={d.y} width={d.w} height={d.h} rx={d.rx ?? 0} fill={d.fill} />
        ) : (
          <Circle key={`d-${i}`} cx={d.cx} cy={d.cy} r={d.r} fill={d.fill} />
        ),
      )}
    </Svg>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    gap: 8,
  },
  frame: {
    backgroundColor: C.card,
    borderRadius: R.md,
    borderWidth: 2,
    borderColor: C.border,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 6,
    ...SHADOW.card,
  },
  mirrorBadge: {
    backgroundColor: C.accentSoft,
    borderColor: C.accent,
    borderWidth: 1.5,
    borderRadius: R.pill,
    paddingHorizontal: 12,
    paddingVertical: 4,
  },
  mirrorBadgeText: {
    ...T.label,
    color: C.accent,
  },
});
