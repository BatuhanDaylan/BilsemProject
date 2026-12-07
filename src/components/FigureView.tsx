import { useId } from 'react';
import Svg, { Circle, ClipPath, Defs, G, Line, Path, Polygon, Rect } from 'react-native-svg';

import type {
  AsymmetricPiece,
  ColorKey,
  CompoundShape,
  Corner,
  DotCluster,
  Figure,
  OverlapFigure,
  OverlapPolygon,
  PartStrip,
  Rotation,
  ShapeKind,
  SliceCircle,
} from '@/core/types';

import { C, FIGURE_COLORS } from './theme';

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
  pentagon: { nom: 'beşgen', abl: 'beşgenden', dat: 'beşgene' },
  hexagon: { nom: 'altıgen', abl: 'altıgenden', dat: 'altıgene' },
  stepArrow: { nom: 'kıvrık ok', abl: 'kıvrık oktan', dat: 'kıvrık oka' },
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
  const { shape, color, rotation, strokeColor } = figure;
  const hasDir = shape === 'arrow' || shape === 'stepArrow' || (shape === 'triangle' && (rotation !== 0 || includeDirection));
  const parts: string[] = [];
  if (hasDir) parts.push(ROTATION_NAMES[rotation]);
  if (includeColor && strokeColor) parts.push(`${COLOR_NAMES[strokeColor]} kenarlı`);
  if (includeColor) parts.push(COLOR_NAMES[color]);
  parts.push(SHAPE_FORMS[shape][gramCase]);
  return parts.join(' ');
}

const CORNER_NAMES: Record<Corner, string> = {
  0: 'sağ üst',
  1: 'sağ alt',
  2: 'sol alt',
  3: 'sol üst',
};

export function describeDotCluster(cluster: DotCluster): string {
  return `${CORNER_NAMES[cluster.corner]} köşede ${cluster.count} ${COLOR_NAMES[cluster.color]} nokta`;
}

export function describePartStrip(strip: PartStrip): string {
  return `${strip.rows * 2} parçadan ${strip.visible.length} tanesi görünür`;
}

export function describeCompoundShape(shape: CompoundShape): string {
  return `${shape.layers.length} katmanlı bileşik şekil`;
}

const OVERLAP_POLY_NAMES: Record<OverlapPolygon, string> = {
  diamond: 'eşkenar dörtgen',
  rect: 'dikdörtgen',
  hexagon: 'altıgen',
  pentagon: 'beşgen',
};

export function describeOverlapFigure(figure: OverlapFigure): string {
  const region = figure.fill === 'diff' ? 'dış bölgeler boyalı' : 'kesişim bölgesi boyalı';
  return `Kesişen iki ${COLOR_NAMES[figure.color]} ${OVERLAP_POLY_NAMES[figure.shape]}, ${region}`;
}

export function describeSliceCircle(circle: SliceCircle): string {
  let lit = 0;
  for (let i = 0; i < circle.slices; i++) {
    if ((circle.mask & (1 << i)) !== 0) lit++;
  }
  return `${circle.slices} dilimli ${COLOR_NAMES[circle.color]} daire, ${lit} dilim boyalı`;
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

const regularPolygon = (sides: number, r = 39) =>
  Array.from({ length: sides }, (_, i) => {
    const a = ((Math.PI * 2) / sides) * i - Math.PI / 2;
    return `${(50 + r * Math.cos(a)).toFixed(1)},${(50 + r * Math.sin(a)).toFixed(1)}`;
  }).join(' ');

const POINTS = {
  triangle: '50,12 85,88 15,88',
  diamond: '50,10 83,50 50,90 17,50',
  arrow: '50,10 88,48 64,48 64,90 36,90 36,48 12,48',
  pentagon: regularPolygon(5),
  hexagon: regularPolygon(6),
  stepArrow: '20,82 20,32 56,32 56,16 86,42 56,68 56,52 38,52 38,82',
  star,
};

export function FigureView({ figure, size }: { figure: Figure; size: number }) {
  const fill = FIGURE_COLORS[figure.color];
  const stroke = figure.strokeColor ? FIGURE_COLORS[figure.strokeColor] : FIGURE_STROKES[figure.color];
  const strokeWidth = figure.strokeColor ? 9 : 3.5;
  const { shape } = figure;
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      <G transform={`rotate(${figure.rotation} 50 50)`}>
        {shape === 'circle' && (
          <Circle cx={50} cy={50} r={37} fill={fill} stroke={stroke} strokeWidth={strokeWidth} />
        )}
        {shape === 'square' && (
          <Rect x={15} y={15} width={70} height={70} rx={10} fill={fill} stroke={stroke} strokeWidth={strokeWidth} />
        )}
        {shape !== 'circle' && shape !== 'square' && (
          <Polygon points={POINTS[shape]} fill={fill} stroke={stroke} strokeWidth={strokeWidth} strokeLinejoin="round" />
        )}
      </G>
    </Svg>
  );
}

