import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, G, Line, Polygon, Rect, Text as SvgText } from 'react-native-svg';

import type { ColorKey, CompletePiece, PuzzlePoint, SubgridCell, SubgridColor, SubgridSymbol } from '@/core/types';

import { C, FIGURE_COLORS, R, S, SHADOW, useLayout } from '../theme';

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
  twoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: S.sm,
  },
  opText: {
    fontSize: 26,
    fontWeight: '800',
    color: C.accent,
  },
  qBox: {
    backgroundColor: C.accentSoft,
    borderRadius: R.md,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: C.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  qMark: {
    fontSize: 26,
    fontWeight: '800',
    color: C.accent,
  },
  sqBox: {
    backgroundColor: C.surface,
    borderRadius: R.sm,
    borderWidth: 2.5,
    borderColor: C.primary,
  },
});

const SUB_HEX: Record<SubgridColor, string> = {
  red: FIGURE_COLORS.red,
  blue: FIGURE_COLORS.blue,
  green: FIGURE_COLORS.green,
  orange: FIGURE_COLORS.orange,
  purple: FIGURE_COLORS.purple,
  pink: '#D8318A',
  navy: '#24346E',
  brown: '#8B5A2B',
};

function starPts(tips: number, outerR: number, innerR: number): string {
  return Array.from({ length: tips * 2 }, (_, i) => {
    const r = i % 2 === 0 ? outerR : innerR;
    const a = (Math.PI / tips) * i - Math.PI / 2;
    return `${(r * Math.cos(a)).toFixed(1)},${(r * Math.sin(a)).toFixed(1)}`;
  }).join(' ');
}

const STAR4_PTS = starPts(4, 31, 11);
const STAR5_PTS = starPts(5, 31, 13);

function MiniSymbol({ symbol }: { symbol: SubgridSymbol }) {
  const stroke = 'rgba(36, 31, 54, 0.28)';
  if (symbol === 'dot') return <Circle cx={0} cy={0} r={21} fill="#FFFFFF" stroke={stroke} strokeWidth={3} />;
  if (symbol === 'triangle')
    return <Polygon points="0,-27 26,22 -26,22" fill="#FFFFFF" stroke={stroke} strokeWidth={3} strokeLinejoin="round" />;
  if (symbol === 'diamond')
    return <Polygon points="0,-28 24,0 0,28 -24,0" fill="#FFFFFF" stroke={stroke} strokeWidth={3} strokeLinejoin="round" />;
  return (
    <Polygon
      points={symbol === 'star4' ? STAR4_PTS : STAR5_PTS}
      fill="#FFFFFF"
      stroke={stroke}
      strokeWidth={3}
      strokeLinejoin="round"
    />
  );
}

export function JigsawSquareStimulusView({
  piece,
  side,
  color,
  viewSize,
}: {
  piece: PuzzlePoint[];
  side: 'left' | 'top';
  color: ColorKey;
  viewSize: number;
}) {
  const inner = Math.max(48, viewSize - 12);
  const pts = piece.map(([x, y]) => `${x},${y}`).join(' ');
  const qx = side === 'left' ? 76 : 50;
  const qy = side === 'left' ? 56 : 78;

  return (
    <View
      accessible
      accessibilityLabel={`Kesik ${COLOR_NAMES[color]} kare`}
      style={[styles.frame, { width: viewSize, height: viewSize }]}
    >
      <Svg width={inner} height={inner} viewBox="0 0 100 100">
        <Rect
          x={10}
          y={10}
          width={80}
          height={80}
          fill={C.surface}
          stroke={C.borderStrong}
          strokeWidth={1.8}
          strokeDasharray="4,3"
        />
        <Polygon
          points={pts}
          fill={FIGURE_COLORS[color]}
          stroke={STROKE_COLORS[color]}
          strokeWidth={2.2}
          strokeLinejoin="round"
        />
        <SvgText x={qx} y={qy} fill={C.accent} fontSize={20} fontWeight="800" textAnchor="middle">
          ?
        </SvgText>
      </Svg>
    </View>
  );
}

export function PatternedSquareStimulusView({
  size,
  cells,
  missingTop,
  missingLeft,
  viewSize,
}: {
  size: number;
  cells: (SubgridCell | null)[];
  missingTop: number;
  missingLeft: number;
  viewSize: number;
}) {
  const inner = Math.max(48, viewSize - 12);
  const cell = 100 / size;
  const mx = missingLeft * cell;
  const my = missingTop * cell;
  const mw = 2 * cell;

  return (
    <View
      accessible
      accessibilityLabel={`${size}x${size} desenli kare, 2x2 köşe eksik`}
      style={[styles.frame, { width: viewSize, height: viewSize }]}
    >
      <Svg width={inner} height={inner} viewBox="0 0 100 100">
        {cells.map((item, idx) => {
          if (!item) return null;
          const r = Math.floor(idx / size);
          const c = idx % size;
          const x = c * cell;
          const y = r * cell;
          const scale = (cell / 100).toFixed(4);
          return (
            <G key={idx}>
              <Rect x={x} y={y} width={cell} height={cell} rx={2} fill={SUB_HEX[item.color]} stroke={C.card} strokeWidth={1.8} />
              {item.symbol ? (
                <G transform={`translate(${(x + cell / 2).toFixed(2)} ${(y + cell / 2).toFixed(2)}) scale(${scale})`}>
                  <MiniSymbol symbol={item.symbol} />
                </G>
              ) : null}
            </G>
          );
        })}
        <Rect
          x={mx + 1.5}
          y={my + 1.5}
          width={mw - 3}
          height={mw - 3}
          rx={4}
          fill={C.accentSoft}
          stroke={C.accent}
          strokeWidth={2.2}
          strokeDasharray="4,3"
        />
        <SvgText
          x={mx + mw / 2}
          y={my + mw / 2 + 8}
          fill={C.accent}
          fontSize={24}
          fontWeight="800"
          textAnchor="middle"
        >
          ?
        </SvgText>
      </Svg>
    </View>
  );
}

export function TwoPiecesSquareStimulusView({ piece }: { piece: CompletePiece }) {
  const { stimW, unit } = useLayout();
  const pieceSize = Math.min(unit * 1.45, stimW * 0.42);
  const boxSize = Math.max(50, Math.round(pieceSize * 0.56));

  return (
    <View
      accessible
      accessibilityLabel={`${describeCompletePiece(piece)} ve soru işareti birleşince tam kare`}
      style={styles.twoRow}
    >
      <View style={[styles.frame, { width: pieceSize, height: pieceSize }]}>
        <CompletePieceView piece={piece} size={pieceSize - 12} />
      </View>
      <Text style={styles.opText}>+</Text>
      <View style={[styles.qBox, { width: boxSize, height: boxSize }]}>
        <Text style={styles.qMark}>?</Text>
      </View>
      <Text style={styles.opText}>=</Text>
      <View style={[styles.sqBox, { width: boxSize, height: boxSize }]} />
    </View>
  );
}
