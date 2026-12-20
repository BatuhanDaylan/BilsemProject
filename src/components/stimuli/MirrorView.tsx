import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, G, Line, Path, Rect, Text as SvgText } from 'react-native-svg';

import type { Grid } from '@/core/types';

import { C, R, S, SHADOW, T, useLayout } from '../theme';

function MirrorGridSvg({
  grid,
  axis,
  size,
}: {
  grid: Grid;
  axis: 'diagMain' | 'diagAnti' | 'water' | 'double';
  size: number;
}) {
  const pad = 10;
  const span = 80;
  const cell = span / grid.size;
  const litSet = new Set(grid.lit);

  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      <Rect x={pad} y={pad} width={span} height={span} rx={4} fill={C.surface} stroke={C.borderStrong} strokeWidth={1.8} />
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
      {axis === 'diagMain' ? (
        <Line
          x1={4}
          y1={4}
          x2={96}
          y2={96}
          stroke={C.accent}
          strokeWidth={3.4}
          strokeDasharray="6,4"
          strokeLinecap="round"
        />
      ) : null}
      {axis === 'diagAnti' ? (
        <Line
          x1={96}
          y1={4}
          x2={4}
          y2={96}
          stroke={C.accent}
          strokeWidth={3.4}
          strokeDasharray="6,4"
          strokeLinecap="round"
        />
      ) : null}
    </Svg>
  );
}

export function MirrorGridStimulusView({
  grid,
  axis,
}: {
  grid: Grid;
  axis: 'diagMain' | 'diagAnti' | 'water' | 'double';
}) {
  const { stimW, unit } = useLayout();
  const baseSize = Math.min(stimW - 40, unit * 2.5);

  if (axis === 'water') {
    const waveW = baseSize + 16;
    const wavePath = `M 4 10 Q ${waveW * 0.125} 2, ${waveW * 0.25} 10 T ${waveW * 0.5} 10 T ${waveW * 0.75} 10 T ${waveW - 4} 10`;
    return (
      <View accessible accessibilityLabel={`${grid.size}x${grid.size} şekil ve altta su yüzeyi`} style={styles.col}>
        <View style={[styles.frame, { width: baseSize, height: baseSize }]}>
          <MirrorGridSvg grid={grid} axis="water" size={baseSize - 12} />
        </View>
        <Svg width={waveW} height={20}>
          <Path d={wavePath} fill="none" stroke={C.accent} strokeWidth={3.5} strokeLinecap="round" />
        </Svg>
        <View style={styles.badge}>
          <Text style={styles.badgeText}>Su</Text>
        </View>
      </View>
    );
  }

  if (axis === 'double') {
    const boxSize = Math.min(baseSize, stimW - 96);
    const lineLen = boxSize + 8;
    return (
      <View
        accessible
        accessibilityLabel={`${grid.size}x${grid.size} şekil, sağda ve altta çift ayna`}
        style={styles.col}
      >
        <View style={styles.row}>
          <View style={[styles.frame, { width: boxSize, height: boxSize }]}>
            <MirrorGridSvg grid={grid} axis="double" size={boxSize - 12} />
          </View>
          <View style={[styles.vBar, { height: lineLen }]}>
            <Svg width={12} height={lineLen}>
              <Line
                x1={6}
                y1={4}
                x2={6}
                y2={lineLen - 4}
                stroke={C.accent}
                strokeWidth={3.2}
                strokeDasharray="6,5"
                strokeLinecap="round"
              />
            </Svg>
          </View>
        </View>
        <View style={[styles.hBar, { width: lineLen, marginRight: 22 }]}>
          <Svg width={lineLen} height={12}>
            <Line
              x1={4}
              y1={6}
              x2={lineLen - 4}
              y2={6}
              stroke={C.accent}
              strokeWidth={3.2}
              strokeDasharray="6,5"
              strokeLinecap="round"
            />
          </Svg>
        </View>
        <View style={styles.badge}>
          <Text style={styles.badgeText}>Çift ayna</Text>
        </View>
      </View>
    );
  }

  return (
    <View
      accessible
      accessibilityLabel={`${grid.size}x${grid.size} şekil ve çapraz ayna çizgisi`}
      style={styles.col}
    >
      <View style={[styles.frame, { width: baseSize, height: baseSize }]}>
        <MirrorGridSvg grid={grid} axis={axis} size={baseSize - 12} />
      </View>
      <View style={styles.badge}>
        <Text style={styles.badgeText}>Çapraz ayna</Text>
      </View>
    </View>
  );
}

