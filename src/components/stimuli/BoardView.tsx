import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Ellipse, G, Line, Path, Polygon, Rect } from 'react-native-svg';

import type { BoardItem, SolidKind } from '@/core/types';

import { C, FIGURE_COLORS, R, SHADOW, useLayout } from '../theme';
import { EmojiGlyph } from './RelationView';

type BoardProps = { rows: number; cols: number; cells: (BoardItem | null)[] };

const SOLID_NAMES: Record<SolidKind, string> = { cube: 'küp', cylinder: 'silindir', cone: 'koni', pyramid: 'piramit' };
const EDGE = '#C62828';
const W = 52;
const H = 30;

export const describeBoard = ({ cells }: BoardProps) =>
  cells.map((v) => (!v ? 'boş' : 'picture' in v ? (v.picture.name ?? v.picture.emoji) : SOLID_NAMES[v.solid])).join(', ');

/** Koyu yüz: aynı renk üstüne yarı saydam siyah. */
const Shade = ({ points, o }: { points: string; o: number }) => <Polygon points={points} fill="#000" opacity={o} />;

/** Taban merkezi (0,0) olan izometrik cisim. */
function Solid({ kind, color }: { kind: SolidKind; color: string }) {
  const line = { stroke: C.text, strokeWidth: 2, strokeLinejoin: 'round' as const };
  const a = 34;
  const b = 20;
  const h = 40;
  if (kind === 'cube')
    return (
      <G>
        <Polygon points={`${-a},0 0,${b} ${a},0 ${a},${-h} 0,${-h - b} ${-a},${-h}`} fill={color} {...line} />
        <Shade points={`0,${b} ${a},0 ${a},${-h} 0,${b - h}`} o={0.32} />
        <Shade points={`0,${b} ${-a},0 ${-a},${-h} 0,${b - h}`} o={0.15} />
        <Path d={`M${-a} ${-h} L0 ${b - h} L${a} ${-h} M0 ${b - h} L0 ${b}`} fill="none" {...line} />
      </G>
    );
  if (kind === 'pyramid')
    return (
      <G>
        <Polygon points={`${-a},0 0,${b} ${a},0 0,${-h - 8}`} fill={color} {...line} />
        <Shade points={`0,${b} ${a},0 0,${-h - 8}`} o={0.32} />
        <Line x1={0} y1={b} x2={0} y2={-h - 8} {...line} />
      </G>
    );
  const rx = 27;
  const ry = 15.5;
  if (kind === 'cylinder')
    return (
      <G>
        <Path d={`M${-rx} 0 A${rx} ${ry} 0 0 0 ${rx} 0 L${rx} ${-h} L${-rx} ${-h} Z`} fill={color} {...line} />
        <Path d={`M${-rx} 0 A${rx} ${ry} 0 0 0 ${rx} 0 L${rx} ${-h} L${-rx} ${-h} Z`} fill="#000" opacity={0.18} />
        <Ellipse cx={0} cy={-h} rx={rx} ry={ry} fill={color} {...line} />
      </G>
    );
  return (
    <G>
      <Path d={`M${-rx} 0 A${rx} ${ry} 0 0 0 ${rx} 0 L0 ${-h - 10} Z`} fill={color} {...line} />
      <Path d={`M0 ${ry} A${rx} ${ry} 0 0 0 ${rx} 0 L0 ${-h - 10} Z`} fill="#000" opacity={0.2} />
    </G>
  );
}

