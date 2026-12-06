import { StyleSheet, View } from 'react-native';
import Svg, { Line, Rect } from 'react-native-svg';

import type { AssembleGrid, ColorKey } from '@/core/types';

import { C, FIGURE_COLORS, R, SHADOW, useLayout } from '../theme';

const FIGURE_STROKES: Record<ColorKey, string> = {
  red: '#9E2318',
  blue: '#114F82',
  green: '#006B4E',
  orange: '#B57100',
  purple: '#61248F',
};

export function describeAssembleGrid(grid: AssembleGrid): string {
  return `${grid.size}x${grid.size} renkli desen`;
}

export function describeAssembleStimulus(pieces: AssembleGrid[], allowRotation: boolean): string {
  return allowRotation
    ? `Birleştirilecek ${pieces.length} döndürülmüş parça`
    : `Birleştirilecek ${pieces.length} parça`;
}

export function AssembleGridView({ grid, size }: { grid: AssembleGrid; size: number }) {
  const n = grid.size;
  const pad = 8;
  const inner = 100 - 2 * pad;
  const gap = n >= 4 ? 2.4 : 3.6;
  const cellSize = (inner - gap * (n - 1)) / n;
  const rx = n >= 4 ? 3.5 : 6;

  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      <Rect x={3} y={3} width={94} height={94} rx={8} fill={C.card} stroke={C.borderStrong} strokeWidth={2} />
      {grid.cells.map((color, idx) => {
        const r = Math.floor(idx / n);
        const c = idx % n;
        const x = pad + c * (cellSize + gap);
        const y = pad + r * (cellSize + gap);
        const fill = color ? FIGURE_COLORS[color] : C.surface;
        const stroke = color ? FIGURE_STROKES[color] : C.border;
        const strokeWidth = color ? (n >= 4 ? 1.6 : 2.2) : 1.2;
        return (
          <Rect
            key={idx}
            x={x}
            y={y}
            width={cellSize}
            height={cellSize}
            rx={rx}
            fill={fill}
            stroke={stroke}
            strokeWidth={strokeWidth}
          />
        );
      })}
      {n === 4 ? (
        <>
          <Line
            x1={50}
            y1={6}
            x2={50}
            y2={94}
            stroke={C.borderStrong}
            strokeWidth={1.1}
            strokeDasharray="3,3"
            opacity={0.75}
          />
          <Line
            x1={6}
            y1={50}
            x2={94}
            y2={50}
            stroke={C.borderStrong}
            strokeWidth={1.1}
            strokeDasharray="3,3"
            opacity={0.75}
          />
        </>
      ) : null}
    </Svg>
  );
}

export function AssembleStimulusView({
  pieces,
  allowRotation,
}: {
  pieces: AssembleGrid[];
  allowRotation: boolean;
}) {
  const { stimW, unit, landscape, height } = useLayout();
  const gap = 12;
  const maxCardH = ((landscape ? height - 220 : height * 0.36) - gap) / 2;
  const cardSize = Math.max(66, Math.min(unit * 1.15, (stimW - gap) / 2, maxCardH));
  const svgSize = Math.round(cardSize * 0.84);

  return (
    <View
      accessible
      accessibilityLabel={describeAssembleStimulus(pieces, allowRotation)}
      style={[styles.wrap, { gap }]}
    >
      {[0, 1].map((row) => (
        <View key={row} style={[styles.row, { gap }]}>
          {[0, 1].map((col) => {
            const piece = pieces[row * 2 + col];
            if (!piece) return null;
            return (
              <View key={col} style={[styles.card, { width: cardSize, height: cardSize }]}>
                <AssembleGridView grid={piece} size={svgSize} />
              </View>
            );
          })}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'center',
  },
  card: {
    backgroundColor: C.card,
    borderRadius: R.md,
    borderWidth: 2,
    borderBottomWidth: 3,
    borderColor: C.border,
    alignItems: 'center',
    justifyContent: 'center',
    ...SHADOW.card,
  },
});
