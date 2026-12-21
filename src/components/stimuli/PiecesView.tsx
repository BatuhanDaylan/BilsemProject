import { StyleSheet, View } from 'react-native';
import Svg, { Polygon, Text as SvgText } from 'react-native-svg';

import type { ColorKey, EmojiItem, TabEdge, TabPiece, PuzzlePoint, StackedShape } from '@/core/types';

import { C, FIGURE_COLORS, R, SHADOW, useLayout } from '../theme';
import { EmojiGlyph } from './RelationView';

const SHADOW_FILL = '#2B2540';
const PIECE_FILLS = Object.values(FIGURE_COLORS);
const toPoints = (p: PuzzlePoint[]) => p.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
const nameOf = (item: EmojiItem) => item.name ?? item.emoji;

/** Boyalı şekil(ler): tek hedef şekil ya da üst üste yığın. */
export function OutlineStimulusView({ shapes }: { shapes: StackedShape[] }) {
  const { unit } = useLayout();
  const size = Math.max(150, Math.min(200, unit * 2.1));
  return (
    <View accessible accessibilityLabel={shapes.length > 1 ? `Üst üste ${shapes.length} şekil` : 'Tek şekil'} style={styles.frame}>
      <ShapesSvg shapes={shapes.map((s) => ({ points: s.points, fill: FIGURE_COLORS[s.color] }))} size={size} />
    </View>
  );
}

export const SilhouetteView = ({ shapes, size }: { shapes: PuzzlePoint[][]; size: number }) => (
  <ShapesSvg shapes={shapes.map((points) => ({ points, fill: SHADOW_FILL }))} size={size} flat />
);

/** Parça kümesi: her parça hedefteki yerinden dışa kaydırılmış durur. */
export function PieceSetView({ pieces, size }: { pieces: PuzzlePoint[][]; size: number }) {
  const apart = pieces.map((p) => {
    const [mx, my] = [0, 1].map((k) => p.reduce((s, v) => s + v[k], 0) / p.length - 50);
    return p.map(([x, y]): PuzzlePoint => [x + mx * 0.45, y + my * 0.45]);
  });
  return <ShapesSvg shapes={apart.map((points, i) => ({ points, fill: PIECE_FILLS[i % PIECE_FILLS.length] }))} size={size} least={165} />;
}

/** Şekilleri ortalar; kutu en az `least` birim, böylece şıklar aynı ölçekte kalır. */
function ShapesSvg({ shapes, size, flat, least = 100 }: { shapes: { points: PuzzlePoint[]; fill: string }[]; size: number; flat?: boolean; least?: number }) {
  const all = shapes.flatMap((s) => s.points);
  const [xs, ys] = [all.map((p) => p[0]), all.map((p) => p[1])];
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const box = Math.max(x1 - x0, y1 - y0, least) + 8;
  return (
    <Svg width={size} height={size} viewBox={`${(x0 + x1 - box) / 2} ${(y0 + y1 - box) / 2} ${box} ${box}`}>
      {shapes.map((s, i) => (
        <Polygon key={i} points={toPoints(s.points)} fill={s.fill} stroke={flat ? s.fill : C.text} strokeWidth={flat ? 0.5 : 2} strokeLinejoin="round" />
      ))}
    </Svg>
  );
}

export const describeTiles = (tiles: EmojiItem[]) => tiles.map(nameOf).join(', ');

function Tiles({ cells, cols, cell }: { cells: (EmojiItem | null)[]; cols: number; cell: number }) {
  return (
    <View style={{ width: cell * cols }}>
      {Array.from({ length: cells.length / cols }, (_, r) => (
        <View key={r} style={styles.row}>
          {cells.slice(r * cols, (r + 1) * cols).map((item, c) => (
            <View key={c} style={[styles.tile, { width: cell, height: cell }, !item && styles.hole]}>
              {item ? <EmojiGlyph item={item} boxSize={cell} /> : null}
            </View>
          ))}
        </View>
      ))}
    </View>
  );
}

