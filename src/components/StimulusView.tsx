import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import type { Figure, Grid, Stimulus } from '@/core/types';

import { FigureView } from './FigureView';
import { C, R, S, SHADOW, T, useLayout } from './theme';

function Cell({ size, children }: { size: number; children?: ReactNode }) {
  const missing = children === undefined;
  return (
    <View style={[styles.cell, missing && styles.cellMissing, { width: size, height: size }]}>
      {children ?? <Text style={[styles.qmark, { fontSize: size * 0.5 }]}>?</Text>}
    </View>
  );
}

const figureCell = (f: Figure | null, i: number, size: number) => (
  <Cell key={i} size={size}>
    {f ? <FigureView figure={f} size={size * 0.75} /> : undefined}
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
  const cell = size / grid.size;
  return (
    <Rows
      items={Array.from({ length: grid.size * grid.size }, (_, i) => i)}
      perRow={grid.size}
      gap={0}
      render={(i) => (
        <View key={i} style={{ width: cell, height: cell, padding: 2 }}>
          <View style={[styles.gridCell, grid.lit.includes(i) && styles.gridCellLit]} />
        </View>
      )}
    />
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
    return (
      <View style={styles.row}>
        {stimulus.items.map((x, i) => (
          <Cell key={i} size={size}>
            {x === null ? undefined : <Text style={[styles.num, { fontSize: size * 0.4 }]}>{x}</Text>}
          </Cell>
        ))}
      </View>
    );
  }
  if (stimulus.type === 'text') {
    return (
      <View style={[styles.textCard, { maxWidth: stimW }]}>
        <Text style={styles.textBody}>{stimulus.text}</Text>
      </View>
    );
  }
  const size = Math.min(stimW, unit * (stimulus.type === 'memory' ? 3.2 : 2.8));
  if (stimulus.type === 'shape' && stimulus.mirrorLine) {
    // Izgara + boşluk + ayna çizgisi + "ayna" etiketi stimW'ye sığmalı (telefonda etiket kenardan taşıyordu).
    const mirrorSize = Math.min(size, stimW - 110);
    return (
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
        <GridView grid={stimulus.grid} size={mirrorSize} />
        <View style={[styles.mirror, { height: mirrorSize * 1.1 }]} />
        <Text style={styles.mirrorLabel}>ayna</Text>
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
  },
  qmark: { color: C.accent, fontWeight: '800' },
  num: { color: C.text, fontWeight: '800' },
  textCard: {
    backgroundColor: C.card,
    borderRadius: R.lg,
    borderWidth: 2,
    borderBottomWidth: 4,
    borderColor: C.border,
    padding: S.lg,
    ...SHADOW.card,
  },
  textBody: { fontSize: 25, lineHeight: 35, fontWeight: '700', color: C.text, textAlign: 'center' },
  mirror: { width: 0, borderLeftWidth: 4, borderStyle: 'dashed', borderColor: C.accent },
  mirrorLabel: { ...T.label, color: C.accent },
  gridCell: {
    flex: 1,
    borderRadius: R.sm - 2,
    borderWidth: 2,
    borderColor: C.border,
    backgroundColor: C.card,
  },
  gridCellLit: {
    backgroundColor: C.lit,
    borderColor: C.primaryDark,
  },
});
