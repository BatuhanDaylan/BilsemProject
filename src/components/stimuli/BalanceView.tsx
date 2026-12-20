import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, G, Line, Path, Polygon, Rect } from 'react-native-svg';

import type { BalanceScale, ColorKey, Figure, ShapeKind } from '@/core/types';

import { describeFigure } from '../FigureView';
import { C, FIGURE_COLORS, R, SHADOW, useLayout } from '../theme';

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

const POINTS: Record<Exclude<ShapeKind, 'circle' | 'square'>, string> = {
  triangle: '50,12 85,88 15,88',
  diamond: '50,10 83,50 50,90 17,50',
  arrow: '50,10 88,48 64,48 64,90 36,90 36,48 12,48',
  pentagon: regularPolygon(5),
  hexagon: regularPolygon(6),
  stepArrow: '20,82 20,32 56,32 56,16 86,42 56,68 56,52 38,52 38,82',
  star,
};

function SvgFigureGlyph({ figure, x, y, size }: { figure: Figure; x: number; y: number; size: number }) {
  const fill = FIGURE_COLORS[figure.color];
  const stroke = figure.strokeColor ? FIGURE_COLORS[figure.strokeColor] : FIGURE_STROKES[figure.color];
  const strokeWidth = figure.strokeColor ? 9 : 4.2;
  const scale = size / 100;
  const { shape } = figure;
  return (
    <G transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${scale.toFixed(4)}) rotate(${figure.rotation} 50 50)`}>
      {shape === 'circle' ? (
        <Circle cx={50} cy={50} r={37} fill={fill} stroke={stroke} strokeWidth={strokeWidth} />
      ) : shape === 'square' ? (
        <Rect x={15} y={15} width={70} height={70} rx={10} fill={fill} stroke={stroke} strokeWidth={strokeWidth} />
      ) : (
        <Polygon points={POINTS[shape]} fill={fill} stroke={stroke} strokeWidth={strokeWidth} strokeLinejoin="round" />
      )}
    </G>
  );
}

function panItemSize(count: number): number {
  if (count <= 1) return 34;
  if (count === 2) return 30;
  if (count === 3) return 27;
  if (count === 4) return 23;
  return 19.5;
}

function PanFiguresRow({ items, centerX, baselineY }: { items: readonly Figure[]; centerX: number; baselineY: number }) {
  const n = items.length;
  const itemSize = panItemSize(n);
  const gap = n <= 3 ? 4 : 2;
  const totalW = n * itemSize + Math.max(0, n - 1) * gap;
  const startX = centerX - totalW / 2;
  const y = baselineY - itemSize;

  return (
    <>
      {items.map((fig, idx) => (
        <SvgFigureGlyph key={idx} figure={fig} x={startX + idx * (itemSize + gap)} y={y} size={itemSize} />
      ))}
    </>
  );
}

function BalanceScaleSvg({
  left,
  right,
  width,
  height,
  isQuery,
}: {
  left: readonly Figure[];
  right?: readonly Figure[];
  width: number;
  height: number;
  isQuery: boolean;
}) {
  return (
    <Svg width={width} height={height} viewBox="0 0 300 84">
      <Polygon
        points="150,58 136,80 164,80"
        fill={isQuery ? C.accentSoft : C.surface}
        stroke={isQuery ? C.accent : C.borderStrong}
        strokeWidth={2.5}
        strokeLinejoin="round"
      />
      <Line x1={26} y1={58} x2={274} y2={58} stroke={C.text} strokeWidth={4} strokeLinecap="round" />
      <Line x1={72} y1={50} x2={72} y2={58} stroke={C.text} strokeWidth={3.5} />
      <Line x1={228} y1={50} x2={228} y2={58} stroke={C.text} strokeWidth={3.5} />
      <Rect x={14} y={46} width={116} height={5} rx={2.5} fill={C.borderStrong} stroke={C.text} strokeWidth={1.2} />
      <Rect
        x={170}
        y={46}
        width={116}
        height={5}
        rx={2.5}
        fill={isQuery ? C.accent : C.borderStrong}
        stroke={isQuery ? C.accent : C.text}
        strokeWidth={1.2}
      />

      <PanFiguresRow items={left} centerX={72} baselineY={44} />

      {right ? (
        <PanFiguresRow items={right} centerX={228} baselineY={44} />
      ) : (
        <G>
          <Rect
            x={196}
            y={8}
            width={64}
            height={34}
            rx={9}
            fill={C.accentSoft}
            stroke={C.accent}
            strokeWidth={2.2}
            strokeDasharray="4,3"
          />
          <Path
            d="M 222.5 19 C 222.5 14.5, 233.5 14.5, 233.5 19.5 C 233.5 23, 228 24, 228 27.5"
            fill="none"
            stroke={C.accent}
            strokeWidth={3}
            strokeLinecap="round"
          />
          <Circle cx={228} cy={34} r={2} fill={C.accent} />
        </G>
      )}
    </Svg>
  );
}

export function describeBalancePan(items: readonly Figure[]): string {
  return items.map((f) => describeFigure(f)).join(', ');
}

export function describeBalanceStimulus(scales: readonly BalanceScale[], queryLeft: readonly Figure[]): string {
  const given = scales
    .map((s, idx) => `${idx + 1}. terazi: sol kefede ${describeBalancePan(s.left)}, sağ kefede ${describeBalancePan(s.right)}`)
    .join('. ');
  return `Denge terazileri. ${given}. Soru terazisi: sol kefede ${describeBalancePan(queryLeft)}, sağ kefede soru işareti.`;
}

export function BalanceStimulusView({ scales, queryLeft }: { scales: BalanceScale[]; queryLeft: Figure[] }) {
  const { stimW, landscape, height } = useLayout();
  const totalScales = scales.length + 1;
  const gap = totalScales >= 3 ? 6 : 10;
  const maxH = landscape ? height - 180 : height * 0.44;
  const perScaleH = Math.max(54, Math.min(84, (maxH - gap * (totalScales - 1) - 16) / totalScales));
  const svgW = Math.max(220, Math.min(stimW - 18, 316, perScaleH * (300 / 84)));
  const svgH = Math.round(svgW * (84 / 300));

  return (
    <View accessible accessibilityLabel={describeBalanceStimulus(scales, queryLeft)} style={[styles.wrap, { gap }]}>
      {scales.map((sc, i) => (
        <View key={i} style={styles.card}>
          <BalanceScaleSvg left={sc.left} right={sc.right} width={svgW} height={svgH} isQuery={false} />
        </View>
      ))}
      <View style={[styles.card, styles.queryCard]}>
        <BalanceScaleSvg left={queryLeft} width={svgW} height={svgH} isQuery />
      </View>
    </View>
  );
}

export function BalancePanView({ items, size }: { items: Figure[]; size: number }) {
  const n = items.length;
  const positions: readonly [number, number, number][] = (() => {
    if (n <= 1) return [[26, 20, 48]];
    if (n === 2)
      return [
        [10, 26, 38],
        [52, 26, 38],
      ];
    if (n === 3)
      return [
        [34, 12, 32],
        [15, 48, 32],
        [53, 48, 32],
      ];
    if (n === 4)
      return [
        [16, 13, 31],
        [53, 13, 31],
        [16, 49, 31],
        [53, 49, 31],
      ];
    return [
      [21, 16, 26],
      [53, 16, 26],
      [9, 50, 26],
      [37, 50, 26],
      [65, 50, 26],
    ];
  })();

  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      <Line x1={12} y1={86} x2={88} y2={86} stroke={C.borderStrong} strokeWidth={3.5} strokeLinecap="round" />
      {items.slice(0, 5).map((fig, idx) => {
        const [x, y, s] = positions[idx];
        return <SvgFigureGlyph key={idx} figure={fig} x={x} y={y} size={s} />;
      })}
    </Svg>
  );
}

export function BalanceEquationStimulusView({
  equations,
  query,
}: {
  equations: { left: Figure[]; total: number }[];
  query: Figure[];
}) {
  const { stimW } = useLayout();
  const figSize = Math.max(30, Math.min(40, Math.floor((stimW - 140) / 3)));
  const label = `Birim eşitliği. ${equations
    .map((e) => `${describeBalancePan(e.left)} toplamı ${e.total}`)
    .join('. ')}. Soru: ${describeBalancePan(query)} kaç eder?`;

  const renderRow = (left: Figure[], total: number | null, key: string) => {
    const isQuery = total === null;
    return (
      <View key={key} style={[styles.eqRow, isQuery ? styles.queryCard : undefined]}>
        {left.map((fig, idx) => (
          <View key={idx} style={styles.eqItem}>
            {idx > 0 ? <Text style={styles.eqOp}>+</Text> : null}
            <Svg width={figSize} height={figSize} viewBox="0 0 100 100">
              <SvgFigureGlyph figure={fig} x={0} y={0} size={100} />
            </Svg>
          </View>
        ))}
        <Text style={styles.eqOp}>=</Text>
        <View style={[styles.eqResult, isQuery ? styles.eqResultQuery : undefined]}>
          <Text style={[styles.eqNum, isQuery ? styles.eqNumQuery : undefined]}>{isQuery ? '?' : total}</Text>
        </View>
      </View>
    );
  };

  return (
    <View accessible accessibilityLabel={label} style={[styles.wrap, { gap: 8, maxWidth: stimW }]}>
      {equations.map((eq, i) => renderRow(eq.left, eq.total, `eq-${i}`))}
      {renderRow(query, null, 'query')}
    </View>
  );
}

const styles = StyleSheet.create({
  eqRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: C.card,
    borderRadius: R.md,
    borderWidth: 2,
    borderColor: C.border,
    paddingHorizontal: 14,
    paddingVertical: 8,
    ...SHADOW.card,
  },
  eqItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  eqOp: {
    fontSize: 22,
    fontWeight: '800',
    color: C.muted,
  },
  eqResult: {
    minWidth: 40,
    height: 38,
    borderRadius: R.sm,
    backgroundColor: C.surface,
    borderWidth: 1.5,
    borderColor: C.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
  eqResultQuery: {
    backgroundColor: C.accentSoft,
    borderColor: C.accent,
    borderStyle: 'dashed',
  },
  eqNum: {
    fontSize: 22,
    fontWeight: '800',
    color: C.text,
    fontVariant: ['tabular-nums'],
  },
  eqNumQuery: {
    color: C.accent,
  },
  wrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  card: {
    backgroundColor: C.card,
    borderRadius: R.md,
    borderWidth: 2,
    borderColor: C.border,
    paddingHorizontal: 8,
    paddingVertical: 4,
    alignItems: 'center',
    justifyContent: 'center',
    ...SHADOW.card,
  },
  queryCard: {
    borderColor: C.accent,
  },
});
