import Svg, { Circle, G, Polygon, Rect } from 'react-native-svg';

import type { ColorKey, Figure, Rotation, ShapeKind } from '@/core/types';

import { FIGURE_COLORS } from './theme';

const COLOR_NAMES: Record<ColorKey, string> = {
  red: 'kırmızı',
  blue: 'mavi',
  green: 'yeşil',
  orange: 'turuncu',
  purple: 'mor',
};

const SHAPE_FORMS: Record<ShapeKind, { nom: string; abl: string; dat: string }> = {
  circle: { nom: 'daire', abl: 'daireden', dat: 'daireye' },
  square: { nom: 'kare', abl: 'kareden', dat: 'kareye' },
  triangle: { nom: 'üçgen', abl: 'üçgenden', dat: 'üçgene' },
  star: { nom: 'yıldız', abl: 'yıldızdan', dat: 'yıldıza' },
  diamond: { nom: 'elmas', abl: 'elmastan', dat: 'elmasa' },
  arrow: { nom: 'ok', abl: 'oktan', dat: 'oka' },
};

const ROTATION_NAMES: Record<Rotation, string> = {
  0: 'yukarı bakan',
  90: 'sağa bakan',
  180: 'aşağı bakan',
  270: 'sola bakan',
};

/** Şeklin erişilebilirlik için Türkçe okunuşu. */
export function describeFigure(
  figure: Figure,
  gramCase: 'nom' | 'abl' | 'dat' = 'nom',
  includeDirection = false,
  includeColor = true,
): string {
  const { shape, color, rotation } = figure;
  const hasDir = shape === 'arrow' || (shape === 'triangle' && (rotation !== 0 || includeDirection));
  const parts: string[] = [];
  if (hasDir) parts.push(ROTATION_NAMES[rotation]);
  if (includeColor) parts.push(COLOR_NAMES[color]);
  parts.push(SHAPE_FORMS[shape][gramCase]);
  return parts.join(' ');
}

const FIGURE_STROKES: Record<ColorKey, string> = {
  red: '#9E2318',
  blue: '#114F82',
  green: '#006B4E',
  orange: '#B57100',
  purple: '#61248F',
};

const star = Array.from({ length: 10 }, (_, i) => {
  const r = i % 2 ? 19 : 42;
  const a = (Math.PI / 5) * i - Math.PI / 2;
  return `${50 + r * Math.cos(a)},${54 + r * Math.sin(a)}`;
}).join(' ');

const POINTS = {
  triangle: '50,12 85,88 15,88',
  diamond: '50,10 83,50 50,90 17,50',
  arrow: '50,10 88,48 64,48 64,90 36,90 36,48 12,48',
  star,
};

export function FigureView({ figure, size }: { figure: Figure; size: number }) {
  const fill = FIGURE_COLORS[figure.color];
  const stroke = FIGURE_STROKES[figure.color];
  const { shape } = figure;
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      <G transform={`rotate(${figure.rotation} 50 50)`}>
        {shape === 'circle' && (
          <Circle cx={50} cy={50} r={37} fill={fill} stroke={stroke} strokeWidth={3.5} />
        )}
        {shape === 'square' && (
          <Rect x={15} y={15} width={70} height={70} rx={10} fill={fill} stroke={stroke} strokeWidth={3.5} />
        )}
        {shape !== 'circle' && shape !== 'square' && (
          <Polygon points={POINTS[shape]} fill={fill} stroke={stroke} strokeWidth={3.5} strokeLinejoin="round" />
        )}
      </G>
    </Svg>
  );
}
