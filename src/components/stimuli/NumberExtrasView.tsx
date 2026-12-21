import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Line, Polygon, Polyline, Rect } from 'react-native-svg';

import type { ColorKey, Figure, ShapeNumberPoly } from '@/core/types';

import { describeFigure, FigureView } from '../FigureView';
import { C, FIGURE_COLORS, R, S, SHADOW, T, useLayout } from '../theme';

const FIGURE_STROKES: Record<ColorKey, string> = {
  red: '#9E2318',
  blue: '#114F82',
  green: '#006B4E',
  orange: '#B57100',
  purple: '#61248F',
};

const regularPoly = (sides: number, r = 40) =>
  Array.from({ length: sides }, (_, i) => {
    const a = ((Math.PI * 2) / sides) * i - Math.PI / 2;
    return `${(50 + r * Math.cos(a)).toFixed(1)},${(50 + r * Math.sin(a)).toFixed(1)}`;
  }).join(' ');

const POLY_POINTS: Record<ShapeNumberPoly, string> = {
  triangle: '50,10 88,86 12,86',
  square: '14,14 86,14 86,86 14,86',
  pentagon: regularPoly(5),
  hexagon: regularPoly(6),
};

function SmallArrow({ width = 26 }: { width?: number }) {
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

/** 3×3 sayı tablosu (tablo kuralı). */
export function NumberTableStimulusView({ cells }: { cells: (number | null)[] }) {
  const { stimW, unit, landscape, height } = useLayout();
  const size = Math.max(52, Math.min(unit * 0.96, (stimW - 24) / 3, (landscape ? height - 220 : height * 0.36) / 3));
  const label = `3x3 sayı tablosu: ${cells.map((v) => (v === null ? 'soru işareti' : v)).join(', ')}`;

  return (
    <View accessible accessibilityLabel={label} style={styles.tableFrame}>
      {[0, 1, 2].map((r) => (
        <View key={r} style={styles.tableRow}>
          {[0, 1, 2].map((c) => {
            const val = cells[r * 3 + c];
            const missing = val === null;
            return (
              <View
                key={c}
                style={[styles.numCell, missing ? styles.cellMissing : undefined, { width: size, height: size }]}
              >
                <Text
                  style={[
                    missing ? styles.qmark : styles.numText,
                    { fontSize: Math.round(size * (missing ? 0.46 : 0.4)) },
                  ]}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                >
                  {missing ? '?' : val}
                </Text>
              </View>
            );
          })}
        </View>
      ))}
    </View>
  );
}

/** Sayı makinesi: giriş → [makine] → çıkış örnekleri ve soru satırı. */
export function NumberMachineStimulusView({
  examples,
  queryInput,
}: {
  examples: { input: number; output: number }[];
  queryInput: number;
}) {
  const { stimW } = useLayout();
  const boxSize = Math.max(44, Math.min(54, Math.floor((stimW - 120) / 3)));
  const label = `Sayı makinesi. ${examples.map((e) => `${e.input} girer ${e.output} çıkar`).join('. ')}. ${queryInput} girerse ne çıkar?`;

  const renderRow = (input: number, output: number | null, key: string) => {
    const isQuery = output === null;
    return (
      <View key={key} style={[styles.machineRow, isQuery ? styles.machineRowQuery : undefined]}>
        <View style={[styles.machinePill, { minWidth: boxSize, height: boxSize * 0.82 }]}>
          <Text style={[styles.machineNum, { fontSize: Math.round(boxSize * 0.42) }]}>{input}</Text>
        </View>
        <SmallArrow width={22} />
        <View style={[styles.machineBox, { height: boxSize * 0.82 }]}>
          <Svg width={26} height={22} viewBox="0 0 26 22">
            <Rect x={2} y={2} width={22} height={18} rx={5} fill={C.primarySoft} stroke={C.primary} strokeWidth={2} />
            {/* Nötr dişli: kuralı (artı mı eksi mi) çocuk bulmalı, simge ele vermesin. */}
            {[0, 60, 120].map((deg) => {
              const a = (deg * Math.PI) / 180;
              const dx = 6.5 * Math.cos(a);
              const dy = 6.5 * Math.sin(a);
              return (
                <Line key={deg} x1={13 - dx} y1={11 - dy} x2={13 + dx} y2={11 + dy} stroke={C.primary} strokeWidth={2.6} strokeLinecap="round" />
              );
            })}
            <Circle cx={13} cy={11} r={4} fill={C.primarySoft} stroke={C.primary} strokeWidth={2} />
          </Svg>
        </View>
        <SmallArrow width={22} />
        <View
          style={[
            styles.machinePill,
            isQuery ? styles.cellMissing : undefined,
            { minWidth: boxSize, height: boxSize * 0.82 },
          ]}
        >
          <Text style={[isQuery ? styles.qmark : styles.machineNum, { fontSize: Math.round(boxSize * 0.44) }]}>
            {isQuery ? '?' : output}
          </Text>
        </View>
      </View>
    );
  };

  return (
    <View accessible accessibilityLabel={label} style={[styles.machineWrap, { maxWidth: stimW }]}>
      {examples.map((e, i) => renderRow(e.input, e.output, `ex-${i}`))}
      {renderRow(queryInput, null, 'query')}
    </View>
  );
}

function ShapeWithNumber({
  shape,
  color,
  inside,
  size,
}: {
  shape: ShapeNumberPoly;
  color: ColorKey;
  inside: number;
  size: number;
}) {
  const fill = FIGURE_COLORS[color];
  const stroke = FIGURE_STROKES[color];
  const textTop = shape === 'triangle' ? size * 0.36 : size * 0.26;
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} viewBox="0 0 100 100">
        <Polygon points={POLY_POINTS[shape]} fill={fill} stroke={stroke} strokeWidth={4} strokeLinejoin="round" />
      </Svg>
      <Text
        style={[
          styles.shapeInsideText,
          { fontSize: Math.round(size * 0.34), top: textTop },
        ]}
      >
        {inside}
      </Text>
    </View>
  );
}

