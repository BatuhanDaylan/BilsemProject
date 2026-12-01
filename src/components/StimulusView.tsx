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

export function GridView({ grid, size }: { grid: Grid; size: number }) {
  const cell = size / grid.size;
  return (
    <View style={{ width: size, height: size, flexDirection: 'row', flexWrap: 'wrap' }}>
      {Array.from({ length: grid.size * grid.size }, (_, i) => (
        <View key={i} style={{ width: cell, height: cell, padding: 2 }}>
          <View style={[styles.gridCell, grid.lit.includes(i) && { backgroundColor: C.lit, borderColor: C.lit }]} />
        </View>
      ))}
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
    return (
      <View style={{ width: size * 3 + 16, flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {stimulus.cells.map((f, i) => figureCell(f, i, size))}
      </View>
    );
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
  return <GridView grid={stimulus.grid} size={Math.min(stimW, unit * 3.2)} />;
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
  gridCell: { flex: 1, borderRadius: 8, borderWidth: 2, borderColor: C.border, backgroundColor: C.card },
});
