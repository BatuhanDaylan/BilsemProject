import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, ClipPath, Defs, Ellipse, G, Line, Path, Polygon, Polyline, Rect, Text as SvgText } from 'react-native-svg';

import type { ColorKey, HiddenBand, PathDir, ShapeKind, Stimulus } from '@/core/types';

import { C, FIGURE_COLORS, R, S, SHADOW, T, useLayout } from '../theme';
import { EmojiGlyph } from './RelationView';

const VB_W = 240;
const VB_H = 100;

export function describeHiddenStimulus(length: number): string {
  return `Gizli şifre resmi, ${length} karakter`;
}

function buildWavePath(band: HiddenBand): string {
  const parts: string[] = [];
  for (let x = -8; x <= VB_W + 8; x += 8) {
    const y = band.y + Math.sin(x * 0.045 + band.phase) * band.amp;
    parts.push(`${x === -8 ? 'M' : 'L'}${x},${y.toFixed(1)}`);
  }
  return parts.join(' ');
}

export function HiddenStimulusView({
  stimulus,
}: {
  stimulus: Extract<Stimulus, { type: 'hidden' }>;
}) {
  const { stimW } = useLayout();
  const svgW = Math.max(200, Math.min(stimW - 24, 312));
  const svgH = Math.round(svgW * (VB_H / VB_W));
  const n = stimulus.glyphs.length;
  const span = 184;
  const step = span / Math.max(1, n);
  const fontSize = n <= 3 ? 46 : n === 4 ? 42 : 38;

  return (
    <View accessible accessibilityLabel={describeHiddenStimulus(n)} style={styles.frame}>
      <Svg width={svgW} height={svgH} viewBox={`0 0 ${VB_W} ${VB_H}`}>
        <Defs>
          <ClipPath id="hidden-clip">
            <Rect x={0} y={0} width={VB_W} height={VB_H} rx={10} />
          </ClipPath>
        </Defs>
        <Rect x={0} y={0} width={VB_W} height={VB_H} rx={10} fill="#FBF6EC" stroke={C.border} strokeWidth={1.5} />
        <G clipPath="url(#hidden-clip)">
          {stimulus.glyphs.map((g, i) => {
            const cx = 28 + step * (i + 0.5);
            const cy = 50 + g.dy;
            return (
              <G key={i} transform={`rotate(${g.angle} ${cx.toFixed(1)} ${cy.toFixed(1)})`}>
                <SvgText
                  x={cx}
                  y={65 + g.dy}
                  fontSize={fontSize}
                  fontWeight="bold"
                  fill="#1B162C"
                  stroke="#1B162C"
                  strokeWidth={0.9}
                  textAnchor="middle"
                >
                  {g.char}
                </SvgText>
              </G>
            );
          })}

          {stimulus.blobs.map((b, i) => (
            <Ellipse
              key={`blob-${i}`}
              cx={b.cx}
              cy={b.cy}
              rx={b.rx}
              ry={b.ry}
              transform={`rotate(${b.angle} ${b.cx} ${b.cy})`}
              fill={FIGURE_COLORS[b.color]}
              opacity={Math.min(0.45, b.opacity)}
            />
          ))}

          {stimulus.bands.map((band, i) => (
            <Path
              key={`band-${i}`}
              d={buildWavePath(band)}
              fill="none"
              stroke={FIGURE_COLORS[band.color]}
              strokeWidth={band.strokeWidth}
              strokeLinecap="round"
              opacity={Math.min(0.45, band.opacity)}
            />
          ))}
        </G>
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  frame: {
    backgroundColor: C.card,
    borderRadius: R.lg,
    borderWidth: 2,
    borderColor: C.border,
    padding: 12,
    alignItems: 'center',
    justifyContent: 'center',
    ...SHADOW.card,
  },
  col: { alignItems: 'center', gap: S.sm },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  targetBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: S.sm,
    backgroundColor: C.accentSoft,
    borderColor: C.accent,
    borderWidth: 1.5,
    borderRadius: R.pill,
    paddingHorizontal: S.md,
    paddingVertical: 4,
  },
  targetLabel: { ...T.label, color: C.accent },
  paintGrid: {
    backgroundColor: C.surface,
    borderRadius: R.md,
    borderWidth: 2,
    borderColor: C.borderStrong,
    padding: 4,
    gap: 2,
  },
  paintCell: {
    backgroundColor: C.card,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: C.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  keyBox: {
    backgroundColor: C.surface,
    borderRadius: R.lg,
    borderWidth: 2,
    borderColor: C.borderStrong,
    padding: S.sm,
    gap: S.xs,
    alignItems: 'center',
  },
  sectionLabel: { ...T.label, color: C.muted, fontSize: 13 },
  keyCard: {
    backgroundColor: C.card,
    borderRadius: R.md,
    borderWidth: 1.5,
    borderColor: C.border,
    paddingVertical: 4,
    paddingHorizontal: 4,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  keyLetter: { fontWeight: '800', color: C.text },
  queryCell: {
    backgroundColor: C.card,
    borderRadius: R.md,
    borderWidth: 2,
    borderBottomWidth: 3,
    borderColor: C.border,
    alignItems: 'center',
    justifyContent: 'center',
    ...SHADOW.card,
  },
  walkGrid: {
    backgroundColor: C.surface,
    borderRadius: R.md,
    borderWidth: 2,
    borderColor: C.borderStrong,
    padding: 5,
    gap: 4,
  },
  walkCell: {
    backgroundColor: C.card,
    borderRadius: R.sm - 2,
    borderWidth: 1.5,
    borderColor: C.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  walkCellStart: {
    backgroundColor: '#FFEBEE',
    borderColor: '#D32F2F',
    borderWidth: 3,
  },
  walkLetter: { fontWeight: '800', color: C.text },
  walkLetterStart: { color: '#B71C1C' },
  arrowPill: {
    backgroundColor: C.accentSoft,
    borderColor: C.accent,
    borderWidth: 1.5,
    borderRadius: R.md,
    paddingHorizontal: 8,
    paddingVertical: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

export function HiddenPaintStimulusView({
  stimulus,
}: {
  stimulus: Extract<Stimulus, { type: 'hiddenPaint' }>;
}) {
  const { stimW } = useLayout();
  const { target, rows, cols, cells } = stimulus;
  const maxCell = rows >= 7 ? 38 : 48;
  const cellSize = Math.max(28, Math.min(maxCell, Math.floor((stimW - 28 - (cols - 1) * 2) / cols)));

  return (
    <View
      accessible
      accessibilityLabel={`${rows}x${cols} resim ızgarası, hedef resim: ${target.label}`}
      style={styles.col}
    >
      <View style={styles.targetBar}>
        <EmojiGlyph item={target} boxSize={32} />
        <Text style={styles.targetLabel}>Bu resmin karelerini boya</Text>
      </View>
      <View style={styles.paintGrid}>
        {Array.from({ length: rows }, (_, r) => (
          <View key={r} style={[styles.row, { gap: 2 }]}>
            {cells.slice(r * cols, r * cols + cols).map((item, c) => (
              <View key={c} style={[styles.paintCell, { width: cellSize, height: cellSize }]}>
                <EmojiGlyph item={item} boxSize={cellSize - 4} />
              </View>
            ))}
          </View>
        ))}
      </View>
    </View>
  );
}

function FilterShapeGlyph({
  shape,
  color,
  letter,
  size,
}: {
  shape: ShapeKind;
  color: ColorKey;
  letter?: string;
  size: number;
}) {
  const fill = FIGURE_COLORS[color];
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      {shape === 'circle' ? <Circle cx={50} cy={50} r={44} fill={fill} /> : null}
      {shape === 'square' ? <Rect x={10} y={10} width={80} height={80} rx={12} fill={fill} /> : null}
      {shape === 'triangle' ? <Polygon points="50,6 94,90 6,90" fill={fill} /> : null}
      {shape === 'diamond' ? <Polygon points="50,6 94,50 50,94 6,50" fill={fill} /> : null}
      {shape === 'hexagon' ? <Polygon points="28,10 72,10 94,50 72,90 28,90 6,50" fill={fill} /> : null}
      {letter ? (
        <SvgText
          x={50}
          y={shape === 'triangle' ? 76 : 63}
          fontSize={shape === 'triangle' ? 36 : 42}
          fontWeight="bold"
          fill="#FFFFFF"
          textAnchor="middle"
        >
          {letter}
        </SvgText>
      ) : null}
    </Svg>
  );
}

export function HiddenLetterFilterStimulusView({
  stimulus,
}: {
  stimulus: Extract<Stimulus, { type: 'hiddenLetterFilter' }>;
}) {
  const { stimW } = useLayout();
  const { targetShape, color, items } = stimulus;
  const perRow = items.length <= 5 ? items.length : Math.ceil(items.length / 2);
  const gap = 8;
  const size = Math.max(44, Math.min(62, Math.floor((stimW - 20 - gap * (perRow - 1)) / perRow)));
  const rows = Array.from({ length: Math.ceil(items.length / perRow) }, (_, r) =>
    items.slice(r * perRow, r * perRow + perRow),
  );

  return (
    <View accessible accessibilityLabel="Şekillerin içindeki harfler" style={styles.col}>
      <View style={styles.targetBar}>
        <FilterShapeGlyph shape={targetShape} color={color} size={32} />
        <Text style={styles.targetLabel}>Örnek şekil</Text>
      </View>
      <View style={[styles.frame, { gap }]}>
        {rows.map((row, r) => (
          <View key={r} style={[styles.row, { gap }]}>
            {row.map((it, c) => (
              <FilterShapeGlyph key={c} shape={it.shape} color={color} letter={it.letter} size={size} />
            ))}
          </View>
        ))}
      </View>
    </View>
  );
}

export function HiddenPictureKeyStimulusView({
  stimulus,
}: {
  stimulus: Extract<Stimulus, { type: 'hiddenPictureKey' }>;
}) {
  const { stimW } = useLayout();
  const { key, query } = stimulus;
  const keyPerRow = key.length <= 4 ? key.length : 3;
  const keyGap = 6;
  const keyCardW = Math.max(58, Math.min(76, Math.floor((stimW - 28 - keyGap * (keyPerRow - 1)) / keyPerRow)));
  const keyRows = Array.from({ length: Math.ceil(key.length / keyPerRow) }, (_, r) =>
    key.slice(r * keyPerRow, r * keyPerRow + keyPerRow),
  );

  const qGap = 6;
  const qSize = Math.max(44, Math.min(60, Math.floor((stimW - 20 - qGap * (query.length - 1)) / query.length)));

  return (
    <View
      accessible
      accessibilityLabel={`Resimli anahtar ve ${query.length} resimlik şifre`}
      style={[styles.col, { maxWidth: stimW }]}
    >
      <View style={[styles.keyBox, { maxWidth: stimW }]}>
        <Text style={styles.sectionLabel}>Anahtar</Text>
        <View style={{ gap: keyGap }}>
          {keyRows.map((row, r) => (
            <View key={r} style={[styles.row, { gap: keyGap }]}>
              {row.map((entry, c) => (
                <View key={c} style={[styles.keyCard, { width: keyCardW }]}>
                  <EmojiGlyph item={entry.item} boxSize={Math.round(keyCardW * 0.56)} />
                  <Text style={[styles.keyLetter, { fontSize: Math.max(16, Math.round(keyCardW * 0.28)) }]}>
                    {entry.letter}
                  </Text>
                </View>
              ))}
            </View>
          ))}
        </View>
      </View>

      <View style={[styles.row, { gap: qGap }]}>
        {query.map((item, i) => (
          <View key={i} style={[styles.queryCell, { width: qSize, height: qSize }]}>
            <EmojiGlyph item={item} boxSize={qSize - 6} />
          </View>
        ))}
      </View>
    </View>
  );
}

const ARROW_ROT: Record<PathDir, number> = { right: 0, down: 90, left: 180, up: 270 };

function WalkArrowIcon({ dir, size }: { dir: PathDir; size: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 32 32">
      <G transform={`rotate(${ARROW_ROT[dir]} 16 16)`}>
        <Line x1={5} y1={16} x2={25} y2={16} stroke={C.accent} strokeWidth={3.6} strokeLinecap="round" />
        <Polyline
          points="18,9 26,16 18,23"
          fill="none"
          stroke={C.accent}
          strokeWidth={3.6}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </G>
    </Svg>
  );
}

export function HiddenArrowWalkStimulusView({
  stimulus,
}: {
  stimulus: Extract<Stimulus, { type: 'hiddenArrowWalk' }>;
}) {
  const { stimW } = useLayout();
  const { size, letters, start, steps } = stimulus;
  const cellSize = Math.max(40, Math.min(54, Math.floor((stimW - 40 - (size - 1) * 4) / size)));
  const arrowSize = Math.max(22, Math.min(28, Math.floor((stimW - 32 - steps.length * 20) / Math.max(1, steps.length))));

  return (
    <View
      accessible
      accessibilityLabel={`${size}x${size} harf ızgarası ve ${steps.length} yön oku`}
      style={styles.col}
    >
      <View style={styles.walkGrid}>
        {Array.from({ length: size }, (_, r) => (
          <View key={r} style={[styles.row, { gap: 4 }]}>
            {Array.from({ length: size }, (_, c) => {
              const idx = r * size + c;
              const isStart = idx === start;
              return (
                <View
                  key={c}
                  style={[
                    styles.walkCell,
                    isStart && styles.walkCellStart,
                    { width: cellSize, height: cellSize },
                  ]}
                >
                  <Text
                    style={[
                      styles.walkLetter,
                      isStart && styles.walkLetterStart,
                      { fontSize: Math.round(cellSize * 0.5) },
                    ]}
                  >
                    {letters[idx]}
                  </Text>
                </View>
              );
            })}
          </View>
        ))}
      </View>
      <View style={[styles.row, { gap: 6 }]}>
        {steps.map((dir, i) => (
          <View key={i} style={styles.arrowPill}>
            <WalkArrowIcon dir={dir} size={arrowSize} />
          </View>
        ))}
      </View>
    </View>
  );
}
