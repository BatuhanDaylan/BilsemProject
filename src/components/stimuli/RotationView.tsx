import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, G, Line, Path, Polygon, Polyline, Rect, Text as SvgText } from 'react-native-svg';

import type { ColorKey, EmojiItem, Grid, PathDir, Rotation } from '@/core/types';

import { C, FIGURE_COLORS, R, S, SHADOW, T, useLayout } from '../theme';
import { EmojiGlyph } from './RelationView';

const LETTER_FILL: Record<ColorKey, string> = {
  red: '#C62828',
  blue: '#1565C0',
  green: '#00796B',
  orange: '#D86B00',
  purple: '#6A1B9A',
};

function MiniGridSvg({ grid, size }: { grid: Grid; size: number }) {
  const pad = 6;
  const span = 88;
  const cell = span / grid.size;
  const litSet = new Set(grid.lit);

  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      <Rect
        x={pad}
        y={pad}
        width={span}
        height={span}
        rx={4}
        fill={C.surface}
        stroke={C.borderStrong}
        strokeWidth={1.8}
      />
      {Array.from({ length: grid.size * grid.size }, (_, i) => {
        const r = Math.floor(i / grid.size);
        const c = i % grid.size;
        const inset = Math.max(0.9, cell * 0.06);
        const lit = litSet.has(i);
        return (
          <Rect
            key={i}
            x={pad + c * cell + inset}
            y={pad + r * cell + inset}
            width={cell - inset * 2}
            height={cell - inset * 2}
            rx={Math.max(1.5, cell * 0.14)}
            fill={lit ? C.lit : C.card}
            stroke={lit ? C.primaryDark : C.borderStrong}
            strokeWidth={1.2}
          />
        );
      })}
    </Svg>
  );
}

