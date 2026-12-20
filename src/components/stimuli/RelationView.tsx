import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Line, Polyline } from 'react-native-svg';

import type { EmojiItem, Figure } from '@/core/types';

import { describeFigure, FigureView } from '../FigureView';
import { C, R, SHADOW, useLayout } from '../theme';

export function describeEmoji(item: EmojiItem): string {
  return item.label;
}

function EmojiGlyph({ item, boxSize }: { item: EmojiItem; boxSize: number }) {
  const fontSize = Math.max(28, Math.round(boxSize * 0.56));
  return (
    <Text
      style={[styles.glyph, { fontSize, lineHeight: Math.round(fontSize * 1.18) }]}
      allowFontScaling={false}
    >
      {item.emoji}
    </Text>
  );
}

export function EmojiOptionView({ item, size }: { item: EmojiItem; size: number }) {
  return (
    <View accessible accessibilityLabel={describeEmoji(item)} style={styles.optionWrap}>
      <EmojiGlyph item={item} boxSize={size} />
    </View>
  );
}

function EmojiCell({ item, size }: { item: EmojiItem | null; size: number }) {
  const missing = item === null;
  const content: ReactNode = item ? <EmojiGlyph item={item} boxSize={size} /> : undefined;
  return (
    <View
      accessible={missing}
      accessibilityLabel={missing ? 'Soru işareti' : undefined}
      style={[styles.cell, missing ? styles.cellMissing : undefined, { width: size, height: size }]}
    >
      {content ?? <Text style={[styles.qmark, { fontSize: Math.round(size * 0.46) }]}>?</Text>}
    </View>
  );
}

function RelationArrow({ width }: { width: number }) {
  const height = Math.round(width * 0.64);
  return (
    <Svg width={width} height={height} viewBox="0 0 44 28">
      <Line x1={4} y1={14} x2={36} y2={14} stroke={C.accent} strokeWidth={4.5} strokeLinecap="round" />
      <Polyline
        points="26,5 38,14 26,23"
        fill="none"
        stroke={C.accent}
        strokeWidth={4.5}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export function EmojiAnalogyStimulusView({
  a,
  b,
  c,
}: {
  a: EmojiItem;
  b: EmojiItem;
  c: EmojiItem;
}) {
  const { stimW, unit, landscape, height } = useLayout();
  const arrowW = 40;
  const colGap = 12;
  const rowGap = 14;
  const maxW = (stimW - arrowW - colGap * 2) / 2;
  const maxH = ((landscape ? height - 220 : height * 0.38) - rowGap) / 2;
  const size = Math.max(58, Math.min(unit * 1.1, maxW, maxH));
  const label = `Üst sıra: ${a.label} ile ${b.label}. Alt sıra: ${c.label} ile soru işareti.`;

  return (
    <View accessible accessibilityLabel={label} style={[styles.analogyWrap, { gap: rowGap }]}>
      <View style={[styles.row, { gap: colGap }]}>
        <EmojiCell item={a} size={size} />
        <RelationArrow width={arrowW} />
        <EmojiCell item={b} size={size} />
      </View>
      <View style={[styles.row, { gap: colGap }]}>
        <EmojiCell item={c} size={size} />
        <RelationArrow width={arrowW} />
        <EmojiCell item={null} size={size} />
      </View>
    </View>
  );
}

export function EmojiSequenceStimulusView({ items }: { items: (EmojiItem | null)[] }) {
  const { stimW, unit } = useLayout();
  const n = items.length;
  const arrowW = 28;
  const gap = 8;
  const arrows = Math.max(0, n - 1);
  const gaps = Math.max(0, n + arrows - 1);
  const size = Math.max(54, Math.min(unit * 0.98, (stimW - arrows * arrowW - gaps * gap) / n));
  const label = `Süreç dizisi: ${items.map((x) => (x ? x.label : 'soru işareti')).join(', ')}.`;

  return (
    <View accessible accessibilityLabel={label} style={[styles.row, { gap }]}>
      {items.map((item, i) => (
        <View key={i} style={[styles.row, { gap }]}>
          <EmojiCell item={item} size={size} />
          {i < n - 1 ? <RelationArrow width={arrowW} /> : null}
        </View>
      ))}
    </View>
  );
}

export function FigurePairsStimulusView({ examples }: { examples: [Figure, Figure][] }) {
  const { stimW, unit } = useLayout();
  const figSize = Math.max(42, Math.min(unit * 0.78, Math.floor((stimW - 60) / 4)));
  const label = `Örnek şekil ikilileri: ${examples
    .map(([a, b], i) => `${i + 1}. ikili: ${describeFigure(a)} ve ${describeFigure(b)}`)
    .join('. ')}.`;

  return (
    <View accessible accessibilityLabel={label} style={[styles.row, { gap: 12, flexWrap: 'wrap' }]}>
      {examples.map(([a, b], idx) => (
        <View key={idx} style={styles.pairCard}>
          <FigureView figure={a} size={figSize} />
          <FigureView figure={b} size={figSize} />
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  pairCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: C.card,
    borderRadius: R.lg,
    borderWidth: 2,
    borderBottomWidth: 3,
    borderColor: C.border,
    paddingHorizontal: 12,
    paddingVertical: 10,
    ...SHADOW.card,
  },
  optionWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  analogyWrap: {
    alignItems: 'center',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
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
  glyph: {
    textAlign: 'center',
  },
  qmark: {
    color: C.accent,
    fontWeight: '800',
  },
});
