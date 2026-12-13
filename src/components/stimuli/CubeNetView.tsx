import { StyleSheet, View } from 'react-native';
import Svg, { Circle, G, Path, Polygon, Rect } from 'react-native-svg';

import type {
  CubeFaceColor,
  CubeFaceSymbol,
  CubeNetCell,
  CubeNetFace,
  Stimulus,
} from '@/core/types';

import { C, FIGURE_COLORS, R, SHADOW, useLayout } from '../theme';

const FACE_HEX: Record<CubeFaceColor, string> = {
  red: FIGURE_COLORS.red,
  blue: FIGURE_COLORS.blue,
  green: FIGURE_COLORS.green,
  orange: FIGURE_COLORS.orange,
  purple: FIGURE_COLORS.purple,
  gray: '#4B5563',
};

const FACE_STROKES: Record<CubeFaceColor, string> = {
  red: '#9E2318',
  blue: '#114F82',
  green: '#006B4E',
  orange: '#B57100',
  purple: '#61248F',
  gray: '#1F2937',
};

const COLOR_NAMES: Record<CubeFaceColor, string> = {
  red: 'kırmızı',
  blue: 'mavi',
  green: 'yeşil',
  orange: 'turuncu',
  purple: 'mor',
  gray: 'gri',
};

const SYMBOL_NAMES: Record<CubeFaceSymbol, string> = {
  star: 'yıldız',
  circle: 'daire',
  triangle: 'üçgen',
  square: 'kare',
  plus: 'artı',
  heart: 'kalp',
};

const STAR_POINTS = Array.from({ length: 10 }, (_, i) => {
  const r = i % 2 === 0 ? 31 : 13.5;
  const a = (Math.PI / 5) * i - Math.PI / 2;
  return `${(r * Math.cos(a)).toFixed(1)},${(r * Math.sin(a)).toFixed(1)}`;
}).join(' ');

const PLUS_POINTS =
  '-9,-27 9,-27 9,-9 27,-9 27,9 9,9 9,27 -9,27 -9,9 -27,9 -27,-9 -9,-9';

const HEART_PATH =
  'M 0 26 C -26 8 -32 -12 -18 -23 C -10 -30 -2 -25 0 -17 C 2 -25 10 -30 18 -23 C 32 -12 26 8 0 26 Z';

const GLYPH_STROKE = 'rgba(36, 31, 54, 0.32)';

function SymbolGlyph({ symbol }: { symbol: CubeFaceSymbol }) {
  if (symbol === 'circle') {
    return <Circle cx={0} cy={0} r={24} fill="#FFFFFF" stroke={GLYPH_STROKE} strokeWidth={3} />;
  }
  if (symbol === 'square') {
    return (
      <Rect
        x={-21}
        y={-21}
        width={42}
        height={42}
        rx={5}
        fill="#FFFFFF"
        stroke={GLYPH_STROKE}
        strokeWidth={3}
      />
    );
  }
  if (symbol === 'triangle') {
    return (
      <Polygon
        points="0,-27 27,22 -27,22"
        fill="#FFFFFF"
        stroke={GLYPH_STROKE}
        strokeWidth={3}
        strokeLinejoin="round"
      />
    );
  }
  if (symbol === 'plus') {
    return (
      <Polygon
        points={PLUS_POINTS}
        fill="#FFFFFF"
        stroke={GLYPH_STROKE}
        strokeWidth={3}
        strokeLinejoin="round"
      />
    );
  }
  if (symbol === 'heart') {
    return (
      <Path
        d={HEART_PATH}
        fill="#FFFFFF"
        stroke={GLYPH_STROKE}
        strokeWidth={3}
        strokeLinejoin="round"
      />
    );
  }
  return (
    <Polygon
      points={STAR_POINTS}
      fill="#FFFFFF"
      stroke={GLYPH_STROKE}
      strokeWidth={3}
      strokeLinejoin="round"
    />
  );
}

export function describeCubeFace(face: CubeNetFace): string {
  return `${COLOR_NAMES[face.color]} ${SYMBOL_NAMES[face.symbol]}`;
}

function describeCubeNetOpposite(cells: readonly CubeNetCell[], targetIndex: number): string {
  const target = cells[targetIndex];
  const targetDesc = target ? describeCubeFace(target.face) : 'yıldızlı yüz';
  return `6 yüzlü renkli küp açınımı. Hedef yüz: ${targetDesc}.`;
}

