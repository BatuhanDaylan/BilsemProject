import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, G, Path, Polygon, Polyline, Rect } from 'react-native-svg';

import type { ColorKey, PathDir, PathMarker, PathStep, PathTurnCommand, Stimulus } from '@/core/types';

import { C, FIGURE_COLORS, R, S, SHADOW, useLayout } from '../theme';

const MARKER_STROKES: Record<ColorKey, string> = {
  red: '#9E2318',
  blue: '#114F82',
  green: '#006B4E',
  orange: '#B57100',
  purple: '#61248F',
};

const COLOR_NAMES: Record<ColorKey, string> = {
  red: 'kırmızı',
  blue: 'mavi',
  green: 'yeşil',
  orange: 'turuncu',
  purple: 'mor',
};

const DIR_ROTATION: Record<PathDir, number> = {
  up: 0,
  right: 90,
  down: 180,
  left: 270,
};

const DIR_LABELS: Record<PathDir, string> = {
  up: 'yukarı',
  right: 'sağ',
  down: 'aşağı',
  left: 'sol',
};

const ARROW_POINTS = '50,12 86,48 64,48 64,88 36,88 36,48 14,48';

function starPoints(cx: number, cy: number, outerR: number, innerR: number): string {
  return Array.from({ length: 10 }, (_, i) => {
    const r = i % 2 ? innerR : outerR;
    const a = (Math.PI / 5) * i - Math.PI / 2;
    return `${(cx + r * Math.cos(a)).toFixed(2)},${(cy + r * Math.sin(a)).toFixed(2)}`;
  }).join(' ');
}

function PathArrowSvg({ dir, size }: { dir: PathDir; size: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      <G transform={`rotate(${DIR_ROTATION[dir]} 50 50)`}>
        <Polygon
          points={ARROW_POINTS}
          fill={C.primary}
          stroke={C.primaryDark}
          strokeWidth={5}
          strokeLinejoin="round"
        />
      </G>
    </Svg>
  );
}

export function describePathCell(size: number, cell: number): string {
  const row = Math.floor(cell / size) + 1;
  const col = (cell % size) + 1;
  return `${size}x${size} ızgara, ${row}. satır ${col}. sütun işaretli`;
}

export function describePathStimulus(
  size: number,
  start: number,
  steps: readonly PathStep[],
  mode: 'arrows' | 'repeat' | 'reverse',
  marker: PathMarker,
  color: ColorKey,
): string {
  const row = Math.floor(start / size) + 1;
  const col = (start % size) + 1;
  const markerName = marker === 'star' ? 'yıldız' : 'daire';
  const stepDesc = steps
    .map((s) => (mode === 'repeat' ? `${s.count} ${DIR_LABELS[s.dir]}` : DIR_LABELS[s.dir]))
    .join(', ');
  const placeWord = mode === 'reverse' ? 'bitiş' : 'başlangıç';
  return `${size}x${size} ızgara, ${placeWord} ${row}. satır ${col}. sütunda ${COLOR_NAMES[color]} ${markerName}. Yönler: ${stepDesc}.`;
}

/** Başlangıç veya seçenek ızgarası: tek hücrede renkli daire ya da yıldız işaretli. */
export function PathGridView({
  size,
  cell,
  marker,
  color,
  px,
}: {
  size: number;
  cell: number;
  marker: PathMarker;
  color: ColorKey;
  px: number;
}) {
  const pad = 4;
  const span = 100 - pad * 2;
  const cellSpan = span / size;
  const gap = size >= 5 ? 1.4 : 2;
  const rx = size >= 5 ? 2.2 : 3.2;
  const fill = FIGURE_COLORS[color];
  const stroke = MARKER_STROKES[color];
  const targetRow = Math.floor(cell / size);
  const targetCol = cell % size;
  const markerCx = pad + (targetCol + 0.5) * cellSpan;
  const markerCy = pad + (targetRow + 0.5) * cellSpan;

  return (
    <Svg width={px} height={px} viewBox="0 0 100 100">
      {Array.from({ length: size * size }, (_, i) => {
        const r = Math.floor(i / size);
        const c = i % size;
        const marked = i === cell;
        const x = pad + c * cellSpan + gap / 2;
        const y = pad + r * cellSpan + gap / 2;
        const side = cellSpan - gap;
        return (
          <Rect
            key={i}
            x={x}
            y={y}
            width={side}
            height={side}
            rx={rx}
            fill={marked ? C.card : C.surface}
            stroke={marked ? stroke : C.borderStrong}
            strokeWidth={marked ? 2.1 : 1.5}
          />
        );
      })}
      {marker === 'circle' ? (
        <Circle
          cx={markerCx}
          cy={markerCy}
          r={cellSpan * 0.31}
          fill={fill}
          stroke={stroke}
          strokeWidth={1.8}
        />
      ) : (
        <Polygon
          points={starPoints(markerCx, markerCy, cellSpan * 0.36, cellSpan * 0.17)}
          fill={fill}
          stroke={stroke}
          strokeWidth={1.6}
          strokeLinejoin="round"
        />
      )}
    </Svg>
  );
}

