import type { ReactNode } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import Svg, { Line, Polyline } from 'react-native-svg';

import type { EmojiItem, Figure } from '@/core/types';

import { describeFigure, FigureView } from '../FigureView';
import { PICTURE_IMAGES } from '../pictureImages';
import { C, R, SHADOW, useLayout } from '../theme';

export function describeEmoji(item: EmojiItem): string {
  return item.label;
}

export function EmojiGlyph({ item, boxSize }: { item: EmojiItem; boxSize: number }) {
  // En az 28; ama küçük kutuda (sıra şıkları) kutudan taşıp kırpılmasın.
  const fontSize = Math.round(Math.min(boxSize * 0.78, Math.max(28, boxSize * 0.56)));
  const source = item.image ? PICTURE_IMAGES[item.image] : undefined;
  if (source) {
    const side = Math.round(boxSize * 0.78);
    return <Image source={source} style={{ width: side, height: side, borderRadius: R.sm }} resizeMode="contain" />;
  }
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
      <EmojiGlyph item={item} boxSize={item.name ? size * 0.78 : size} />
      {item.name ? (
        <Text style={styles.caption} numberOfLines={1} adjustsFontSizeToFit>
          {item.name}
        </Text>
      ) : null}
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

/**
 * Resimli sözel mantık sorusu: üstte sahne ve kavramlar (ör. 4 meyve), altta isimli karakterler, en altta metin
 * (sesli okunur; 2-3. sınıf okuyabilir). 1. sınıf karakterleri ve kavramları resimden tanır.
 */
export function StoryStimulusView({
  text,
  scene,
  cast,
  things,
}: {
  text: string;
  scene?: EmojiItem;
  cast: EmojiItem[];
  things: EmojiItem[];
}) {
  const { stimW, unit, landscape } = useLayout();
  const gap = 8;
  const perRow = Math.max(cast.length, things.length + (scene ? 1 : 0), 4);
  const size = Math.max(52, Math.min(unit * 0.9, (stimW - gap * (perRow - 1)) / perRow));
  const top = scene ? [scene, ...things] : things;
  return (
    <View style={[styles.storyWrap, { maxWidth: stimW }]}>
      {top.length ? (
        <View
          accessible
          accessibilityLabel={top.map((t) => t.label).join(', ')}
          style={[styles.row, { gap, flexWrap: 'wrap' }]}
        >
          {top.map((t, i) => (
            <View key={i} style={[styles.cell, i === 0 && scene ? styles.sceneCell : null, { width: size, height: size }]}>
              <EmojiGlyph item={t} boxSize={size} />
            </View>
          ))}
        </View>
      ) : null}
      <View
        accessible
        accessibilityLabel={`Kişiler: ${cast.map((c) => c.label).join(', ')}`}
        style={[styles.row, { gap, flexWrap: 'wrap' }]}
      >
        {cast.map((c, i) => (
          <View key={i} style={[styles.castCard, { width: size, minHeight: size * 1.18 }]}>
            <EmojiGlyph item={c} boxSize={size * 0.8} />
            <Text style={styles.caption} numberOfLines={1} adjustsFontSizeToFit>
              {c.name ?? c.label}
            </Text>
          </View>
        ))}
      </View>
      <Text style={[styles.storyText, { fontSize: landscape ? 19 : 17, lineHeight: landscape ? 27 : 24 }]}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  storyWrap: { alignItems: 'center', gap: 12, alignSelf: 'center', width: '100%' },
  sceneCell: { backgroundColor: C.accentSoft, borderColor: C.accent },
  castCard: {
    backgroundColor: C.card,
    borderRadius: R.md,
    borderWidth: 2,
    borderBottomWidth: 3,
    borderColor: C.border,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 4,
    ...SHADOW.card,
  },
  caption: { fontSize: 14, fontWeight: '800', color: C.text, textAlign: 'center', paddingHorizontal: 2 },
  storyText: { color: C.text, fontWeight: '600', textAlign: 'left', alignSelf: 'stretch' },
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