/** Köşeden görünen tahta; kırmızı kenar sol-önde (satırlar sola-öne, sütunlar sağa-öne artar). */
export function BoardStimulusView(board: BoardProps) {
  const { rows, cols, cells } = board;
  const { stimW } = useLayout();
  const tall = 58;
  const vbW = (rows + cols) * W + 12;
  const vbH = (rows + cols) * H + tall;
  const width = Math.min(stimW - 28, 290, vbW * 0.95);
  const k = width / vbW;
  const left = -rows * W - 6;
  const top = -H - tall + 8;
  const center = (i: number) => {
    const r = Math.floor(i / cols);
    const c = i % cols;
    return [(c - r) * W, (c + r) * H] as const;
  };
  // Arkadaki önce çizilsin.
  const order = cells.map((_, i) => i).sort((p, q) => center(p)[1] - center(q)[1]);
  const glyph = 62 * k;
  return (
    <View accessible accessibilityLabel={`Tahta: ${describeBoard(board)}`} style={styles.frame}>
      <View style={{ width, height: vbH * k }}>
        <Svg width={width} height={vbH * k} viewBox={`${left} ${top} ${vbW} ${vbH}`}>
          {cells.map((_, i) => {
            const [x, y] = center(i);
            return <Polygon key={i} points={`${x},${y - H} ${x + W},${y} ${x},${y + H} ${x - W},${y}`} fill={C.surface} stroke={C.borderStrong} strokeWidth={2} />;
          })}
          <Line x1={-rows * W} y1={(rows - 1) * H} x2={(cols - rows) * W} y2={(rows + cols - 1) * H} stroke={EDGE} strokeWidth={7} strokeLinecap="round" />
          {order.map((i) => {
            const v = cells[i];
            const [x, y] = center(i);
            if (!v) return null;
            return (
              <G key={i} transform={`translate(${x} ${y})`}>
                {'solid' in v ? <Solid kind={v.solid} color={FIGURE_COLORS[v.color]} /> : <Ellipse cx={0} cy={4} rx={26} ry={11} fill="#000" opacity={0.12} />}
              </G>
            );
          })}
        </Svg>
        {order.map((i) => {
          const v = cells[i];
          if (!v || 'solid' in v) return null;
          const [x, y] = center(i);
          return (
            <View key={i} style={[styles.glyph, { width: glyph, height: glyph, left: (x - left) * k - glyph / 2, top: (y + 10 - top) * k - glyph }]}>
              <EmojiGlyph item={v.picture} boxSize={glyph} />
            </View>
          );
        })}
      </View>
    </View>
  );
}

/** Tam tepeden plan; kırmızı kenar altta. */
export function BoardPlanView({ rows, cols, cells, size }: BoardProps & { size: number }) {
  const cell = Math.floor((size - 6) / Math.max(rows, cols));
  const ink = { stroke: C.text, strokeWidth: 3 };
  return (
    <View style={styles.plan}>
      {Array.from({ length: rows }, (_, r) => (
        <View key={r} style={styles.row}>
          {cells.slice(r * cols, (r + 1) * cols).map((v, c) => (
            <View key={c} style={[styles.cell, { width: cell, height: cell }]}>
              {!v ? null : 'picture' in v ? (
                <EmojiGlyph item={v.picture} boxSize={cell} />
              ) : (
                <Svg width={cell * 0.84} height={cell * 0.84} viewBox="0 0 100 100">
                  {v.solid === 'cube' || v.solid === 'pyramid' ? (
                    <Rect x={6} y={6} width={88} height={88} fill={FIGURE_COLORS[v.color]} {...ink} />
                  ) : (
                    <Circle cx={50} cy={50} r={45} fill={FIGURE_COLORS[v.color]} {...ink} />
                  )}
                  {v.solid === 'pyramid' ? <Path d="M6 6 L94 94 M94 6 L6 94" {...ink} strokeWidth={5} /> : null}
                  {v.solid === 'cone' ? <Circle cx={50} cy={50} r={9} fill={C.text} /> : null}
                </Svg>
              )}
            </View>
          ))}
        </View>
      ))}
      <View style={[styles.edge, { width: cell * cols }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  frame: { backgroundColor: C.card, borderRadius: R.lg, borderWidth: 2, borderColor: C.border, padding: 10, alignItems: 'center', ...SHADOW.card },
  glyph: { position: 'absolute', alignItems: 'center', justifyContent: 'flex-end' },
  plan: { alignItems: 'center' },
  row: { flexDirection: 'row' },
  cell: { borderWidth: 1, borderColor: C.borderStrong, backgroundColor: C.surface, alignItems: 'center', justifyContent: 'center' },
  edge: { height: 4, borderRadius: 2, backgroundColor: EDGE, marginTop: 1 },
});