/** valid-net uyaranı: 1. sınıf çocuğuna hedef şekli gösteren sade 3B izometrik küp. */
function TargetCubeSvg({ size }: { size: number }) {
  return (
    <View accessible accessibilityLabel="Küp" style={styles.frame}>
      <Svg width={size} height={size} viewBox="0 0 120 120">
        <Polygon
          points="60,14 104,38 60,62 16,38"
          fill="#EAE4FC"
          stroke={C.primaryDark}
          strokeWidth={2.4}
          strokeLinejoin="round"
        />
        <Polygon
          points="16,38 60,62 60,106 16,82"
          fill="#A794EA"
          stroke={C.primaryDark}
          strokeWidth={2.4}
          strokeLinejoin="round"
        />
        <Polygon
          points="104,38 104,82 60,106 60,62"
          fill={C.lit}
          stroke={C.primaryDark}
          strokeWidth={2.4}
          strokeLinejoin="round"
        />
      </Svg>
    </View>
  );
}

export function CubeNetStimulusView({
  stimulus,
}: {
  stimulus: Extract<Stimulus, { type: 'cubeNet' }>;
}) {
  const { stimW, unit, landscape, height } = useLayout();

  if (stimulus.mode === 'valid') {
    const cubeSize = Math.max(84, Math.min(118, unit * 1.25));
    return <TargetCubeSvg size={cubeSize} />;
  }

  const { cells, targetIndex } = stimulus;
  const rows = Math.max(...cells.map((c) => c.row)) + 1;
  const cols = Math.max(...cells.map((c) => c.col)) + 1;

  const maxW = Math.min(stimW - 28, 300);
  const maxH = landscape ? Math.min(height - 220, 230) : Math.min(height * 0.34, 215);
  const cellPx = Math.max(36, Math.min(62, Math.floor(Math.min(maxW / cols, maxH / rows))));

  const pad = 6;
  const vbW = cols * 100 + pad * 2;
  const vbH = rows * 100 + pad * 2;
  const svgW = Math.round((vbW / 100) * cellPx);
  const svgH = Math.round((vbH / 100) * cellPx);

  return (
    <View
      accessible
      accessibilityLabel={describeCubeNetOpposite(cells, targetIndex)}
      style={styles.frame}
    >
      <Svg width={svgW} height={svgH} viewBox={`0 0 ${vbW} ${vbH}`}>
        {cells.map((cell, idx) => {
          const x = pad + cell.col * 100;
          const y = pad + cell.row * 100;
          const cx = x + 50;
          const cy = y + 50;
          const isTarget = idx === targetIndex;
          return (
            <G key={`${cell.row}-${cell.col}`}>
              <Rect
                x={x + 2}
                y={y + 2}
                width={96}
                height={96}
                rx={8}
                fill={FACE_HEX[cell.face.color]}
                stroke={FACE_STROKES[cell.face.color]}
                strokeWidth={4}
              />
              {isTarget ? (
                <Rect
                  x={x + 9}
                  y={y + 9}
                  width={82}
                  height={82}
                  rx={5}
                  fill="none"
                  stroke="#FFFFFF"
                  strokeWidth={3.5}
                  strokeDasharray="7,5"
                />
              ) : null}
              <G transform={`translate(${cx} ${cy}) scale(0.86)`}>
                <SymbolGlyph symbol={cell.face.symbol} />
              </G>
            </G>
          );
        })}
      </Svg>
    </View>
  );
}

export function CubeFaceView({ face, size }: { face: CubeNetFace; size: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      <Rect
        x={8}
        y={8}
        width={84}
        height={84}
        rx={14}
        fill={FACE_HEX[face.color]}
        stroke={FACE_STROKES[face.color]}
        strokeWidth={4.5}
      />
      <G transform="translate(50 50) scale(0.92)">
        <SymbolGlyph symbol={face.symbol} />
      </G>
    </Svg>
  );
}

const styles = StyleSheet.create({
  frame: {
    backgroundColor: C.card,
    borderRadius: R.lg,
    borderWidth: 2,
    borderColor: C.border,
    padding: 10,
    alignItems: 'center',
    justifyContent: 'center',
    ...SHADOW.card,
  },
});
