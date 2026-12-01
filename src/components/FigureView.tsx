import Svg, { Circle, G, Polygon, Rect } from 'react-native-svg';

import type { Figure } from '@/core/types';

import { FIGURE_COLORS } from './theme';

const star = Array.from({ length: 10 }, (_, i) => {
  const r = i % 2 ? 18 : 42;
  const a = (Math.PI / 5) * i - Math.PI / 2;
  return `${50 + r * Math.cos(a)},${54 + r * Math.sin(a)}`;
}).join(' ');

const POINTS = {
  triangle: '50,10 90,86 10,86',
  diamond: '50,6 92,50 50,94 8,50',
  arrow: '50,8 88,48 64,48 64,92 36,92 36,48 12,48',
  star,
};

export function FigureView({ figure, size }: { figure: Figure; size: number }) {
  const fill = FIGURE_COLORS[figure.color];
  const { shape } = figure;
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      <G transform={`rotate(${figure.rotation} 50 50)`}>
        {shape === 'circle' && <Circle cx={50} cy={50} r={38} fill={fill} />}
        {shape === 'square' && <Rect x={14} y={14} width={72} height={72} rx={8} fill={fill} />}
        {shape !== 'circle' && shape !== 'square' && <Polygon points={POINTS[shape]} fill={fill} />}
      </G>
    </Svg>
  );
}