/** Yön Takibi uyaranı: üstte büyük ok/sayı kod şeridi, altta başlangıç ızgarası. */
export function PathStimulusView({ stimulus }: { stimulus: Extract<Stimulus, { type: 'path' }> }) {
  const { stimW, unit, landscape, height } = useLayout();
  const { size, start, steps, mode, marker, color } = stimulus;
  const count = steps.length;
  const stripGap = count >= 5 ? 5 : 7;
  const innerStripW = Math.max(220, stimW - 20);
  const rawTokenW = Math.floor((innerStripW - stripGap * (count - 1)) / count);

  const isRepeat = mode === 'repeat';
  const tokenW = isRepeat
    ? Math.max(58, Math.min(84, rawTokenW))
    : Math.max(38, Math.min(54, rawTokenW));
  const tokenH = isRepeat ? Math.max(44, Math.min(54, Math.round(tokenW * 0.68))) : tokenW;
  const arrowSize = isRepeat
    ? Math.max(22, Math.min(30, Math.round(tokenH * 0.58)))
    : Math.max(24, Math.min(36, Math.round(tokenW * 0.66)));
  const digitSize = Math.max(18, Math.min(26, Math.round(tokenH * 0.48)));

  const gridPx = Math.max(
    120,
    Math.min(stimW - 24, unit * 2.45, landscape ? height - 280 : height * 0.3),
  );

  return (
    <View
      accessible
      accessibilityLabel={describePathStimulus(size, start, steps, mode, marker, color)}
      style={styles.wrap}
    >
      <View style={[styles.codeStrip, { maxWidth: stimW, gap: stripGap }]}>
        {steps.map((step, i) => (
          <View
            key={i}
            style={[
              styles.token,
              isRepeat && styles.repeatToken,
              { width: tokenW, height: tokenH },
            ]}
          >
            {isRepeat ? (
              <Text style={[styles.digit, { fontSize: digitSize }]}>{step.count}</Text>
            ) : null}
            <PathArrowSvg dir={step.dir} size={arrowSize} />
          </View>
        ))}
      </View>

      <View style={styles.gridFrame}>
        <PathGridView size={size} cell={start} marker={marker} color={color} px={gridPx} />
      </View>
    </View>
  );
}

/** Yön Takibi (yolun okları): ızgarada çizilmiş başlangıç → yıldız yolu. */
export function PathRouteStimulusView({ stimulus }: { stimulus: Extract<Stimulus, { type: 'pathRoute' }> }) {
  const { stimW, unit, landscape, height } = useLayout();
  const { size, cells, color } = stimulus;
  const px = Math.max(140, Math.min(stimW - 24, unit * 2.8, landscape ? height - 210 : height * 0.34));
  const pad = 4;
  const span = 100 - pad * 2;
  const cellSpan = span / size;
  const gap = size >= 5 ? 1.4 : 2;
  const rx = size >= 5 ? 2.2 : 3.2;
  const fill = FIGURE_COLORS[color];
  const stroke = MARKER_STROKES[color];
  const centerOf = (idx: number): [number, number] => [
    pad + ((idx % size) + 0.5) * cellSpan,
    pad + (Math.floor(idx / size) + 0.5) * cellSpan,
  ];
  const pts = cells.map((idx) => centerOf(idx).map((n) => n.toFixed(2)).join(',')).join(' ');
  const [sx, sy] = centerOf(cells[0]);
  const [ex, ey] = centerOf(cells[cells.length - 1]);
  const visitedSet = new Set(cells);

  return (
    <View
      accessible
      accessibilityLabel={`${size}x${size} ızgarada ${cells.length - 1} adımlık yol`}
      style={styles.gridFrame}
    >
      <Svg width={px} height={px} viewBox="0 0 100 100">
        {Array.from({ length: size * size }, (_, i) => {
          const r = Math.floor(i / size);
          const c = i % size;
          const x = pad + c * cellSpan + gap / 2;
          const y = pad + r * cellSpan + gap / 2;
          const side = cellSpan - gap;
          return (
            <Rect
              key={i}
              x={x}
              y={y}
              width={side}
              height={side}
              rx={rx}
              fill={visitedSet.has(i) ? C.card : C.surface}
              stroke={visitedSet.has(i) ? stroke : C.borderStrong}
              strokeWidth={visitedSet.has(i) ? 1.8 : 1.4}
            />
          );
        })}
        <Polyline
          points={pts}
          fill="none"
          stroke={fill}
          strokeWidth={cellSpan * 0.22}
          strokeLinecap="round"
          strokeLinejoin="round"
          opacity={0.75}
        />
        <Circle cx={sx} cy={sy} r={cellSpan * 0.22} fill={fill} stroke={stroke} strokeWidth={1.8} />
        <Polygon
          points={starPoints(ex, ey, cellSpan * 0.34, cellSpan * 0.16)}
          fill={fill}
          stroke={stroke}
          strokeWidth={1.6}
          strokeLinejoin="round"
        />
      </Svg>
    </View>
  );
}

const TURN_LABELS: Record<PathTurnCommand, string> = {
  forward: 'İleri',
  turnRight: 'Sağa',
  turnLeft: 'Sola',
};