/** Şekil ve sayı ilişkisi: çokgen içindeki sayı → sonuç. */
export function ShapeNumberStimulusView({
  examples,
  query,
}: {
  examples: { shape: ShapeNumberPoly; color: ColorKey; inside: number; result: number }[];
  query: { shape: ShapeNumberPoly; color: ColorKey; inside: number };
}) {
  const { stimW } = useLayout();
  const shapeSize = Math.max(48, Math.min(60, Math.floor((stimW - 100) / 3)));
  const cardW = Math.min(Math.floor((stimW - 12) / 2), 185);
  const label = `Şekil ve sayı ilişkisi. ${examples.length} örnek ve 1 soru.`;

  const renderCard = (
    item: { shape: ShapeNumberPoly; color: ColorKey; inside: number; result: number | null },
    key: string,
  ) => {
    const isQuery = item.result === null;
    return (
      <View key={key} style={[styles.snCard, isQuery ? styles.snCardQuery : undefined, { width: cardW }]}>
        <ShapeWithNumber shape={item.shape} color={item.color} inside={item.inside} size={shapeSize} />
        <SmallArrow width={22} />
        <View
          style={[
            styles.snResultBox,
            isQuery ? styles.cellMissing : undefined,
            { minWidth: Math.round(shapeSize * 0.8), height: Math.round(shapeSize * 0.8) },
          ]}
        >
          <Text style={[isQuery ? styles.qmark : styles.numText, { fontSize: Math.round(shapeSize * 0.4) }]}>
            {isQuery ? '?' : item.result}
          </Text>
        </View>
      </View>
    );
  };

  return (
    <View accessible accessibilityLabel={label} style={[styles.snWrap, { maxWidth: stimW }]}>
      <View style={styles.snRow}>
        {renderCard(examples[0], 'ex-0')}
        {renderCard(examples[1], 'ex-1')}
      </View>
      <View style={styles.snRow}>
        {renderCard(examples[2], 'ex-2')}
        {renderCard({ ...query, result: null }, 'query')}
      </View>
    </View>
  );
}

