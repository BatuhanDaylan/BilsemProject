import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Line } from 'react-native-svg';

import type { Figure, Grid, Stimulus } from '@/core/types';

import { FigureView } from './FigureView';
import { C, R, S, SHADOW, T, useLayout } from './theme';

function Cell({ size, children }: { size: number; children?: ReactNode }) {
  const missing = children === undefined;
  return (
    <View
      accessible={missing}
      accessibilityLabel={missing ? 'Soru işareti' : undefined}
      style={[styles.cell, missing && styles.cellMissing, { width: size, height: size }]}
    >
      {children ?? <Text style={[styles.qmark, { fontSize: size * 0.46 }]}>?</Text>}
    </View>
  );
}

const figureCell = (f: Figure | null, i: number, size: number) => (
  <Cell key={i} size={size}>
    {f ? <FigureView figure={f} size={size * 0.82} /> : undefined}
  </Cell>
);

/**
 * Satır satır çizilir (flexWrap değil): hücre = boyut/n ondalık çıkınca yuvarlama son hücreyi alt satıra
 * kaydırıyordu (telefonda 3×3 ızgara 2 sütuna dönüp seçeneklerin üstüne biniyordu).
 */
export function Rows<T>({ items, perRow, gap, render }: { items: T[]; perRow: number; gap: number; render: (item: T, i: number) => ReactNode }) {
  const rows = Array.from({ length: Math.ceil(items.length / perRow) }, (_, r) => items.slice(r * perRow, r * perRow + perRow));
  return (
    <View style={{ gap }}>
      {rows.map((row, r) => (
        <View key={r} style={{ flexDirection: 'row', gap }}>
          {row.map((item, c) => render(item, r * perRow + c))}
        </View>
      ))}
    </View>
  );
}

export function GridView({ grid, size }: { grid: Grid; size: number }) {
  const framed = size >= 130;
  const frameInset = framed ? 16 : 0;
  const cell = (size - frameInset) / grid.size;
  const pad = Math.max(1, Math.min(3, Math.round(cell * 0.06)));
  const radius = Math.max(3, Math.min(R.sm - 2, Math.round(cell * 0.16)));
  const borderW = cell < 24 ? 1.5 : 2;
  const litSet = new Set(grid.lit);

  return (
    <View
      accessible
      accessibilityLabel={`${grid.size}x${grid.size} ızgara, ${grid.lit.length} boyalı kutu`}
      style={[{ width: size, height: size }, framed && styles.gridFrame]}
    >
      <Rows
        items={Array.from({ length: grid.size * grid.size }, (_, i) => i)}
        perRow={grid.size}
        gap={0}
        render={(i) => (
          <View key={i} style={{ width: cell, height: cell, padding: pad }}>
            <View
              style={[
                styles.gridCell,
                { borderRadius: radius, borderWidth: borderW },
                litSet.has(i) && styles.gridCellLit,
              ]}
            />
          </View>
        )}
      />
    </View>
  );
}