const DOT_TEMPLATES: Record<number, readonly [number, number][]> = {
  1: [[0.5, 0.5]],
  2: [
    [0.25, 0.25],
    [0.75, 0.75],
  ],
  3: [
    [0.22, 0.22],
    [0.5, 0.5],
    [0.78, 0.78],
  ],
  4: [
    [0.25, 0.25],
    [0.75, 0.25],
    [0.25, 0.75],
    [0.75, 0.75],
  ],
  5: [
    [0.22, 0.22],
    [0.78, 0.22],
    [0.5, 0.5],
    [0.22, 0.78],
    [0.78, 0.78],
  ],
  6: [
    [0.25, 0.2],
    [0.75, 0.2],
    [0.25, 0.5],
    [0.75, 0.5],
    [0.25, 0.8],
    [0.75, 0.8],
  ],
};

const CORNER_ORIGINS: Record<Corner, readonly [number, number]> = {
  0: [51, 5],
  1: [51, 51],
  2: [5, 51],
  3: [5, 5],
};

export function DotClusterView({ cluster, size }: { cluster: DotCluster; size: number }) {
  const [ox, oy] = CORNER_ORIGINS[cluster.corner];
  const pts = DOT_TEMPLATES[cluster.count] ?? DOT_TEMPLATES[1];
  const fill = FIGURE_COLORS[cluster.color];
  const stroke = FIGURE_STROKES[cluster.color];
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      <Line x1={50} y1={6} x2={50} y2={94} stroke={C.border} strokeWidth={1.2} opacity={0.55} />
      <Line x1={6} y1={50} x2={94} y2={50} stroke={C.border} strokeWidth={1.2} opacity={0.55} />
      {pts.map(([u, v], i) => (
        <Circle
          key={i}
          cx={ox + 4 + u * 36}
          cy={oy + 4 + v * 36}
          r={4.6}
          fill={fill}
          stroke={stroke}
          strokeWidth={1.4}
        />
      ))}
    </Svg>
  );
}

export function PartStripView({ strip, size }: { strip: PartStrip; size: number }) {
  const visible = new Set(strip.visible);
  const bandH = 84 / strip.rows;
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      <Rect x={18} y={8} width={64} height={84} rx={4} fill={C.surface} stroke={C.borderStrong} strokeWidth={1.5} />
      {Array.from({ length: strip.rows }, (_, r) => {
        const y0 = 8 + r * bandH;
        const y1 = y0 + bandH;
        const leftIdx = 2 * r;
        const rightIdx = 2 * r + 1;
        return (
          <G key={r}>
            {visible.has(leftIdx) ? (
              <Polygon
                points={`18,${y0} 18,${y1} 82,${y1}`}
                fill={FIGURE_COLORS[strip.colors[0]]}
                stroke={FIGURE_STROKES[strip.colors[0]]}
                strokeWidth={1.2}
                strokeLinejoin="round"
              />
            ) : null}
            {visible.has(rightIdx) ? (
              <Polygon
                points={`18,${y0} 82,${y0} 82,${y1}`}
                fill={FIGURE_COLORS[strip.colors[1]]}
                stroke={FIGURE_STROKES[strip.colors[1]]}
                strokeWidth={1.2}
                strokeLinejoin="round"
              />
            ) : null}
            <Rect x={18} y={y0} width={64} height={bandH} fill="none" stroke={C.border} strokeWidth={1} />
          </G>
        );
      })}
    </Svg>
  );
}

const PIECE_POLYGONS: Record<AsymmetricPiece, readonly (readonly [number, number])[]> = {
  rightTri: [
    [10, 10],
    [90, 90],
    [10, 90],
  ],
  step: [
    [10, 15],
    [55, 15],
    [55, 52],
    [90, 52],
    [90, 88],
    [10, 88],
  ],
  flag: [
    [14, 12],
    [88, 12],
    [72, 34],
    [88, 56],
    [30, 56],
    [30, 88],
    [14, 88],
  ],
  bevel: [
    [10, 12],
    [58, 12],
    [90, 46],
    [90, 88],
    [10, 88],
  ],
};

