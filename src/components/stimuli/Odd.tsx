import Svg, { Circle, G, Polygon, Rect } from 'react-native-svg';

import type { ColorKey, OddItem, OddShapeKind, Rotation, ShapeKind } from '@/core/types';

import { FIGURE_COLORS } from '../theme';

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

const SHAPE_NAMES: Record<OddShapeKind, string> = {
  circle: 'daire',
  square: 'kare',
  triangle: 'üçgen',
  star: 'yıldız',
  diamond: 'elmas',
  arrow: 'ok',
  pentagon: 'beşgen',
  hexagon: 'altıgen',
  stepArrow: 'kıvrık ok',
  flag: 'bayrak',
  fBlock: 'F şekli',
  lBlock: 'L şekli',
};

const ROTATION_NAMES: Record<Rotation, string> = {
  0: 'yukarı bakan',
  90: 'sağa bakan',
  180: 'aşağı bakan',
  270: 'sola bakan',
};

const starPts: [number, number][] = Array.from({ length: 10 }, (_, i) => {
  const r = i % 2 ? 19 : 42;
  const a = (Math.PI / 5) * i - Math.PI / 2;
  return [50 + r * Math.cos(a), 54 + r * Math.sin(a)];
});

const regularPolygonPts = (sides: number, r = 39): [number, number][] =>
  Array.from({ length: sides }, (_, i) => {
    const a = ((Math.PI * 2) / sides) * i - Math.PI / 2;
    return [50 + r * Math.cos(a), 50 + r * Math.sin(a)];
  });

const POLYGON_PTS: Record<Exclude<OddShapeKind, 'circle' | 'square'>, readonly [number, number][]> = {
  triangle: [
    [50, 12],
    [85, 88],
    [15, 88],
  ],
  diamond: [
    [50, 10],
    [83, 50],
    [50, 90],
    [17, 50],
  ],
  arrow: [
    [50, 10],
    [88, 48],
    [64, 48],
    [64, 90],
    [36, 90],
    [36, 48],
    [12, 48],
  ],
  pentagon: regularPolygonPts(5),
  hexagon: regularPolygonPts(6),
  stepArrow: [
    [20, 82],
    [20, 32],
    [56, 32],
    [56, 16],
    [86, 42],
    [56, 68],
    [56, 52],
    [38, 52],
    [38, 82],
  ],
  flag: [
    [24, 14],
    [84, 30],
    [38, 48],
    [38, 86],
    [24, 86],
  ],
  fBlock: [
    [24, 14],
    [76, 14],
    [76, 32],
    [42, 32],
    [42, 44],
    [66, 44],
    [66, 60],
    [42, 60],
    [42, 86],
    [24, 86],
  ],
  lBlock: [
    [24, 14],
    [44, 14],
    [44, 68],
    [78, 68],
    [78, 86],
    [24, 86],
  ],
  star: starPts,
};

const toPointsAttr = (pts: readonly [number, number][], mirrored: boolean) =>
  pts.map(([x, y]) => `${(mirrored ? 100 - x : x).toFixed(1)},${y.toFixed(1)}`).join(' ');

const CENTER_DOTS: Record<number, readonly [number, number][]> = {
  1: [[50, 50]],
  2: [
    [39, 50],
    [61, 50],
  ],
  3: [
    [50, 36],
    [38, 60],
    [62, 60],
  ],
  4: [
    [39, 39],
    [61, 39],
    [39, 61],
    [61, 61],
  ],
  5: [
    [37, 37],
    [63, 37],
    [50, 50],
    [37, 63],
    [63, 63],
  ],
  6: [
    [39, 34],
    [61, 34],
    [39, 50],
    [61, 50],
    [39, 66],
    [61, 66],
  ],
};

