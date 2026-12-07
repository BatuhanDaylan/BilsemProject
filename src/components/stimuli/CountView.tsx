import { StyleSheet, View } from 'react-native';
import Svg, { Line } from 'react-native-svg';

import type { ColorKey, CountTarget, Stimulus } from '@/core/types';

import { C, R, SHADOW, useLayout } from '../theme';

const LINE_STROKES: Record<ColorKey, string> = {
  red: '#9E2318',
  blue: '#1B5E99',
  green: '#006B4E',
  orange: '#A86400',
  purple: '#5B2C91',
};

export function describeCountStimulus(target: CountTarget, segmentCount: number): string {
  return target === 'square'
    ? `Kare sayma şekli, ${segmentCount} çizgi`
    : `Üçgen sayma şekli, ${segmentCount} çizgi`;
}

export function CountStimulusView({
  stimulus,
}: {
  stimulus: Extract<Stimulus, { type: 'count' }>;
}) {
  const { stimW, landscape, height } = useLayout();
  const maxW = Math.min(stimW - 24, 290);
  const maxH = landscape ? Math.min(height - 220, 240) : Math.min(height * 0.34, 230);
  const scale = Math.max(0.5, Math.min(maxW / stimulus.width, maxH / stimulus.height));
  const svgW = Math.round(stimulus.width * scale);
  const svgH = Math.round(stimulus.height * scale);
  const stroke = LINE_STROKES[stimulus.color];

  return (
    <View
      accessible
      accessibilityLabel={describeCountStimulus(stimulus.target, stimulus.segments.length)}
      style={styles.frame}
    >
      <Svg width={svgW} height={svgH} viewBox={`0 0 ${stimulus.width} ${stimulus.height}`}>
        {stimulus.segments.map((seg, i) => (
          <Line
            key={i}
            x1={seg.x1}
            y1={seg.y1}
            x2={seg.x2}
            y2={seg.y2}
            stroke={stroke}
            strokeWidth={3}
            strokeLinecap="round"
          />
        ))}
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
