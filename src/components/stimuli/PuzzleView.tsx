import { StyleSheet, View } from 'react-native';
import Svg, { Polygon, Text as SvgText } from 'react-native-svg';

import type { ColorKey, PuzzlePiece, PuzzlePoint } from '@/core/types';

import { C, FIGURE_COLORS, R, SHADOW } from '../theme';

const FIGURE_STROKES: Record<ColorKey, string> = {
  red: '#9E2318',
  blue: '#114F82',
  green: '#006B4E',
  orange: '#B57100',
  purple: '#61248F',
};

const COLOR_NAMES: Record<ColorKey, string> = {
  red: 'kırmızı',
  blue: 'mavi',
  green: 'yeşil',
  orange: 'turuncu',
  purple: 'mor',
};

function polygonCentroid(poly: readonly PuzzlePoint[]): PuzzlePoint {
  let sa = 0;
  let cx = 0;
  let cy = 0;
  for (let i = 0; i < poly.length; i++) {
    const [x1, y1] = poly[i];
    const [x2, y2] = poly[(i + 1) % poly.length];
    const f = x1 * y2 - x2 * y1;
    sa += f;
    cx += (x1 + x2) * f;
    cy += (y1 + y2) * f;
  }
  if (Math.abs(sa) < 1e-6) {
    return [
      poly.reduce((s, p) => s + p[0], 0) / poly.length,
      poly.reduce((s, p) => s + p[1], 0) / poly.length,
    ];
  }
  return [cx / (3 * sa), cy / (3 * sa)];
}

export function describePuzzleStimulus(regionCount: number): string {
  return `${regionCount} parçaya bölünmüş siyah silüet, bir bölgede soru işareti var`;
}

export function describePuzzlePiece(piece: PuzzlePiece): string {
  return `${piece.points.length} köşeli ${COLOR_NAMES[piece.color]} yapboz parçası`;
}

export function PuzzleStimulusView({
  regions,
  targetIndex,
  size,
}: {
  regions: readonly PuzzlePoint[][];
  targetIndex: number;
  size: number;
}) {
  const inner = Math.max(48, size - 16);
  const targetPoly = regions[targetIndex] ?? regions[0];
  const [cx, cy] = targetPoly ? polygonCentroid(targetPoly) : [50, 50];

  return (
    <View
      accessible
      accessibilityLabel={describePuzzleStimulus(regions.length)}
      style={[styles.frame, { width: size, height: size }]}
    >
      <Svg width={inner} height={inner} viewBox="0 0 100 100">
        {regions.map((poly, i) => {
          const isTarget = i === targetIndex;
          return (
            <Polygon
              key={i}
              points={poly.map(([x, y]) => `${x},${y}`).join(' ')}
              fill={isTarget ? '#342E4F' : '#1E1B2E'}
              stroke="#FFFFFF"
              strokeWidth={2.5}
              strokeLinejoin="round"
            />
          );
        })}
        <SvgText
          x={cx}
          y={cy + 6}
          fill="#FFFFFF"
          fontSize={18}
          fontWeight="800"
          textAnchor="middle"
        >
          ?
        </SvgText>
      </Svg>
    </View>
  );
}

export function PuzzlePieceView({ piece, size }: { piece: PuzzlePiece; size: number }) {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const [x, y] of piece.points) {
    if (x < minX) minX = x;
    if (y < minY) minY = y;
    if (x > maxX) maxX = x;
    if (y > maxY) maxY = y;
  }
  const w = Math.max(1, maxX - minX);
  const h = Math.max(1, maxY - minY);
  // Sabit 1:1 ölçekte yalnızca öteleme ile ortalanır; parça döndürülmez ve boyutu değiştirilmez.
  const ox = (100 - w) / 2 - minX;
  const oy = (100 - h) / 2 - minY;
  const pts = piece.points.map(([x, y]) => `${(x + ox).toFixed(1)},${(y + oy).toFixed(1)}`).join(' ');

  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      <Polygon
        points={pts}
        fill={FIGURE_COLORS[piece.color]}
        stroke={FIGURE_STROKES[piece.color]}
        strokeWidth={2.2}
        strokeLinejoin="round"
      />
    </Svg>
  );
}

const styles = StyleSheet.create({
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
});