function TurnArrow({ width }: { width: number }) {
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

export function GridSequenceStimulusView({ items }: { items: (Grid | null)[] }) {
  const { stimW, unit } = useLayout();
  const n = items.length;
  const gap = 8;
  const size = Math.max(58, Math.min(unit * 1.05, (stimW - gap * (n - 1)) / n));

  return (
    <View accessible accessibilityLabel="Dönme dizisi" style={[styles.row, { gap }]}>
      {items.map((grid, i) => (
        <View
          key={i}
          style={[styles.cell, grid === null && styles.cellMissing, { width: size, height: size }]}
        >
          {grid ? (
            <MiniGridSvg grid={grid} size={size * 0.86} />
          ) : (
            <Text style={[styles.qmark, { fontSize: Math.round(size * 0.46) }]}>?</Text>
          )}
        </View>
      ))}
    </View>
  );
}

export function GridAnalogyStimulusView({ a, b, c }: { a: Grid; b: Grid; c: Grid }) {
  const { stimW, unit, landscape, height } = useLayout();
  const arrowW = 40;
  const colGap = 12;
  const rowGap = 14;
  const maxW = (stimW - arrowW - colGap * 2) / 2;
  const maxH = ((landscape ? height - 220 : height * 0.38) - rowGap) / 2;
  const size = Math.max(60, Math.min(unit * 1.15, maxW, maxH));

  const renderCell = (grid: Grid | null) => (
    <View style={[styles.cell, grid === null && styles.cellMissing, { width: size, height: size }]}>
      {grid ? (
        <MiniGridSvg grid={grid} size={size * 0.86} />
      ) : (
        <Text style={[styles.qmark, { fontSize: Math.round(size * 0.46) }]}>?</Text>
      )}
    </View>
  );

  return (
    <View
      accessible
      accessibilityLabel="Birinci çiftte şekil dönüyor. İkinci çiftte aynı dönme uygulanır."
      style={[styles.analogyWrap, { gap: rowGap }]}
    >
      <View style={[styles.row, { gap: colGap }]}>
        {renderCell(a)}
        <TurnArrow width={arrowW} />
        {renderCell(b)}
      </View>
      <View style={[styles.row, { gap: colGap }]}>
        {renderCell(c)}
        <TurnArrow width={arrowW} />
        {renderCell(null)}
      </View>
    </View>
  );
}

export function describeRotatedLetter(letter: string, rotation: Rotation, mirrored: boolean): string {
  return `${letter} harfi, ${rotation} derece${mirrored ? ', ayna görüntüsü' : ''}`;
}

export function RotatedLetterView({
  letter,
  rotation,
  mirrored,
  color,
  size,
}: {
  letter: string;
  rotation: Rotation;
  mirrored: boolean;
  color: ColorKey;
  size: number;
}) {
  const sx = mirrored ? -1 : 1;
  return (
    <View accessible accessibilityLabel={describeRotatedLetter(letter, rotation, mirrored)}>
      <Svg width={size} height={size} viewBox="0 0 100 100">
        <G transform={`translate(50, 50) rotate(${rotation}) scale(${sx}, 1)`}>
          <SvgText
            x={0}
            y={22}
            fill={LETTER_FILL[color]}
            fontSize={66}
            fontWeight="800"
            textAnchor="middle"
          >
            {letter}
          </SvgText>
        </G>
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  analogyWrap: { alignItems: 'center' },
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
  wheelWrap: { alignItems: 'center', gap: S.xs },
  wheelBadge: {
    backgroundColor: C.accentSoft,
    borderColor: C.accent,
    borderWidth: 1.5,
    borderRadius: R.pill,
    paddingHorizontal: 14,
    paddingVertical: 4,
  },
  wheelBadgeText: { ...T.label, color: C.accent },
  trayCircle: {
    backgroundColor: '#FFFDF7',
    borderWidth: 3,
    borderColor: C.borderStrong,
    ...SHADOW.card,
  },
  objWrap: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  objFrame: {
    backgroundColor: C.card,
    borderRadius: R.lg,
    borderWidth: 2,
    borderColor: C.border,
    alignItems: 'center',
    justifyContent: 'center',
    ...SHADOW.card,
  },
  mirrorGroup: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  mirrorBar: {
    width: 12,
    borderRadius: R.pill,
    backgroundColor: C.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mirrorBadge: {
    backgroundColor: C.accentSoft,
    borderColor: C.accent,
    borderWidth: 1.5,
    borderRadius: R.pill,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  mirrorLabel: { ...T.label, color: C.accent },
  slideWrap: { alignItems: 'center', gap: S.sm },
  slideStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: C.accentSoft,
    borderRadius: R.lg,
    borderWidth: 2,
    borderColor: C.accent,
    paddingHorizontal: S.sm,
    paddingVertical: S.xs + 2,
  },
  slideToken: {
    backgroundColor: C.card,
    borderRadius: R.md,
    borderWidth: 1.5,
    borderBottomWidth: 3,
    borderColor: C.border,
    alignItems: 'center',
    justifyContent: 'center',
    ...SHADOW.card,
  },
  slideFrame: {
    backgroundColor: C.card,
    borderRadius: R.lg,
    borderWidth: 2,
    borderColor: C.border,
    padding: 8,
    ...SHADOW.card,
  },
});

const WHEEL_SLICE_FILLS = ['#FFF3E0', '#E3F2FD', '#E8F5E9', '#F3E5F5'] as const;

export function RotationWheelStimulusView({
  slices,
  direction,
  steps,
}: {
  slices: EmojiItem[];
  direction: 'cw' | 'ccw';
  steps: number;
}) {
  const { stimW } = useLayout();
  const n = slices.length;
  const wheelSize = Math.max(180, Math.min(220, stimW - 48));
  const half = wheelSize / 2;
  const radius = half - 10;
  const sliceDeg = 360 / n;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const iconRadius = radius * 0.64;
  const boxSize = Math.max(24, Math.floor(wheelSize * (n <= 6 ? 0.2 : 0.16)));

  const wedgePath = (i: number) => {
    const startDeg = -90 + (i - 0.5) * sliceDeg;
    const endDeg = -90 + (i + 0.5) * sliceDeg;
    const x1 = half + radius * Math.cos(toRad(startDeg));
    const y1 = half + radius * Math.sin(toRad(startDeg));
    const x2 = half + radius * Math.cos(toRad(endDeg));
    const y2 = half + radius * Math.sin(toRad(endDeg));
    return `M ${half} ${half} L ${x1.toFixed(1)} ${y1.toFixed(1)} A ${radius} ${radius} 0 0 1 ${x2.toFixed(1)} ${y2.toFixed(1)} Z`;
  };

  return (
    <View
      accessible
      accessibilityLabel={`${n} dilimli çark, ${direction === 'cw' ? 'saat yönünde' : 'saat yönünün tersine'} ${steps} adım`}
      style={styles.wheelWrap}
    >
      {/* Üstte sabit kırmızı işaret */}
      <Svg width={30} height={22} viewBox="0 0 30 22" style={{ marginBottom: -8, zIndex: 2 }}>
        <Polygon points="15,21 3,3 27,3" fill="#D32F2F" stroke="#FFFFFF" strokeWidth={2} />
      </Svg>

      <View style={{ width: wheelSize, height: wheelSize }}>
        <Svg width={wheelSize} height={wheelSize}>
          {slices.map((_, i) => (
            <Path
              key={i}
              d={wedgePath(i)}
              fill={WHEEL_SLICE_FILLS[i % WHEEL_SLICE_FILLS.length]}
              stroke={C.borderStrong}
              strokeWidth={1.6}
            />
          ))}
          <Circle cx={half} cy={half} r={radius} fill="none" stroke={C.primary} strokeWidth={3} />
          <Circle cx={half} cy={half} r={10} fill={C.primary} stroke="#FFFFFF" strokeWidth={2} />
        </Svg>

        {slices.map((item, i) => {
          const midRad = toRad(-90 + i * sliceDeg);
          const cx = half + iconRadius * Math.cos(midRad);
          const cy = half + iconRadius * Math.sin(midRad);
          return (
            <View
              key={i}
              style={{
                position: 'absolute',
                left: cx - boxSize / 2,
                top: cy - boxSize / 2,
                width: boxSize,
                height: boxSize,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <EmojiGlyph item={item} boxSize={boxSize} />
            </View>
          );
        })}
      </View>

      <View style={styles.wheelBadge}>
        <Text style={styles.wheelBadgeText}>
          {direction === 'cw' ? '↻ Saat yönü' : '↺ Ters yön'} · {steps} adım
        </Text>
      </View>
    </View>
  );
}

export function describeTray(items: EmojiItem[]): string {
  return `Yuvarlak tepsi: ${items.map((x) => x.label).join(', ')}`;
}

export function RotationTrayView({ items, size }: { items: EmojiItem[]; size: number }) {
  const n = items.length;
  const half = size / 2;
  const ringR = size * 0.32;
  const chord = 2 * ringR * Math.sin(Math.PI / n);
  const boxSize = Math.max(20, Math.floor(Math.min(size * 0.28, chord * 0.88)));

  return (
    <View
      accessible
      accessibilityLabel={describeTray(items)}
      style={[styles.trayCircle, { width: size, height: size, borderRadius: half }]}
    >
      {items.map((item, i) => {
        const angle = (-90 + (i * 360) / n) * (Math.PI / 180);
        const cx = half + ringR * Math.cos(angle);
        const cy = half + ringR * Math.sin(angle);
        return (
          <View
            key={i}
            style={{
              position: 'absolute',
              left: cx - boxSize / 2,
              top: cy - boxSize / 2,
              width: boxSize,
              height: boxSize,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <EmojiGlyph item={item} boxSize={boxSize} />
          </View>
        );
      })}
    </View>
  );
}

export function ObjectTransformStimulusView({
  item,
  mirrorLine,
}: {
  item: EmojiItem;
  mirrorLine?: boolean;
}) {
  const { stimW, unit } = useLayout();
  const baseSize = Math.min(140, unit * 2.0);
  const boxSize = mirrorLine ? Math.min(baseSize, stimW - 110) : baseSize;

  if (!mirrorLine) {
    return (
      <View
        accessible
        accessibilityLabel={item.label}
        style={[styles.objFrame, { width: boxSize, height: boxSize }]}
      >
        <EmojiGlyph item={item} boxSize={boxSize * 0.86} />
      </View>
    );
  }

  const lineH = boxSize + 12;
  return (
    <View accessible accessibilityLabel={`${item.label} ve sağda ayna`} style={styles.objWrap}>
      <View style={[styles.objFrame, { width: boxSize, height: boxSize }]}>
        <EmojiGlyph item={item} boxSize={boxSize * 0.86} />
      </View>
      <View style={styles.mirrorGroup}>
        <View style={[styles.mirrorBar, { height: lineH }]}>
          <Svg width={12} height={lineH}>
            <Line
              x1={6}
              y1={6}
              x2={6}
              y2={boxSize + 6}
              stroke={C.accent}
              strokeWidth={3.5}
              strokeDasharray="7,6"
              strokeLinecap="round"
            />
          </Svg>
        </View>
        <View style={styles.mirrorBadge}>
          <Text style={styles.mirrorLabel}>Ayna</Text>
        </View>
      </View>
    </View>
  );
}

export function describeTransformedEmoji(
  item: EmojiItem,
  rotation: Rotation,
  flipX: boolean,
  flipY: boolean,
): string {
  const parts = [item.label];
  if (rotation !== 0) parts.push(`${rotation} derece`);
  if (flipX) parts.push('yatay yansıma');
  if (flipY) parts.push('dikey yansıma');
  return parts.join(', ');
}

export function TransformedEmojiView({
  item,
  rotation,
  flipX,
  flipY,
  size,
}: {
  item: EmojiItem;
  rotation: Rotation;
  flipX: boolean;
  flipY: boolean;
  size: number;
}) {
  return (
    <View
      accessible
      accessibilityLabel={describeTransformedEmoji(item, rotation, flipX, flipY)}
      style={{
        width: size,
        height: size,
        alignItems: 'center',
        justifyContent: 'center',
        transform: [
          { rotate: `${rotation}deg` },
          { scaleX: flipX ? -1 : 1 },
          { scaleY: flipY ? -1 : 1 },
        ],
      }}
    >
      <EmojiGlyph item={item} boxSize={size * 0.86} />
    </View>
  );
}

// --- Zihinde öteleme (rotation:slide) ---------------------------------------

const SLIDE_COLOR_NAMES: Record<ColorKey, string> = {
  red: 'kırmızı',
  blue: 'mavi',
  green: 'yeşil',
  orange: 'turuncu',
  purple: 'mor',
};

const SLIDE_STROKES: Record<ColorKey, string> = {
  red: '#9E2318',
  blue: '#114F82',
  green: '#006B4E',
  orange: '#B57100',
  purple: '#61248F',
};

const SLIDE_DIR_ROT: Record<PathDir, number> = {
  up: 0,
  right: 90,
  down: 180,
  left: 270,
};

const SLIDE_DIR_NAMES: Record<PathDir, string> = {
  up: 'yukarı',
  right: 'sağ',
  down: 'aşağı',
  left: 'sol',
};

const SLIDE_ARROW_PTS = '50,12 86,48 64,48 64,88 36,88 36,48 14,48';

export function describeColorGrid(grid: Grid, color: ColorKey): string {
  return `${grid.size}x${grid.size} ızgara, ${grid.lit.length} ${SLIDE_COLOR_NAMES[color]} boyalı kutu`;
}

export function ColorGridView({ grid, color, size }: { grid: Grid; color: ColorKey; size: number }) {
  const pad = 4;
  const span = 100 - pad * 2;
  const cell = span / grid.size;
  const inset = grid.size >= 5 ? 0.9 : 1.2;
  const rx = grid.size >= 5 ? 2 : 3;
  const fill = FIGURE_COLORS[color];
  const stroke = SLIDE_STROKES[color];
  const litSet = new Set(grid.lit);

  return (
    <View accessible accessibilityLabel={describeColorGrid(grid, color)}>
      <Svg width={size} height={size} viewBox="0 0 100 100">
        {Array.from({ length: grid.size * grid.size }, (_, i) => {
          const r = Math.floor(i / grid.size);
          const c = i % grid.size;
          const lit = litSet.has(i);
          return (
            <Rect
              key={i}
              x={pad + c * cell + inset}
              y={pad + r * cell + inset}
              width={cell - inset * 2}
              height={cell - inset * 2}
              rx={rx}
              fill={lit ? fill : C.surface}
              stroke={lit ? stroke : C.borderStrong}
              strokeWidth={lit ? 1.9 : 1.3}
            />
          );
        })}
      </Svg>
    </View>
  );
}

export function RotationSlideStimulusView({
  size,
  lit,
  color,
  arrows,
}: {
  size: number;
  lit: number[];
  color: ColorKey;
  arrows: PathDir[];
}) {
  const { stimW, unit, landscape, height } = useLayout();
  const count = arrows.length;
  const gap = count >= 5 ? 5 : 7;
  const innerW = Math.max(200, stimW - 24);
  const tokenW = Math.max(36, Math.min(50, Math.floor((innerW - gap * (count - 1)) / count)));
  const arrowPx = Math.round(tokenW * 0.64);
  const gridPx = Math.max(
    128,
    Math.min(stimW - 24, unit * 2.5, landscape ? height - 270 : height * 0.31),
  );
  const label = `${size}x${size} ızgarada ${lit.length} ${SLIDE_COLOR_NAMES[color]} kare. Kaydırma okları: ${arrows.map((a) => SLIDE_DIR_NAMES[a]).join(', ')}.`;

  return (
    <View accessible accessibilityLabel={label} style={styles.slideWrap}>
      <View style={[styles.slideStrip, { maxWidth: stimW, gap }]}>
        {arrows.map((dir, i) => (
          <View key={i} style={[styles.slideToken, { width: tokenW, height: tokenW }]}>
            <Svg width={arrowPx} height={arrowPx} viewBox="0 0 100 100">
              <G transform={`rotate(${SLIDE_DIR_ROT[dir]} 50 50)`}>
                <Polygon
                  points={SLIDE_ARROW_PTS}
                  fill={C.primary}
                  stroke={C.primaryDark}
                  strokeWidth={5}
                  strokeLinejoin="round"
                />
              </G>
            </Svg>
          </View>
        ))}
      </View>
      <View style={styles.slideFrame}>
        <ColorGridView grid={{ size, lit }} color={color} size={gridPx} />
      </View>
    </View>
  );
}
