import { StyleSheet, Text, View } from 'react-native';
import Svg, { Line, Polyline } from 'react-native-svg';

import type { CipherEntry, Figure } from '@/core/types';

import { describeFigure, FigureView } from '../FigureView';
import { C, R, S, SHADOW, T, useLayout } from '../theme';

function StepArrow({ width = 22 }: { width?: number }) {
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

/** Yer değiştirme kodu: örnek diziler (from → to) ve soru dizisi (query → ?). */
export function CipherSwapStimulusView({
  examples,
  query,
}: {
  examples: { from: Figure[]; to: Figure[] }[];
  query: Figure[];
}) {
  const { stimW } = useLayout();
  const len = query.length;
  const figGap = len >= 4 ? 3 : 5;
  const arrowW = 22;
  const innerW = Math.max(240, stimW - 28);
  // Her satırda 2*len şekil + aradaki boşluklar + ok: 412 px genişlikte taşmaz.
  const figPx = Math.max(24, Math.min(40, Math.floor((innerW - arrowW - 20 - figGap * (len * 2 - 2)) / (len * 2))));
  const qBoxW = len * figPx + (len - 1) * figGap;
  const label = `Yer değiştirme kodu. ${examples.length} örnek ve ${len} şekillik soru dizisi.`;

  return (
    <View accessible accessibilityLabel={label} style={[styles.wrap, { maxWidth: stimW }]}>
      {examples.map((ex, idx) => (
        <View key={idx} style={[styles.swapRow, { maxWidth: stimW }]}>
          <View style={[styles.seqBox, { gap: figGap }]}>
            {ex.from.map((f, i) => (
              <FigureView key={i} figure={f} size={figPx} />
            ))}
          </View>
          <StepArrow width={arrowW} />
          <View style={[styles.seqBox, { gap: figGap }]}>
            {ex.to.map((f, i) => (
              <FigureView key={i} figure={f} size={figPx} />
            ))}
          </View>
        </View>
      ))}

      <View style={[styles.swapRow, styles.swapRowQuery, { maxWidth: stimW }]}>
        <View style={[styles.seqBox, { gap: figGap }]}>
          {query.map((f, i) => (
            <FigureView key={i} figure={f} size={figPx} />
          ))}
        </View>
        <StepArrow width={arrowW} />
        <View style={[styles.qBox, { width: qBoxW, height: Math.max(36, figPx + 4) }]}>
          <Text style={[styles.qMark, { fontSize: Math.round(figPx * 0.62) }]}>?</Text>
        </View>
      </View>
    </View>
  );
}

/** Çok aşamalı şifre: 1. tablo (sembol → sayı), 2. tablo (sayı → ok/renk) ve soru dizisi. */
export function CipherMultiStepStimulusView({
  step1,
  step2,
  query,
}: {
  step1: CipherEntry[];
  step2: { digit: number; figure: Figure }[];
  query: Figure[];
}) {
  const { stimW } = useLayout();
  const n = step1.length;
  const gap = 6;
  const innerW = Math.max(240, stimW - 24);
  const cardW = Math.max(58, Math.min(82, Math.floor((innerW - gap * (n - 1)) / n)));
  const figPx = Math.max(24, Math.min(34, Math.round(cardW * 0.42)));
  const digitPx = Math.max(16, Math.min(22, Math.round(cardW * 0.28)));
  const queryFigPx = Math.max(32, Math.min(44, Math.floor((innerW - 70 - 6 * (query.length - 1)) / query.length)));

  const label = `Çok aşamalı şifre. Birinci tablo: ${step1
    .map((e) => `${describeFigure(e.figure)} eşittir ${e.digit}`)
    .join(', ')}. İkinci tablo: ${step2
    .map((e) => `${e.digit} eşittir ${describeFigure(e.figure, 'nom', true)}`)
    .join(', ')}.`;

  return (
    <View accessible accessibilityLabel={label} style={[styles.wrap, { maxWidth: stimW }]}>
      <View style={[styles.tableBox, { maxWidth: stimW }]}>
        <Text style={styles.tableTitle}>1. Tablo</Text>
        <View style={[styles.tableRow, { gap }]}>
          {step1.map((entry, i) => (
            <View key={i} style={[styles.entryCard, { width: cardW }]}>
              <FigureView figure={entry.figure} size={figPx} />
              <Text style={styles.eqSign}>→</Text>
              <Text style={[styles.digitText, { fontSize: digitPx }]}>{entry.digit}</Text>
            </View>
          ))}
        </View>
      </View>

      <View style={[styles.tableBox, { maxWidth: stimW }]}>
        <Text style={styles.tableTitle}>2. Tablo</Text>
        <View style={[styles.tableRow, { gap }]}>
          {step2.map((entry, i) => (
            <View key={i} style={[styles.entryCard, { width: cardW }]}>
              <Text style={[styles.digitText, { fontSize: digitPx }]}>{entry.digit}</Text>
              <Text style={styles.eqSign}>→</Text>
              <FigureView figure={entry.figure} size={figPx} />
            </View>
          ))}
        </View>
      </View>

      <View style={[styles.queryPill, { maxWidth: stimW }]}>
        <View style={[styles.seqBox, { gap: 6 }]}>
          {query.map((f, i) => (
            <FigureView key={i} figure={f} size={queryFigPx} />
          ))}
        </View>
        <StepArrow width={22} />
        <Text style={styles.queryQ}>?</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    gap: S.sm,
  },
  swapRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: C.card,
    borderRadius: R.md,
    borderWidth: 2,
    borderColor: C.border,
    paddingHorizontal: 10,
    paddingVertical: 8,
    ...SHADOW.card,
  },
  swapRowQuery: {
    backgroundColor: C.accentSoft,
    borderColor: C.accent,
  },
  seqBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  qBox: {
    backgroundColor: C.card,
    borderRadius: R.sm,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: C.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  qMark: {
    color: C.accent,
    fontWeight: '800',
  },
  tableBox: {
    backgroundColor: C.surface,
    borderRadius: R.md,
    borderWidth: 1.5,
    borderColor: C.borderStrong,
    paddingHorizontal: 8,
    paddingVertical: 6,
    gap: 4,
    alignItems: 'center',
  },
  tableTitle: {
    ...T.caption,
    fontWeight: '700',
    color: C.muted,
  },
  tableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  entryCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    backgroundColor: C.card,
    borderRadius: R.sm,
    borderWidth: 1.5,
    borderColor: C.border,
    paddingVertical: 5,
    paddingHorizontal: 3,
  },
  eqSign: {
    fontSize: 13,
    fontWeight: '800',
    color: C.muted,
  },
  digitText: {
    fontWeight: '800',
    color: C.text,
    fontVariant: ['tabular-nums'],
  },
  queryPill: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: C.accentSoft,
    borderRadius: R.md,
    borderWidth: 2,
    borderColor: C.accent,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  queryQ: {
    fontSize: 22,
    fontWeight: '800',
    color: C.accent,
  },
});
