import { StyleSheet, View } from 'react-native';
import Svg, { ClipPath, Defs, Ellipse, G, Path, Rect, Text as SvgText } from 'react-native-svg';

import type { HiddenBand, Stimulus } from '@/core/types';

import { C, FIGURE_COLORS, R, SHADOW, useLayout } from '../theme';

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
});
