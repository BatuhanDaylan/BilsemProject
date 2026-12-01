import { StyleSheet, Text, View } from 'react-native';

import type { Figure, Grid, Stimulus } from '@/core/types';

import { FigureView } from './FigureView';
import { C, useLayout } from './theme';

function Cell({ size, children }: { size: number; children?: React.ReactNode }) {
  return (
    <View style={[styles.cell, { width: size, height: size }]}>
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
export function Rows<T>({ items, perRow, gap, render }: { items: T[]; perRow: number; gap: number; render: (item: T, i: number) => React.ReactNode }) {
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
          <View style={[styles.gridCell, grid.lit.includes(i) && { backgroundColor: C.lit, borderColor: C.lit }]} />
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
    borderRadius: 14,
    borderWidth: 2,
    borderColor: C.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  qmark: { color: C.accent, fontWeight: '800' },
  num: { color: C.text, fontWeight: '700' },
  textCard: { backgroundColor: C.card, borderRadius: 18, borderWidth: 2, borderColor: C.border, padding: 24 },
  textBody: { fontSize: 26, lineHeight: 36, fontWeight: '700', color: C.text, textAlign: 'center' },
  mirror: { width: 0, borderLeftWidth: 4, borderStyle: 'dashed', borderColor: C.accent },
  mirrorLabel: { fontSize: 16, color: C.accent, fontWeight: '700' },
  gridCell: { flex: 1, borderRadius: 8, borderWidth: 2, borderColor: C.border, backgroundColor: C.card },
});
