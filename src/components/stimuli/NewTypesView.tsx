import { StyleSheet, Text, View } from 'react-native';
import Svg, { Polygon } from 'react-native-svg';

import type { Cell, DiffCell, EmojiItem, Figure, Grid } from '@/core/types';

import { describeFigure, FigureView } from '../FigureView';
import { C, R, SHADOW, useLayout } from '../theme';
import { EmojiGlyph } from './RelationView';

/** Konum Hafızası: ızgarada numaralı hücreler (uyaran ve seçenek aynı çizim). */
export function SpanGridView({ size, order, px }: { size: number; order: number[]; px: number }) {
  const cell = px / size;
  return (
    <View
      accessible
      accessibilityLabel={`${size}x${size} ızgara, sırayla: ${order.map((i) => `${Math.floor(i / size) + 1}. satır ${(i % size) + 1}. sütun`).join(', ')}`}
      style={{ width: px, height: px, flexDirection: 'row', flexWrap: 'wrap' }}
    >
      {Array.from({ length: size * size }, (_, i) => {
        const n = order.indexOf(i);
        return (
          <View key={i} style={{ width: cell, height: cell, padding: 2 }}>
            <View style={[styles.cell, n >= 0 && styles.cellLit]}>
              {n >= 0 ? <Text style={[styles.num, { fontSize: cell * 0.55 }]}>{n + 1}</Text> : null}
            </View>
          </View>
        );
      })}
    </View>
  );
}

export const describeSpanGrid = (size: number, order: number[]) =>
  `${size}x${size} ızgara, ${order.length} numaralı kutu`;

function DiffPanel({ rows, cols, cells, px }: { rows: number; cols: number; cells: DiffCell[]; px: number }) {
  const cell = px / cols;
  return (
    <View style={[styles.panel, { width: px + 8, padding: 4 }]}>
      {Array.from({ length: rows }, (_, r) => (
        <View key={r} style={{ flexDirection: 'row' }}>
          {cells.slice(r * cols, r * cols + cols).map((c, i) => (
            <View key={i} style={{ width: cell, height: cell, alignItems: 'center', justifyContent: 'center' }}>
              {c ? <FigureView figure={{ shape: c.shape, color: c.color, rotation: c.rotation }} size={cell * 0.8 * c.scale} /> : null}
            </View>
          ))}
        </View>
      ))}
    </View>
  );
}

/** Fark Bulma: iki resim yan yana (dar ekranda da sığacak boyutta). */
export function DifferenceStimulusView({ rows, cols, left, right }: { rows: number; cols: number; left: DiffCell[]; right: DiffCell[] }) {
  const { stimW } = useLayout();
  const px = Math.min(170, (stimW - 40) / 2);
  return (
    <View accessible accessibilityLabel={`İki resim, her biri ${rows}x${cols} şekil`} style={styles.pair}>
      <DiffPanel rows={rows} cols={cols} cells={left} px={px} />
      <DiffPanel rows={rows} cols={cols} cells={right} px={px} />
    </View>
  );
}

/** Biçim Sabitliği: kare hücrelerden şekil; scale çizim boyutunu değiştirir (kutu sabit). */
export function ScaledShapeView({ cells, scale, px }: { cells: Cell[]; scale: number; px: number }) {
  const rows = Math.max(...cells.map(([r]) => r)) + 1;
  const cols = Math.max(...cells.map(([, c]) => c)) + 1;
  // max(satır, sütun) döndürmeyle değişmez: seçenekler arasında görünen boyut yalnızca scale ile orantılı.
  const unit = ((px * 0.92) / (Math.max(rows, cols) * 1.6)) * scale;
  return (
    <View
      accessible
      accessibilityLabel={`${cells.length} kareden şekil`}
      style={{ width: px, height: px, alignItems: 'center', justifyContent: 'center' }}
    >
      <View style={{ width: cols * unit, height: rows * unit }}>
        {cells.map(([r, c]) => (
          <View key={`${r}.${c}`} style={[styles.square, { left: c * unit, top: r * unit, width: unit, height: unit }]} />
        ))}
      </View>
    </View>
  );
}

const STAR_PTS = Array.from({ length: 10 }, (_, i) => {
  const r = i % 2 ? 18 : 40;
  const a = (Math.PI / 5) * i - Math.PI / 2;
  return `${(50 + r * Math.cos(a)).toFixed(1)},${(50 + r * Math.sin(a)).toFixed(1)}`;
}).join(' ');

/** Konum Hafızası (işaretli kutular): ızgarada yıldızla işaretli kutular. */
export function SpanMarkedView({ grid, px }: { grid: Grid; px: number }) {
  const cell = px / grid.size;
  const litSet = new Set(grid.lit);
  return (
    <View
      accessible
      accessibilityLabel={`${grid.size}x${grid.size} ızgara, ${grid.lit.length} işaretli kutu`}
      style={{ width: px, height: px, flexDirection: 'row', flexWrap: 'wrap' }}
    >
      {Array.from({ length: grid.size * grid.size }, (_, i) => {
        const lit = litSet.has(i);
        return (
          <View key={i} style={{ width: cell, height: cell, padding: 2 }}>
            <View style={[styles.cell, lit && styles.cellLit]}>
              {lit ? (
                <Svg width={cell * 0.56} height={cell * 0.56} viewBox="0 0 100 100">
                  <Polygon points={STAR_PTS} fill="#FFFFFF" />
                </Svg>
              ) : null}
            </View>
          </View>
        );
      })}
    </View>
  );
}