/** Tablo şifresi: satır/sütun numaralı tablo, örnek kod ve soru şekilleri. */
export function CipherTableStimulusView({
  size,
  cells,
  example,
  query,
}: {
  size: 3 | 4;
  cells: Figure[];
  example: { figure: Figure; code: number };
  query: Figure[];
}) {
  const { stimW, landscape, height } = useLayout();
  const maxGridW = Math.min(stimW - 24, landscape ? height - 240 : height * 0.34, 240);
  const cellPx = Math.max(36, Math.floor(maxGridW / (size + 0.7)));
  const headerPx = Math.max(24, Math.round(cellPx * 0.62));
  const figPx = Math.round(cellPx * 0.72);
  const label = `${size}x${size} şifre tablosu. Örnek: ${describeFigure(example.figure)} = ${example.code}. Soru: ${query.map((f) => describeFigure(f)).join(', ')}.`;

  return (
    <View accessible accessibilityLabel={label} style={[styles.ctWrap, { maxWidth: stimW }]}>
      <View style={styles.ctGridFrame}>
        <View style={styles.ctRow}>
          <View style={{ width: headerPx, height: headerPx }} />
          {Array.from({ length: size }, (_, c) => (
            <View key={`ch-${c}`} style={[styles.ctHeader, { width: cellPx, height: headerPx }]}>
              <Text style={styles.ctHeaderText}>{c + 1}</Text>
            </View>
          ))}
        </View>
        {Array.from({ length: size }, (_, r) => (
          <View key={`row-${r}`} style={styles.ctRow}>
            <View style={[styles.ctHeader, { width: headerPx, height: cellPx }]}>
              <Text style={styles.ctHeaderText}>{r + 1}</Text>
            </View>
            {Array.from({ length: size }, (_, c) => (
              <View key={`cell-${r}-${c}`} style={[styles.ctCell, { width: cellPx, height: cellPx }]}>
                <FigureView figure={cells[r * size + c]} size={figPx} />
              </View>
            ))}
          </View>
        ))}
      </View>

      <View style={styles.ctFooter}>
        <View style={styles.ctExamplePill}>
          <Text style={styles.ctBadgeLabel}>Örnek</Text>
          <FigureView figure={example.figure} size={28} />
          <Text style={styles.ctEqText}>= {example.code}</Text>
        </View>
        <View style={styles.ctQueryPill}>
          <View style={styles.ctQueryFigs}>
            {query.map((f, i) => (
              <FigureView key={i} figure={f} size={30} />
            ))}
          </View>
          <Text style={styles.ctQueryQ}>= ?</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  tableFrame: {
    backgroundColor: C.surface,
    borderRadius: R.lg,
    borderWidth: 2,
    borderColor: C.borderStrong,
    padding: 8,
    gap: 6,
  },
  tableRow: {
    flexDirection: 'row',
    gap: 6,
  },
  numCell: {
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
  numText: {
    color: C.text,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  qmark: {
    color: C.accent,
    fontWeight: '800',
  },
  machineWrap: {
    gap: 8,
    alignItems: 'center',
  },
  machineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: C.card,
    borderRadius: R.md,
    borderWidth: 2,
    borderColor: C.border,
    paddingHorizontal: 10,
    paddingVertical: 6,
    ...SHADOW.card,
  },
  machineRowQuery: {
    borderColor: C.accent,
    backgroundColor: C.accentSoft,
  },
  machinePill: {
    backgroundColor: C.surface,
    borderRadius: R.sm,
    borderWidth: 1.5,
    borderColor: C.borderStrong,
    paddingHorizontal: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  machineBox: {
    paddingHorizontal: 8,
    borderRadius: R.sm,
    backgroundColor: C.card,
    borderWidth: 1.5,
    borderColor: C.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  machineNum: {
    color: C.text,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  snWrap: {
    gap: 8,
    alignItems: 'center',
  },
  snRow: {
    flexDirection: 'row',
    gap: 8,
    justifyContent: 'center',
  },
  snCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: C.card,
    borderRadius: R.md,
    borderWidth: 2,
    borderColor: C.border,
    paddingHorizontal: 8,
    paddingVertical: 8,
    ...SHADOW.card,
  },
  snCardQuery: {
    borderColor: C.accent,
  },
  snResultBox: {
    backgroundColor: C.surface,
    borderRadius: R.sm,
    borderWidth: 1.5,
    borderColor: C.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  shapeInsideText: {
    position: 'absolute',
    color: '#FFFFFF',
    fontWeight: '900',
    fontVariant: ['tabular-nums'],
  },
  ctWrap: {
    alignItems: 'center',
    gap: S.sm,
  },
  ctGridFrame: {
    backgroundColor: C.surface,
    borderRadius: R.lg,
    borderWidth: 2,
    borderColor: C.borderStrong,
    padding: 6,
    gap: 3,
  },
  ctRow: {
    flexDirection: 'row',
    gap: 3,
    alignItems: 'center',
  },
  ctHeader: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  ctHeaderText: {
    ...T.label,
    fontWeight: '800',
    color: C.primary,
    fontVariant: ['tabular-nums'],
  },
  ctCell: {
    backgroundColor: C.card,
    borderRadius: R.sm - 2,
    borderWidth: 1.5,
    borderColor: C.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ctFooter: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  ctExamplePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: C.card,
    borderRadius: R.md,
    borderWidth: 2,
    borderColor: C.border,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  ctBadgeLabel: {
    ...T.caption,
    fontWeight: '700',
    color: C.muted,
  },
  ctEqText: {
    fontSize: 18,
    fontWeight: '800',
    color: C.text,
    fontVariant: ['tabular-nums'],
  },
  ctQueryPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: C.accentSoft,
    borderRadius: R.md,
    borderWidth: 2,
    borderColor: C.accent,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  ctQueryFigs: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  ctQueryQ: {
    fontSize: 18,
    fontWeight: '800',
    color: C.accent,
  },
});
