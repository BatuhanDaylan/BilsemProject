import { StyleSheet, View } from 'react-native';
import Svg, { Line, Rect } from 'react-native-svg';

import type { ColorKey, CompletePiece } from '@/core/types';

import { C, FIGURE_COLORS, R, SHADOW } from '../theme';

const STROKE_COLORS: Record<ColorKey, string> = {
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

export function describeCompleteStimulus(size: number, filled: readonly number[], color: ColorKey): string {
  const emptyCount = size * size - filled.length;
  return `${size}x${size} ${COLOR_NAMES[color]} kare ızgara, ${emptyCount} birim kare eksik`;
}

export function describeCompletePiece(piece: CompletePiece): string {
  return `${piece.rows} satır ${piece.cols} sütunluk ${piece.cells.length} kareli ${COLOR_NAMES[piece.color]} parça`;
}

export function CompleteStimulusView({
  size,
  filled,
  color,
  viewSize,
}: {
  size: number;
  filled: number[];
  color: ColorKey;
  viewSize: number;
}) {
  const inner = Math.max(48, viewSize - 12);
  const pad = 5;
  const gridSpan = 100 - pad * 2;
  const cell = gridSpan / size;
  const fill = FIGURE_COLORS[color];
  const stroke = STROKE_COLORS[color];

  return (
    <View
      accessible
      accessibilityLabel={describeCompleteStimulus(size, filled, color)}
      style={[styles.frame, { width: viewSize, height: viewSize }]}
    >
      <Svg width={inner} height={inner} viewBox="0 0 100 100">
        <Rect
          x={pad}
          y={pad}
          width={gridSpan}
          height={gridSpan}
          rx={3}
          fill={C.surface}
          stroke={C.borderStrong}
          strokeWidth={1.6}
          strokeDasharray="4,3"
        />
        {Array.from({ length: size - 1 }, (_, i) => {
          const pos = pad + (i + 1) * cell;
          return (
            <Line
              key={`v-${i}`}
              x1={pos}
              y1={pad}
              x2={pos}
              y2={pad + gridSpan}
              stroke={C.border}
              strokeWidth={0.9}
            />
          );
        })}
        {Array.from({ length: size - 1 }, (_, i) => {
          const pos = pad + (i + 1) * cell;
          return (
            <Line
              key={`h-${i}`}
              x1={pad}
              y1={pos}
              x2={pad + gridSpan}
              y2={pos}
              stroke={C.border}
              strokeWidth={0.9}
            />
          );
        })}
        {filled.map((idx) => {
          const r = Math.floor(idx / size);
          const c = idx % size;
          const inset = 0.6;
          return (
            <Rect
              key={idx}
              x={pad + c * cell + inset}
              y={pad + r * cell + inset}
              width={cell - inset * 2}
              height={cell - inset * 2}
              rx={Math.max(1.2, cell * 0.12)}
              fill={fill}
              stroke={stroke}
              strokeWidth={1.2}
            />
          );
        })}
      </Svg>
    </View>
  );
}

export function CompletePieceView({ piece, size }: { piece: CompletePiece; size: number }) {
  const span = Math.max(piece.rows, piece.cols, 2);
  const cell = Math.min(28, 84 / span);
  const ox = (100 - piece.cols * cell) / 2;
  const oy = (100 - piece.rows * cell) / 2;
  const fill = FIGURE_COLORS[piece.color];
  const stroke = STROKE_COLORS[piece.color];

  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      {piece.cells.map((idx) => {
        const r = Math.floor(idx / piece.cols);
        const c = idx % piece.cols;
        const inset = 0.8;
        return (
          <Rect
            key={idx}
            x={ox + c * cell + inset}
            y={oy + r * cell + inset}
            width={cell - inset * 2}
            height={cell - inset * 2}
            rx={Math.max(1.5, cell * 0.14)}
            fill={fill}
            stroke={stroke}
            strokeWidth={1.5}
          />
        );
      })}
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