/** Konum Hafızası (şekillerin yerleri): ızgarada belirli kutulara yerleştirilmiş renkli şekiller. */
export function SpanShapesView({
  size,
  items,
  px,
}: {
  size: number;
  items: { cell: number; figure: Figure }[];
  px: number;
}) {
  const cell = px / size;
  const byCell = new Map(items.map((it) => [it.cell, it.figure]));
  const label = `${size}x${size} ızgara, şekiller: ${items
    .map((it) => `${Math.floor(it.cell / size) + 1}. satır ${(it.cell % size) + 1}. sütunda ${describeFigure(it.figure)}`)
    .join(', ')}`;
  return (
    <View accessible accessibilityLabel={label} style={{ width: px, height: px, flexDirection: 'row', flexWrap: 'wrap' }}>
      {Array.from({ length: size * size }, (_, i) => {
        const fig = byCell.get(i);
        return (
          <View key={i} style={{ width: cell, height: cell, padding: 2 }}>
            <View style={[styles.cell, fig && styles.cellShape]}>
              {fig ? <FigureView figure={fig} size={cell * 0.72} /> : null}
            </View>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  cell: {
    flex: 1,
    borderRadius: R.sm - 4,
    borderWidth: 2,
    borderColor: C.borderStrong,
    backgroundColor: C.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cellLit: { backgroundColor: C.lit, borderColor: C.primaryDark },
  cellShape: { backgroundColor: C.card, borderColor: C.border },
  num: { fontWeight: '900', color: '#fff' }, // mor kutuda koyu rakam okunmuyordu
  panel: { borderWidth: 2, borderColor: C.border, borderRadius: R.md, backgroundColor: C.card },
  pair: { flexDirection: 'row', gap: 8, justifyContent: 'center' },
  square: { position: 'absolute', backgroundColor: C.lit, borderWidth: 1.5, borderColor: C.primaryDark },
  whereCell: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 0.75,
    borderColor: C.border,
    borderRadius: 4,
  },
  whereBadge: {
    position: 'absolute',
    top: 1,
    left: 2,
    backgroundColor: C.accentSoft,
    borderRadius: 4,
    paddingHorizontal: 3,
    zIndex: 1,
  },
  whereBadgeText: { fontSize: 10, fontWeight: '800', color: C.accent },
  ornamentFrame: {
    backgroundColor: C.card,
    borderRadius: R.lg,
    borderWidth: 2,
    borderColor: C.border,
    alignItems: 'center',
    justifyContent: 'center',
    ...SHADOW.card,
  },
  ornamentCol: { alignItems: 'center', justifyContent: 'center' },
  ornamentRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
});

function WherePanel({
  rows,
  cols,
  cells,
  px,
  numbered,
}: {
  rows: number;
  cols: number;
  cells: (EmojiItem | null)[];
  px: number;
  numbered: boolean;
}) {
  const cell = Math.floor(px / cols);
  return (
    <View style={[styles.panel, { width: cell * cols + 10, padding: 4 }]}>
      {Array.from({ length: rows }, (_, r) => (
        <View key={r} style={{ flexDirection: 'row' }}>
          {cells.slice(r * cols, r * cols + cols).map((item, c) => {
            const idx = r * cols + c;
            return (
              <View key={c} style={[styles.whereCell, { width: cell, height: cell }]}>
                {numbered ? (
                  <View style={styles.whereBadge}>
                    <Text style={styles.whereBadgeText}>{idx + 1}</Text>
                  </View>
                ) : null}
                {item ? <EmojiGlyph item={item} boxSize={Math.max(20, cell - 4)} /> : null}
              </View>
            );
          })}
        </View>
      ))}
    </View>
  );
}

/** Fark Bulma (değişen yer): sol normal, sağda numaralı iki resim ızgarası. */
export function DifferenceWhereStimulusView({
  rows,
  cols,
  left,
  right,
}: {
  rows: number;
  cols: number;
  left: (EmojiItem | null)[];
  right: (EmojiItem | null)[];
}) {
  const { stimW } = useLayout();
  const px = Math.min(176, Math.floor((stimW - 32) / 2));
  return (
    <View
      accessible
      accessibilityLabel={`Yan yana iki ${rows}x${cols} resim ızgarası, sağdakinde kutular 1'den ${rows * cols}'e numaralı`}
      style={styles.pair}
    >
      <WherePanel rows={rows} cols={cols} cells={left} px={px} numbered={false} />
      <WherePanel rows={rows} cols={cols} cells={right} px={px} numbered />
    </View>
  );
}

export function describeOrnament(items: Figure[]): string {
  return `Süsleme: ${items.map((f) => describeFigure(f)).join(', ')}`;
}

/** Fark Bulma (tıpatıp aynısı / farklı süsleme): 3-5 şekilden oluşan simetrik yerleşimli süsleme. */
export function OrnamentView({
  items,
  size,
  framed = false,
}: {
  items: Figure[];
  size: number;
  framed?: boolean;
}) {
  const n = items.length;
  const rows: Figure[][] =
    n <= 3
      ? [items.slice(0, 1), items.slice(1, 3)]
      : n === 4
        ? [items.slice(0, 2), items.slice(2, 4)]
        : [items.slice(0, 2), items.slice(2, 3), items.slice(3, 5)];
  const figSize = Math.round(size * (n >= 5 ? 0.27 : 0.36));
  const gap = Math.max(3, Math.round(size * 0.04));

  return (
    <View
      accessible
      accessibilityLabel={describeOrnament(items)}
      style={[
        styles.ornamentCol,
        framed && styles.ornamentFrame,
        { width: size, height: size, gap },
      ]}
    >
      {rows.map((row, r) => (
        <View key={r} style={[styles.ornamentRow, { gap }]}>
          {row.map((fig, c) => (
            <FigureView key={c} figure={fig} size={figSize} />
          ))}
        </View>
      ))}
    </View>
  );
}
