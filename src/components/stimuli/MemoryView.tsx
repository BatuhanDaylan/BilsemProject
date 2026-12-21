import { StyleSheet, Text, View } from 'react-native';

import type { EmojiItem } from '@/core/types';

import { C, R, S, SHADOW, useLayout } from '../theme';
import { EmojiGlyph } from './RelationView';

export function describeEmojiSequence(items: EmojiItem[]): string {
  return items.map((x) => x.label).join(', ');
}

export function MemoryItemsStimulusView({ items }: { items: EmojiItem[] }) {
  const { stimW, unit } = useLayout();
  const perRow = items.length <= 3 ? items.length : Math.min(3, Math.ceil(items.length / 2));
  const gap = 10;
  const size = Math.max(60, Math.min(unit * 1.1, (stimW - gap * (perRow - 1)) / perRow));
  const rows = Array.from({ length: Math.ceil(items.length / perRow) }, (_, r) =>
    items.slice(r * perRow, r * perRow + perRow),
  );

  return (
    <View
      accessible
      accessibilityLabel={`Resimler: ${items.map((x) => x.label).join(', ')}`}
      style={[styles.col, { gap }]}
    >
      {rows.map((row, r) => (
        <View key={r} style={[styles.row, { gap }]}>
          {row.map((item, c) => (
            <View key={c} style={[styles.cell, { width: size, height: size }]}>
              <EmojiGlyph item={item} boxSize={size} />
            </View>
          ))}
        </View>
      ))}
    </View>
  );
}

export function MemorySequenceStimulusView({ items }: { items: EmojiItem[] }) {
  const { stimW, unit } = useLayout();
  const n = items.length;
  const gap = 8;
  const size = Math.max(52, Math.min(unit * 0.98, (stimW - gap * (n - 1)) / n));

  return (
    <View
      accessible
      accessibilityLabel={`Sıralı resimler: ${items.map((x, i) => `${i + 1}. ${x.label}`).join(', ')}`}
      style={[styles.row, { gap }]}
    >
      {items.map((item, i) => (
        <View key={i} style={[styles.cell, { width: size, height: size }]}>
          <View style={styles.orderBadge}>
            <Text style={styles.orderText}>{i + 1}</Text>
          </View>
          <EmojiGlyph item={item} boxSize={size * 0.88} />
        </View>
      ))}
    </View>
  );
}

export function MemoryPairsStimulusView({ pairs }: { pairs: [EmojiItem, EmojiItem][] }) {
  const { stimW, unit } = useLayout();
  const perRow = pairs.length <= 2 ? pairs.length : 2;
  const gap = 10;
  const cardW = Math.max(120, Math.min(unit * 2.1, (stimW - gap * (perRow - 1)) / perRow));
  const boxSize = Math.max(46, Math.min(unit * 0.84, (cardW - 36) / 2));
  const rows = Array.from({ length: Math.ceil(pairs.length / perRow) }, (_, r) =>
    pairs.slice(r * perRow, r * perRow + perRow),
  );

  return (
    <View
      accessible
      accessibilityLabel={`Eşli resimler: ${pairs.map(([a, b]) => `${a.label} ve ${b.label}`).join('. ')}`}
      style={[styles.col, { gap }]}
    >
      {rows.map((row, r) => (
        <View key={r} style={[styles.row, { gap }]}>
          {row.map(([a, b], c) => (
            <View key={c} style={[styles.pairCard, { width: cardW }]}>
              <EmojiGlyph item={a} boxSize={boxSize} />
              <Text style={styles.pairLink}>↔</Text>
              <EmojiGlyph item={b} boxSize={boxSize} />
            </View>
          ))}
        </View>
      ))}
    </View>
  );
}

export function MemoryPairQueryView({ query }: { query: EmojiItem }) {
  const { unit } = useLayout();
  const size = Math.max(64, Math.min(92, unit * 1.05));

  return (
    <View accessible accessibilityLabel={`${query.label} ve soru işareti`} style={styles.pairCard}>
      <View style={[styles.cell, { width: size, height: size }]}>
        <EmojiGlyph item={query} boxSize={size} />
      </View>
      <Text style={styles.pairLink}>↔</Text>
      <View style={[styles.cell, styles.cellMissing, { width: size, height: size }]}>
        <Text style={[styles.qmark, { fontSize: Math.round(size * 0.46) }]}>?</Text>
      </View>
    </View>
  );
}

export function EmojiSequenceOptionView({
  items,
  width,
  height,
}: {
  items: EmojiItem[];
  width: number;
  height: number;
}) {
  const n = items.length;
  const gap = n >= 5 ? 2 : 4;
  const boxSize = Math.max(22, Math.min(height * 0.72, (width - 14 - gap * (n - 1)) / n));

  return (
    <View style={[styles.row, { gap }]}>
      {items.map((item, i) => (
        <View key={i} style={{ width: boxSize, height: boxSize, alignItems: 'center', justifyContent: 'center' }}>
          <EmojiGlyph item={item} boxSize={boxSize} />
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  col: { alignItems: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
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
  orderBadge: {
    position: 'absolute',
    top: 3,
    left: 5,
    zIndex: 1,
  },
  orderText: { fontSize: 11, fontWeight: '800', color: C.muted },
  pairCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: S.xs,
    backgroundColor: C.surface,
    borderRadius: R.lg,
    borderWidth: 2,
    borderColor: C.borderStrong,
    paddingHorizontal: S.sm,
    paddingVertical: S.sm,
    ...SHADOW.card,
  },
  pairLink: { fontSize: 18, fontWeight: '800', color: C.accent },
});