export const TilesView = ({ tiles, size }: { tiles: EmojiItem[]; size: number }) => <Tiles cells={tiles} cols={2} cell={Math.floor(size / 2)} />;

export function WallpaperView({ size, cells }: { size: number; cells: (EmojiItem | null)[] }) {
  const { stimW } = useLayout();
  return (
    <View accessible accessibilityLabel={`Duvar kâğıdı: ${cells.map((v) => (v ? nameOf(v) : 'boş')).join(', ')}`} style={styles.frame}>
      <Tiles cells={cells} cols={size} cell={Math.floor(Math.min(stimW - 28, 250) / size)} />
    </View>
  );
}

/** Kenarın tırnağı: [kenar boyunca, dışa doğru]; kenarın ortasına göre simetrik (komşu parça tam oturur). */
const TABS: Record<NonNullable<TabEdge>['kind'], [number, number][]> = {
  square: [[36, 0], [36, 20], [64, 20], [64, 0]],
  triangle: [[33, 0], [50, 26], [67, 0]],
  round: Array.from({ length: 14 }, (_, i): [number, number] => {
    const a = ((222 - (264 * i) / 13) * Math.PI) / 180;
    return [50 + 15 * Math.cos(a), 10 + 15 * Math.sin(a)];
  }),
};

function piecePoints(piece: TabPiece, x: number, y: number): PuzzlePoint[] {
  const place: ((t: number, h: number) => PuzzlePoint)[] = [
    (t, h) => [x + t, y - h],
    (t, h) => [x + 100 + h, y + t],
    (t, h) => [x + 100 - t, y + 100 + h],
    (t, h) => [x - h, y + 100 - t],
  ];
  return piece.flatMap((e, side) => [place[side](0, 0), ...(e ? TABS[e.kind].map(([t, h]) => place[side](t, e.out ? h : -h)) : [])]);
}

export function TabPieceView({ edges, color, size }: { edges: TabPiece; color: ColorKey; size: number }) {
  return (
    <Svg width={size} height={size} viewBox="-30 -30 160 160">
      <Polygon points={toPoints(piecePoints(edges, 0, 0))} fill={FIGURE_COLORS[color]} stroke={C.text} strokeWidth={3} strokeLinejoin="round" />
    </Svg>
  );
}

export function JigsawBoardView({ cols, pieces, color }: { cols: number; pieces: (TabPiece | null)[]; color: ColorKey }) {
  const { stimW } = useLayout();
  const rows = pieces.length / cols;
  const width = Math.min(stimW - 28, 240);
  const at = (i: number) => [(i % cols) * 100, Math.floor(i / cols) * 100] as const;
  const [hx, hy] = at(pieces.indexOf(null));
  return (
    <View accessible accessibilityLabel={`${pieces.length} parçalı yapboz, bir parçası eksik`} style={styles.frame}>
      <Svg width={width} height={(width * (rows * 100 + 8)) / (cols * 100 + 8)} viewBox={`-4 -4 ${cols * 100 + 8} ${rows * 100 + 8}`}>
        {pieces.map((p, i) =>
          p ? <Polygon key={i} points={toPoints(piecePoints(p, ...at(i)))} fill={FIGURE_COLORS[color]} stroke={C.text} strokeWidth={3.5} strokeLinejoin="round" /> : null,
        )}
        <SvgText x={hx + 50} y={hy + 66} fontSize={46} fontWeight="800" fill={C.accent} textAnchor="middle">
          ?
        </SvgText>
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  frame: { backgroundColor: C.card, borderRadius: R.lg, borderWidth: 2, borderColor: C.border, padding: 10, alignItems: 'center', ...SHADOW.card },
  row: { flexDirection: 'row' },
  tile: { borderWidth: 0.5, borderColor: C.border, backgroundColor: C.surface, alignItems: 'center', justifyContent: 'center' },
  hole: { backgroundColor: C.accentSoft, borderColor: C.accentSoft },
});