const TRIANGLE_DOTS: Record<number, readonly [number, number][]> = {
  1: [[50, 62]],
  2: [
    [41, 68],
    [59, 68],
  ],
  3: [
    [50, 46],
    [39, 72],
    [61, 72],
  ],
  4: [
    [50, 42],
    [41, 61],
    [59, 61],
    [50, 76],
  ],
  5: [
    [50, 38],
    [41, 56],
    [59, 56],
    [35, 75],
    [65, 75],
  ],
  6: [
    [50, 36],
    [42, 54],
    [58, 54],
    [34, 73],
    [50, 73],
    [66, 73],
  ],
};

function renderInnerShape(kind: ShapeKind, outerShape: OddShapeKind, stroke: string) {
  const cx = 50;
  const cy = outerShape === 'triangle' ? 62 : 50;
  const scale = outerShape === 'triangle' ? 0.36 : 0.44;
  const transform = `translate(${cx} ${cy}) scale(${scale}) translate(-50 -50)`;

  if (kind === 'circle') {
    return (
      <G transform={transform}>
        <Circle cx={50} cy={50} r={37} fill="#FFFFFF" stroke={stroke} strokeWidth={6} />
      </G>
    );
  }
  if (kind === 'square') {
    return (
      <G transform={transform}>
        <Rect x={15} y={15} width={70} height={70} rx={10} fill="#FFFFFF" stroke={stroke} strokeWidth={6} />
      </G>
    );
  }
  return (
    <G transform={transform}>
      <Polygon
        points={toPointsAttr(POLYGON_PTS[kind], false)}
        fill="#FFFFFF"
        stroke={stroke}
        strokeWidth={6}
        strokeLinejoin="round"
      />
    </G>
  );
}

/** Farklı olanı bul öğesinin erişilebilirlik için Türkçe okunuşu. */
export function describeOddItem(item: OddItem): string {
  const parts: string[] = [];
  if (item.rotation !== 0) parts.push(ROTATION_NAMES[item.rotation]);
  if (item.mirrored) parts.push('ayna görüntüsü');
  if (item.hollow) parts.push('içi boş');
  parts.push(COLOR_NAMES[item.color]);
  parts.push(SHAPE_NAMES[item.shape]);
  if (item.dots > 0) parts.push(`${item.dots} noktalı`);
  if (item.innerShape) parts.push(`içinde ${SHAPE_NAMES[item.innerShape]}`);
  return parts.join(' ');
}

export function OddItemView({ item, size }: { item: OddItem; size: number }) {
  const fill = item.hollow ? '#FFFFFF' : FIGURE_COLORS[item.color];
  const stroke = item.hollow ? FIGURE_COLORS[item.color] : FIGURE_STROKES[item.color];
  const strokeWidth = item.hollow ? 7.5 : 3.5;
  const dots = item.dots > 0 ? (item.shape === 'triangle' ? TRIANGLE_DOTS[item.dots] : CENTER_DOTS[item.dots]) : undefined;
  const dotR = item.shape === 'triangle' ? 4.2 : 4.8;

  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      <G transform={`rotate(${item.rotation} 50 50)`}>
        {item.shape === 'circle' ? (
          <Circle cx={50} cy={50} r={37} fill={fill} stroke={stroke} strokeWidth={strokeWidth} />
        ) : item.shape === 'square' ? (
          <Rect x={15} y={15} width={70} height={70} rx={10} fill={fill} stroke={stroke} strokeWidth={strokeWidth} />
        ) : (
          <Polygon
            points={toPointsAttr(POLYGON_PTS[item.shape], item.mirrored)}
            fill={fill}
            stroke={stroke}
            strokeWidth={strokeWidth}
            strokeLinejoin="round"
          />
        )}
        {item.innerShape ? renderInnerShape(item.innerShape, item.shape, stroke) : null}
        {dots
          ? dots.map(([dx, dy], i) => (
              <Circle key={i} cx={dx} cy={dy} r={dotR} fill="#FFFFFF" stroke={stroke} strokeWidth={1.6} />
            ))
          : null}
      </G>
    </Svg>
  );
}