export function StimulusView({ stimulus }: { stimulus: Stimulus }) {
  const { stimW, unit, landscape, height } = useLayout();

  if (stimulus.type === 'sequence') {
    const n = stimulus.items.length;
    const size = Math.min(unit, (stimW - 8 * n) / n);
    return <View style={styles.row}>{stimulus.items.map((f, i) => figureCell(f, i, size))}</View>;
  }
  if (stimulus.type === 'matrix') {
    const size = Math.min(unit, (stimW - 16) / 3, (landscape ? height - 220 : height * 0.4) / 3);
    return <Rows items={stimulus.cells} perRow={3} gap={8} render={(f, i) => figureCell(f, i, size)} />;
  }
  if (stimulus.type === 'numbers') {
    const n = stimulus.items.length;
    const size = Math.min(unit, (stimW - 8 * n) / n);
    const maxDigits = Math.max(1, ...stimulus.items.map((x) => (x === null ? 1 : String(x).length)));
    const numScale = maxDigits >= 3 ? 0.3 : maxDigits === 2 ? 0.37 : 0.43;
    return (
      <View style={styles.row}>
        {stimulus.items.map((x, i) => (
          <Cell key={i} size={size}>
            {x === null ? undefined : (
              <Text
                style={[styles.num, { fontSize: size * numScale }]}
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.65}
              >
                {x}
              </Text>
            )}
          </Cell>
        ))}
      </View>
    );
  }
  if (stimulus.type === 'text') {
    return (
      <View style={[styles.textCard, { maxWidth: stimW }]}>
        <Text
          style={[
            styles.textBody,
            { fontSize: landscape ? 24 : 21, lineHeight: landscape ? 34 : 30 },
          ]}
        >
          {stimulus.text}
        </Text>
      </View>
    );
  }
  const size = Math.min(stimW, unit * (stimulus.type === 'memory' ? 3.2 : 2.8));
  if (stimulus.type === 'shape' && stimulus.mirrorLine) {
    // Izgara + boşluk + ayna çizgisi + "ayna" etiketi stimW'ye sığmalı (telefonda etiket kenardan taşıyordu).
    const mirrorSize = Math.min(size, stimW - 110);
    const lineHeight = mirrorSize + 12;
    return (
      <View style={styles.mirrorWrap}>
        <GridView grid={stimulus.grid} size={mirrorSize} />
        <View accessible accessibilityLabel="Ayna sağ tarafta" style={styles.mirrorGroup}>
          <View style={[styles.mirrorBar, { height: lineHeight }]}>
            <Svg width={12} height={lineHeight}>
              <Line
                x1={6}
                y1={6}
                x2={6}
                y2={mirrorSize + 6}
                stroke={C.accent}
                strokeWidth={3.5}
                strokeDasharray="7,6"
                strokeLinecap="round"
              />
            </Svg>
          </View>
          <View style={styles.mirrorBadge}>
            <Text style={styles.mirrorLabel}>Ayna</Text>
          </View>
        </View>
      </View>
    );
  }
  return <GridView grid={stimulus.grid} size={size} />;
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 8, justifyContent: 'center' },
  cell: {
    backgroundColor: C.card,
    borderRadius: R.md,
    borderWidth: 2,
    borderBottomWidth: 3,
    borderColor: C.border,
    alignItems: 'center',
    justifyContent: 'center',
    ...SHADOW.card,
  },
  cellMissing: {
    backgroundColor: C.accentSoft,
    borderColor: C.accent,
    borderStyle: 'dashed',
    borderBottomWidth: 2,
    shadowOpacity: 0,
    elevation: 0,
  },
  qmark: { color: C.accent, fontWeight: '800' },
  num: {
    color: C.text,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
    paddingHorizontal: 2,
  },
  textCard: {
    backgroundColor: C.card,
    borderRadius: R.lg,
    borderWidth: 2,
    borderBottomWidth: 4,
    borderColor: C.border,
    padding: S.lg,
    ...SHADOW.card,
  },
  textBody: { fontWeight: '700', color: C.text, textAlign: 'center' },
  mirrorWrap: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  mirrorGroup: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  mirrorBar: {
    width: 12,
    borderRadius: R.pill,
    backgroundColor: C.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mirrorBadge: {
    backgroundColor: C.accentSoft,
    borderColor: C.accent,
    borderWidth: 1.5,
    borderRadius: R.pill,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  mirrorLabel: { ...T.label, color: C.accent },
  gridFrame: {
    backgroundColor: C.card,
    borderRadius: R.md,
    borderWidth: 2,
    borderColor: C.border,
    padding: 6,
    ...SHADOW.card,
  },
  gridCell: {
    flex: 1,
    borderColor: C.borderStrong,
    backgroundColor: C.surface,
  },
  gridCellLit: {
    backgroundColor: C.lit,
    borderColor: C.primaryDark,
  },
});