export function MirrorClockStimulusView({ hour, minute }: { hour: number; minute: number }) {
  const { stimW, unit } = useLayout();
  const clockSize = Math.min(unit * 2.2, stimW - 110);
  const lineH = clockSize + 8;

  const minAngle = (minute / 60) * 360 - 90;
  const hourAngle = (((hour % 12) + minute / 60) / 12) * 360 - 90;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const hx = 50 + 22 * Math.cos(toRad(hourAngle));
  const hy = 50 + 22 * Math.sin(toRad(hourAngle));
  const mx = 50 + 34 * Math.cos(toRad(minAngle));
  const my = 50 + 34 * Math.sin(toRad(minAngle));

  return (
    <View accessible accessibilityLabel="Analog saat ve sağda ayna" style={styles.row}>
      <View style={[styles.frame, { width: clockSize, height: clockSize }]}>
        <Svg width={clockSize - 12} height={clockSize - 12} viewBox="0 0 100 100">
          <Circle cx={50} cy={50} r={45} fill={C.card} stroke={C.primary} strokeWidth={3.2} />
          {Array.from({ length: 12 }, (_, i) => {
            const a = toRad(i * 30 - 90);
            const major = i % 3 === 0;
            const r1 = major ? 35 : 38;
            const r2 = 42;
            return (
              <Line
                key={i}
                x1={50 + r1 * Math.cos(a)}
                y1={50 + r1 * Math.sin(a)}
                x2={50 + r2 * Math.cos(a)}
                y2={50 + r2 * Math.sin(a)}
                stroke={major ? C.text : C.muted}
                strokeWidth={major ? 3.2 : 1.8}
                strokeLinecap="round"
              />
            );
          })}
          <Line x1={50} y1={50} x2={hx} y2={hy} stroke={C.text} strokeWidth={4.5} strokeLinecap="round" />
          <Line x1={50} y1={50} x2={mx} y2={my} stroke={C.primary} strokeWidth={3} strokeLinecap="round" />
          <Circle cx={50} cy={50} r={3.6} fill={C.accent} />
        </Svg>
      </View>
      <View style={[styles.vBar, { height: lineH }]}>
        <Svg width={12} height={lineH}>
          <Line
            x1={6}
            y1={4}
            x2={6}
            y2={lineH - 4}
            stroke={C.accent}
            strokeWidth={3.5}
            strokeDasharray="7,5"
            strokeLinecap="round"
          />
        </Svg>
      </View>
      <View style={styles.badge}>
        <Text style={styles.badgeText}>Ayna</Text>
      </View>
    </View>
  );
}

export function MirrorTextStimulusView({ text }: { text: string }) {
  const { stimW, unit } = useLayout();
  const cardW = Math.min(stimW - 16, Math.max(180, unit * 2.8));
  const cardH = Math.max(82, Math.min(108, unit * 1.15));
  const fontSize = text.length >= 5 ? 36 : text.length === 4 ? 42 : 48;

  return (
    <View accessible accessibilityLabel="Aynadaki ters yazı" style={styles.col}>
      <View style={[styles.frame, { width: cardW, height: cardH }]}>
        <Svg width={cardW - 16} height={cardH - 16} viewBox="0 0 220 80">
          <G transform="translate(220, 0) scale(-1, 1)">
            <SvgText
              x={110}
              y={54}
              fill={C.text}
              fontSize={fontSize}
              fontWeight="800"
              textAnchor="middle"
              letterSpacing={4}
            >
              {text}
            </SvgText>
          </G>
        </Svg>
      </View>
      <View style={styles.badge}>
        <Text style={styles.badgeText}>Aynadaki görüntü</Text>
      </View>
    </View>
  );
}

export function MirrorSymmetricStimulusView({ axis }: { axis: 'vertical' | 'horizontal' }) {
  return (
    <View
      accessible
      accessibilityLabel={axis === 'vertical' ? 'Dikey simetri çizgisi' : 'Yatay simetri çizgisi'}
      style={styles.symWrap}
    >
      <Svg width={44} height={44} viewBox="0 0 44 44">
        <Rect x={4} y={4} width={36} height={36} rx={6} fill={C.surface} stroke={C.borderStrong} strokeWidth={1.8} />
        {axis === 'vertical' ? (
          <Line
            x1={22}
            y1={2}
            x2={22}
            y2={42}
            stroke={C.accent}
            strokeWidth={3}
            strokeDasharray="5,4"
            strokeLinecap="round"
          />
        ) : (
          <Line
            x1={2}
            y1={22}
            x2={42}
            y2={22}
            stroke={C.accent}
            strokeWidth={3}
            strokeDasharray="5,4"
            strokeLinecap="round"
          />
        )}
      </Svg>
      <Text style={styles.badgeText}>{axis === 'vertical' ? 'Dikey simetri çizgisi' : 'Yatay simetri çizgisi'}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  col: { alignItems: 'center', gap: S.xs },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  frame: {
    backgroundColor: C.card,
    borderRadius: R.md,
    borderWidth: 2,
    borderColor: C.border,
    padding: 6,
    alignItems: 'center',
    justifyContent: 'center',
    ...SHADOW.card,
  },
  vBar: {
    width: 12,
    borderRadius: R.pill,
    backgroundColor: C.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hBar: {
    height: 12,
    borderRadius: R.pill,
    backgroundColor: C.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badge: {
    backgroundColor: C.accentSoft,
    borderColor: C.accent,
    borderWidth: 1.5,
    borderRadius: R.pill,
    paddingHorizontal: 12,
    paddingVertical: 4,
  },
  badgeText: { ...T.label, color: C.accent },
  symWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: S.sm,
    backgroundColor: C.accentSoft,
    borderColor: C.accent,
    borderWidth: 1.5,
    borderRadius: R.lg,
    paddingHorizontal: S.md,
    paddingVertical: S.xs,
  },
});