export function CompoundShapeView({ shape, size }: { shape: CompoundShape; size: number }) {
  const n = shape.layers.length;
  const padX = 8;
  const padY = 6;
  const gap = 4;
  const bandW = 100 - 2 * padX;
  const bandH = (100 - 2 * padY - (n - 1) * gap) / n;

  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      {shape.layers.map((layer, i) => {
        const topY = padY + i * (bandH + gap);
        const pts = PIECE_POLYGONS[layer.piece]
          .map(([px, py]) => {
            const tx = layer.flipX ? 100 - px : px;
            const ty = layer.flipY ? 100 - py : py;
            const x = padX + (tx / 100) * bandW;
            const y = topY + (ty / 100) * bandH;
            return `${x.toFixed(1)},${y.toFixed(1)}`;
          })
          .join(' ');
        return (
          <Polygon
            key={i}
            points={pts}
            fill={FIGURE_COLORS[layer.color]}
            stroke={FIGURE_STROKES[layer.color]}
            strokeWidth={2.5}
            strokeLinejoin="round"
          />
        );
      })}
    </Svg>
  );
}

function polygonPath(sides: number, cx: number, cy: number, r: number): string {
  const pts = Array.from({ length: sides }, (_, i) => {
    const a = ((Math.PI * 2) / sides) * i - Math.PI / 2;
    return `${(cx + r * Math.cos(a)).toFixed(1)} ${(cy + r * Math.sin(a)).toFixed(1)}`;
  });
  return `M ${pts.join(' L ')} Z`;
}

function overlapPaths(shape: OverlapPolygon): [string, string] {
  if (shape === 'diamond') {
    const mk = (cx: number, cy: number) =>
      `M ${cx} ${cy - 33} L ${cx + 28} ${cy} L ${cx} ${cy + 33} L ${cx - 28} ${cy} Z`;
    return [mk(36, 50), mk(64, 50)];
  }
  if (shape === 'rect') {
    const mk = (cx: number, cy: number) =>
      `M ${cx - 23} ${cy - 21} L ${cx + 23} ${cy - 21} L ${cx + 23} ${cy + 21} L ${cx - 23} ${cy + 21} Z`;
    return [mk(38, 43), mk(62, 57)];
  }
  if (shape === 'hexagon') {
    return [polygonPath(6, 36, 50, 28), polygonPath(6, 64, 50, 28)];
  }
  return [polygonPath(5, 36, 51, 29), polygonPath(5, 64, 51, 29)];
}

export function OverlapFigureView({ figure, size }: { figure: OverlapFigure; size: number }) {
  const clipId = `ov-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const [p1, p2] = overlapPaths(figure.shape);
  const fill = FIGURE_COLORS[figure.color];
  const stroke = FIGURE_STROKES[figure.color];

  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      {figure.fill === 'diff' ? (
        <Path d={`${p1} ${p2}`} fill={fill} fillRule="evenodd" />
      ) : (
        <>
          <Defs>
            <ClipPath id={clipId}>
              <Path d={p1} />
            </ClipPath>
          </Defs>
          <Path d={p2} fill={fill} clipPath={`url(#${clipId})`} />
        </>
      )}
      <Path d={p1} fill="none" stroke={stroke} strokeWidth={2.5} strokeLinejoin="round" />
      <Path d={p2} fill="none" stroke={stroke} strokeWidth={2.5} strokeLinejoin="round" />
    </Svg>
  );
}

export function SliceCircleView({ circle, size }: { circle: SliceCircle; size: number }) {
  const fill = FIGURE_COLORS[circle.color];
  const stroke = FIGURE_STROKES[circle.color];
  const step = (Math.PI * 2) / circle.slices;
  const r = 40;
  const cx = 50;
  const cy = 50;

  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      {Array.from({ length: circle.slices }, (_, i) => {
        const a0 = -Math.PI / 2 + i * step;
        const a1 = a0 + step;
        const x0 = cx + r * Math.cos(a0);
        const y0 = cy + r * Math.sin(a0);
        const x1 = cx + r * Math.cos(a1);
        const y1 = cy + r * Math.sin(a1);
        const lit = (circle.mask & (1 << i)) !== 0;
        const d = `M ${cx} ${cy} L ${x0.toFixed(2)} ${y0.toFixed(2)} A ${r} ${r} 0 0 1 ${x1.toFixed(2)} ${y1.toFixed(2)} Z`;
        return <Path key={i} d={d} fill={lit ? fill : C.card} />;
      })}
      {Array.from({ length: circle.slices }, (_, i) => {
        const a = -Math.PI / 2 + i * step;
        return (
          <Line
            key={`l-${i}`}
            x1={cx}
            y1={cy}
            x2={(cx + r * Math.cos(a)).toFixed(2)}
            y2={(cy + r * Math.sin(a)).toFixed(2)}
            stroke={stroke}
            strokeWidth={2}
          />
        );
      })}
      <Circle cx={cx} cy={cy} r={r} fill="none" stroke={stroke} strokeWidth={2.5} />
    </Svg>
  );
}
