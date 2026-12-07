import { StyleSheet, View } from 'react-native';
import Svg, { Circle, G, Polygon, Rect } from 'react-native-svg';

import type { SubgridCell, SubgridColor, SubgridPatch, SubgridSymbol } from '@/core/types';

import { C, FIGURE_COLORS, R, SHADOW } from '../theme';

const SUBGRID_HEX: Record<SubgridColor, string> = {
  red: FIGURE_COLORS.red,
  blue: FIGURE_COLORS.blue,
  green: FIGURE_COLORS.green,
  orange: FIGURE_COLORS.orange,
  purple: FIGURE_COLORS.purple,
  pink: '#D8318A',
  navy: '#24346E',
  brown: '#8B5A2B',
};

const COLOR_NAMES: Record<SubgridColor, string> = {
  red: 'kırmızı',
  blue: 'mavi',
  green: 'yeşil',
  orange: 'turuncu',
  purple: 'mor',
  pink: 'pembe',
  navy: 'lacivert',
  brown: 'kahverengi',
};

const SYMBOL_NAMES: Record<SubgridSymbol, string> = {
  dot: 'nokta',
  triangle: 'üçgen',
  diamond: 'elmas',
  star4: 'dört köşeli yıldız',
  star5: 'beş köşeli yıldız',
};

function starPoints(tips: number, outerR: number, innerR: number): string {
  return Array.from({ length: tips * 2 }, (_, i) => {
    const r = i % 2 === 0 ? outerR : innerR;
    const a = (Math.PI / tips) * i - Math.PI / 2;
    return `${(r * Math.cos(a)).toFixed(1)},${(r * Math.sin(a)).toFixed(1)}`;
  }).join(' ');
}

const STAR4_POINTS = starPoints(4, 31, 11);
const STAR5_POINTS = starPoints(5, 31, 13);
const SYMBOL_STROKE = 'rgba(36, 31, 54, 0.28)';

function SymbolGlyph({ symbol }: { symbol: SubgridSymbol }) {
  if (symbol === 'dot') {
    return <Circle cx={0} cy={0} r={21} fill="#FFFFFF" stroke={SYMBOL_STROKE} strokeWidth={3} />;
  }
  if (symbol === 'triangle') {
    return (
      <Polygon
        points="0,-27 26,22 -26,22"
        fill="#FFFFFF"
        stroke={SYMBOL_STROKE}
        strokeWidth={3}
        strokeLinejoin="round"
      />
    );
  }
  if (symbol === 'diamond') {
    return (
      <Polygon
        points="0,-28 24,0 0,28 -24,0"
        fill="#FFFFFF"
        stroke={SYMBOL_STROKE}
        strokeWidth={3}
        strokeLinejoin="round"
      />
    );
  }
  return (
    <Polygon
      points={symbol === 'star4' ? STAR4_POINTS : STAR5_POINTS}
      fill="#FFFFFF"
      stroke={SYMBOL_STROKE}
      strokeWidth={3}
      strokeLinejoin="round"
    />
  );
}

function SubgridSvg({ size, cells, viewSize }: { size: number; cells: readonly SubgridCell[]; viewSize: number }) {
  const cell = 100 / size;
  const strokeWidth = size >= 5 ? 1.3 : 1.8;

  return (
    <Svg width={viewSize} height={viewSize} viewBox="0 0 100 100">
      {cells.map((item, idx) => {
        const r = Math.floor(idx / size);
        const c = idx % size;
        const x = c * cell;
        const y = r * cell;
        const cx = x + cell / 2;
        const cy = y + cell / 2;
        const scale = (cell / 100).toFixed(4);
        return (
          <G key={idx}>
            <Rect
              x={x}
              y={y}
              width={cell}
              height={cell}
              rx={size === 2 ? 4 : 2}
              fill={SUBGRID_HEX[item.color]}
              stroke={C.card}
              strokeWidth={strokeWidth}
            />
            {item.symbol ? (
              <G transform={`translate(${cx.toFixed(2)} ${cy.toFixed(2)}) scale(${scale})`}>
                <SymbolGlyph symbol={item.symbol} />
              </G>
            ) : null}
          </G>
        );
      })}
    </Svg>
  );
}

export function describeSubgrid(size: number, cells: readonly SubgridCell[]): string {
  const symbolCount = cells.filter((c) => c.symbol !== undefined).length;
  return symbolCount > 0
    ? `${size}x${size} renkli desen ızgarası, ${symbolCount} hücrede beyaz sembol var`
    : `${size}x${size} renkli desen ızgarası`;
}

export function describeSubgridPatch(cells: SubgridPatch): string {
  const parts = cells.map((c) => (c.symbol ? `${COLOR_NAMES[c.color]} ${SYMBOL_NAMES[c.symbol]}` : COLOR_NAMES[c.color]));
  return `2x2 parça: ${parts.join(', ')}`;
}

export function SubgridStimulusView({
  size,
  cells,
  viewSize,
}: {
  size: number;
  cells: SubgridCell[];
  viewSize: number;
}) {
  const inner = Math.max(48, viewSize - 12);
  return (
    <View
      accessible
      accessibilityLabel={describeSubgrid(size, cells)}
      style={[styles.frame, { width: viewSize, height: viewSize }]}
    >
      <SubgridSvg size={size} cells={cells} viewSize={inner} />
    </View>
  );
}

export function SubgridPatchView({ cells, size }: { cells: SubgridPatch; size: number }) {
  return <SubgridSvg size={2} cells={cells} viewSize={size} />;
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