function TurnCommandSvg({ cmd, size }: { cmd: PathTurnCommand; size: number }) {
  if (cmd === 'forward') {
    return <PathArrowSvg dir="up" size={size} />;
  }
  const mirror = cmd === 'turnLeft';
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      <G transform={mirror ? 'translate(100 0) scale(-1 1)' : undefined}>
        <Path
          d="M 30 74 A 28 28 0 1 1 74 44"
          fill="none"
          stroke={C.primary}
          strokeWidth={11}
          strokeLinecap="round"
        />
        <Polygon points="84,48 58,44 74,24" fill={C.primary} stroke={C.primaryDark} strokeWidth={3} strokeLinejoin="round" />
      </G>
    </Svg>
  );
}

/** Yön Takibi (yön değiştirme): komut şeridi + yönlü okla başlayan ızgara. */
export function PathTurnsStimulusView({ stimulus }: { stimulus: Extract<Stimulus, { type: 'pathTurns' }> }) {
  const { stimW, unit, landscape, height } = useLayout();
  const { size, start, startDir, commands, color } = stimulus;
  const count = commands.length;
  const stripGap = count >= 5 ? 4 : 6;
  const innerStripW = Math.max(220, stimW - 18);
  const tokenW = Math.max(40, Math.min(58, Math.floor((innerStripW - stripGap * (count - 1)) / count)));
  const iconSize = Math.max(20, Math.min(28, Math.round(tokenW * 0.54)));
  const gridPx = Math.max(
    120,
    Math.min(stimW - 24, unit * 2.4, landscape ? height - 290 : height * 0.29),
  );

  const pad = 4;
  const span = 100 - pad * 2;
  const cellSpan = span / size;
  const gap = size >= 5 ? 1.4 : 2;
  const rx = size >= 5 ? 2.2 : 3.2;
  const fill = FIGURE_COLORS[color];
  const stroke = MARKER_STROKES[color];
  const sr = Math.floor(start / size);
  const sc = start % size;
  const cx = pad + (sc + 0.5) * cellSpan;
  const cy = pad + (sr + 0.5) * cellSpan;
  const arrowScale = (cellSpan * 0.72) / 100;
  const label = `${size}x${size} ızgara, başlangıç ${sr + 1}. satır ${sc + 1}. sütun, ${DIR_LABELS[startDir]} yönünde. Komutlar: ${commands.map((c) => TURN_LABELS[c]).join(', ')}.`;

  return (
    <View accessible accessibilityLabel={label} style={styles.wrap}>
      <View style={[styles.codeStrip, { maxWidth: stimW, gap: stripGap }]}>
        {commands.map((cmd, i) => (
          <View key={i} style={[styles.turnToken, { width: tokenW }]}>
            <TurnCommandSvg cmd={cmd} size={iconSize} />
            <Text style={styles.turnLabel} numberOfLines={1}>
              {TURN_LABELS[cmd]}
            </Text>
          </View>
        ))}
      </View>

      <View style={styles.gridFrame}>
        <Svg width={gridPx} height={gridPx} viewBox="0 0 100 100">
          {Array.from({ length: size * size }, (_, i) => {
            const r = Math.floor(i / size);
            const c = i % size;
            const marked = i === start;
            const x = pad + c * cellSpan + gap / 2;
            const y = pad + r * cellSpan + gap / 2;
            const side = cellSpan - gap;
            return (
              <Rect
                key={i}
                x={x}
                y={y}
                width={side}
                height={side}
                rx={rx}
                fill={marked ? C.card : C.surface}
                stroke={marked ? stroke : C.borderStrong}
                strokeWidth={marked ? 2.1 : 1.5}
              />
            );
          })}
          <G transform={`translate(${cx.toFixed(2)} ${cy.toFixed(2)}) rotate(${DIR_ROTATION[startDir]}) scale(${arrowScale.toFixed(4)}) translate(-50 -50)`}>
            <Polygon points={ARROW_POINTS} fill={fill} stroke={stroke} strokeWidth={5} strokeLinejoin="round" />
          </G>
        </Svg>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    gap: S.md,
  },
  codeStrip: {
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
  token: {
    backgroundColor: C.card,
    borderRadius: R.md,
    borderWidth: 1.5,
    borderBottomWidth: 3,
    borderColor: C.border,
    alignItems: 'center',
    justifyContent: 'center',
    ...SHADOW.card,
  },
  repeatToken: {
    flexDirection: 'row',
    gap: 2,
    paddingHorizontal: 4,
  },
  digit: {
    fontWeight: '800',
    color: C.text,
    fontVariant: ['tabular-nums'],
  },
  gridFrame: {
    backgroundColor: C.card,
    borderRadius: R.lg,
    borderWidth: 2,
    borderColor: C.border,
    padding: 8,
    ...SHADOW.card,
  },
  turnToken: {
    backgroundColor: C.card,
    borderRadius: R.md,
    borderWidth: 1.5,
    borderBottomWidth: 3,
    borderColor: C.border,
    paddingVertical: 5,
    paddingHorizontal: 2,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    ...SHADOW.card,
  },
  turnLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: C.text,
  },
});
