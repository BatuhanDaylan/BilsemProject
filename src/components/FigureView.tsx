import Svg, { Circle, G, Polygon, Rect } from 'react-native-svg';

import type { ColorKey, Figure } from '@/core/types';

import { FIGURE_COLORS } from './theme';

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
