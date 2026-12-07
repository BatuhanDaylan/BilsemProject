import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Ellipse, G, Line, Path, Polygon, Rect } from 'react-native-svg';

import type { ClosureEyes, ClosureFigure, ClosureMaskRect, ClosurePattern, ClosureTheme, ColorKey } from '@/core/types';

import { C, FIGURE_COLORS, R, SHADOW } from '../theme';

const FIGURE_STROKES: Record<ColorKey, string> = {
  red: '#9E2318',
  blue: '#114F82',
  green: '#006B4E',
  orange: '#B57100',
  purple: '#61248F',
};

const THEME_NAMES: Record<ClosureTheme, string> = {
  owl: 'baykuş',
  robot: 'robot',
  fish: 'balık',
};

const COLOR_NAMES: Record<ColorKey, string> = {
  red: 'kırmızı',
  blue: 'mavi',
  green: 'yeşil',
  orange: 'turuncu',
  purple: 'mor',
};

export function describeClosureStimulus(figure: ClosureFigure): string {
  return `Bir kısmı beyaz maskeyle örtülü ${THEME_NAMES[figure.theme]} resmi`;
}

export function describeClosureFigure(figure: ClosureFigure): string {
  return `${COLOR_NAMES[figure.color]} ${THEME_NAMES[figure.theme]}`;
}

function renderEyes(eyes: ClosureEyes, lx: number, rx: number, cy: number, scale = 1) {
  const r = 6.2 * scale;
  if (eyes === 'open') {
    return (
      <G>
        <Circle cx={lx} cy={cy} r={r} fill="#FFFFFF" stroke="#241F36" strokeWidth={1.8} />
        <Circle cx={rx} cy={cy} r={r} fill="#FFFFFF" stroke="#241F36" strokeWidth={1.8} />
        <Circle cx={lx} cy={cy} r={r * 0.45} fill="#241F36" />
        <Circle cx={rx} cy={cy} r={r * 0.45} fill="#241F36" />
        <Circle cx={lx - r * 0.18} cy={cy - r * 0.18} r={r * 0.16} fill="#FFFFFF" />
        <Circle cx={rx - r * 0.18} cy={cy - r * 0.18} r={r * 0.16} fill="#FFFFFF" />
      </G>
    );
  }
  if (eyes === 'closed') {
    return (
      <G>
        <Circle cx={lx} cy={cy} r={r} fill="#FFFDF9" stroke="#241F36" strokeWidth={1.6} />
        <Circle cx={rx} cy={cy} r={r} fill="#FFFDF9" stroke="#241F36" strokeWidth={1.6} />
        <Path
          d={`M ${lx - r * 0.65} ${cy} Q ${lx} ${cy + r * 0.55} ${lx + r * 0.65} ${cy}`}
          fill="none"
          stroke="#241F36"
          strokeWidth={2.2}
          strokeLinecap="round"
        />
        <Path
          d={`M ${rx - r * 0.65} ${cy} Q ${rx} ${cy + r * 0.55} ${rx + r * 0.65} ${cy}`}
          fill="none"
          stroke="#241F36"
          strokeWidth={2.2}
          strokeLinecap="round"
        />
      </G>
    );
  }
  return (
    <G>
      <Rect
        x={lx - r * 1.05}
        y={cy - r * 0.85}
        width={r * 2.1}
        height={r * 1.7}
        rx={2.5}
        fill="#DFF4F6"
        stroke="#241F36"
        strokeWidth={2.2}
      />
      <Rect
        x={rx - r * 1.05}
        y={cy - r * 0.85}
        width={r * 2.1}
        height={r * 1.7}
        rx={2.5}
        fill="#DFF4F6"
        stroke="#241F36"
        strokeWidth={2.2}
      />
      <Line x1={lx + r * 1.05} y1={cy} x2={rx - r * 1.05} y2={cy} stroke="#241F36" strokeWidth={2.4} />
      <Circle cx={lx} cy={cy} r={r * 0.35} fill="#241F36" />
      <Circle cx={rx} cy={cy} r={r * 0.35} fill="#241F36" />
    </G>
  );
}

function renderBellyPattern(pattern: ClosurePattern, x: number, y: number, w: number, h: number, stroke: string) {
  const cx = x + w / 2;
  const cy = y + h / 2;
  return (
    <G>
      <Rect x={x} y={y} width={w} height={h} rx={Math.min(w, h) * 0.25} fill="#FFFDF9" stroke={stroke} strokeWidth={1.8} />
      {pattern === 'stripes' ? (
        <G>
          <Line x1={x + 4} y1={y + h * 0.32} x2={x + w - 4} y2={y + h * 0.32} stroke={stroke} strokeWidth={2.4} strokeLinecap="round" />
          <Line x1={x + 4} y1={y + h * 0.56} x2={x + w - 4} y2={y + h * 0.56} stroke={stroke} strokeWidth={2.4} strokeLinecap="round" />
          <Line x1={x + 4} y1={y + h * 0.8} x2={x + w - 4} y2={y + h * 0.8} stroke={stroke} strokeWidth={2.4} strokeLinecap="round" />
        </G>
      ) : null}
      {pattern === 'dots' ? (
        <G>
          <Circle cx={x + w * 0.3} cy={y + h * 0.34} r={2.6} fill={stroke} />
          <Circle cx={x + w * 0.7} cy={y + h * 0.34} r={2.6} fill={stroke} />
          <Circle cx={cx} cy={y + h * 0.54} r={2.6} fill={stroke} />
          <Circle cx={x + w * 0.3} cy={y + h * 0.74} r={2.6} fill={stroke} />
          <Circle cx={x + w * 0.7} cy={y + h * 0.74} r={2.6} fill={stroke} />
        </G>
      ) : null}
      {pattern === 'diamond' ? (
        <Polygon
          points={`${cx},${y + 3} ${x + w - 5},${cy} ${cx},${y + h - 3} ${x + 5},${cy}`}
          fill={stroke}
          opacity={0.85}
        />
      ) : null}
    </G>
  );
}

function OwlBody({ figure }: { figure: ClosureFigure }) {
  const fill = FIGURE_COLORS[figure.color];
  const stroke = FIGURE_STROKES[figure.color];
  return (
    <G>
      {/* top: x 24..76, y 10..26 */}
      {figure.top === 'a' ? (
        <G>
          <Polygon points="28,26 32,11 42,24" fill={fill} stroke={stroke} strokeWidth={2} strokeLinejoin="round" />
          <Polygon points="72,26 68,11 58,24" fill={fill} stroke={stroke} strokeWidth={2} strokeLinejoin="round" />
        </G>
      ) : null}
      {figure.top === 'b' ? (
        <G>
          <Circle cx={34} cy={18} r={7.5} fill={fill} stroke={stroke} strokeWidth={2} />
          <Circle cx={66} cy={18} r={7.5} fill={fill} stroke={stroke} strokeWidth={2} />
        </G>
      ) : null}
      {figure.top === 'c' ? (
        <Polygon
          points="32,25 38,11 50,18 62,11 68,25"
          fill="#F29F05"
          stroke="#B57100"
          strokeWidth={2}
          strokeLinejoin="round"
        />
      ) : null}

      {/* color gövde: x 20..80, y 26..76 */}
      <Rect x={20} y={26} width={60} height={50} rx={22} fill={fill} stroke={stroke} strokeWidth={2.5} />

      {/* eyes: x 26..74, y 30..46 */}
      {renderEyes(figure.eyes, 39, 61, 37.5, 1)}
      <Polygon points="47,42 53,42 50,46" fill="#F29F05" stroke="#B57100" strokeWidth={1.2} strokeLinejoin="round" />

      {/* pattern: x 30..70, y 50..72 */}
      {renderBellyPattern(figure.pattern, 32, 50, 36, 22, stroke)}

      {/* extra (ayaklar): x 22..78, y 76..90 */}
      {figure.extra === 'a' ? (
        <G>
          <Rect x={31} y={76} width={12} height={11} rx={4} fill="#F29F05" stroke="#B57100" strokeWidth={1.8} />
          <Rect x={57} y={76} width={12} height={11} rx={4} fill="#F29F05" stroke="#B57100" strokeWidth={1.8} />
        </G>
      ) : null}
      {figure.extra === 'b' ? (
        <G>
          <Polygon points="25,88 35,76 45,88" fill="#F29F05" stroke="#B57100" strokeWidth={1.8} strokeLinejoin="round" />
          <Polygon points="55,88 65,76 75,88" fill="#F29F05" stroke="#B57100" strokeWidth={1.8} strokeLinejoin="round" />
        </G>
      ) : null}
      {figure.extra === 'c' ? (
        <G>
          <Circle cx={36} cy={83} r={6} fill={fill} stroke={stroke} strokeWidth={1.8} />
          <Circle cx={64} cy={83} r={6} fill={fill} stroke={stroke} strokeWidth={1.8} />
        </G>
      ) : null}
    </G>
  );
}

function RobotBody({ figure }: { figure: ClosureFigure }) {
  const fill = FIGURE_COLORS[figure.color];
  const stroke = FIGURE_STROKES[figure.color];
  return (
    <G>
      {/* top: x 24..76, y 10..26 */}
      {figure.top === 'a' ? (
        <G>
          <Line x1={50} y1={26} x2={50} y2={16} stroke={stroke} strokeWidth={3} strokeLinecap="round" />
          <Circle cx={50} cy={14} r={4} fill="#F29F05" stroke="#B57100" strokeWidth={1.6} />
        </G>
      ) : null}
      {figure.top === 'b' ? (
        <G>
          <Line x1={38} y1={26} x2={34} y2={15} stroke={stroke} strokeWidth={2.6} strokeLinecap="round" />
          <Circle cx={33} cy={14} r={3.5} fill="#F29F05" stroke="#B57100" strokeWidth={1.4} />
          <Line x1={62} y1={26} x2={66} y2={15} stroke={stroke} strokeWidth={2.6} strokeLinecap="round" />
          <Circle cx={67} cy={14} r={3.5} fill="#F29F05" stroke="#B57100" strokeWidth={1.4} />
        </G>
      ) : null}
      {figure.top === 'c' ? (
        <Rect x={34} y={13} width={32} height={13} rx={5} fill="#F29F05" stroke="#B57100" strokeWidth={1.8} />
      ) : null}

      {/* color gövde: x 20..80, y 26..76 */}
      <Rect x={24} y={26} width={52} height={22} rx={6} fill={fill} stroke={stroke} strokeWidth={2.4} />
      <Rect x={20} y={48} width={60} height={28} rx={6} fill={fill} stroke={stroke} strokeWidth={2.4} />

      {/* eyes: x 26..74, y 30..46 */}
      {renderEyes(figure.eyes, 39, 61, 37.5, 0.96)}

      {/* pattern: x 30..70, y 50..72 */}
      {renderBellyPattern(figure.pattern, 32, 51, 36, 20, stroke)}

      {/* extra (ayak/teker): x 22..78, y 76..90 */}
      {figure.extra === 'a' ? (
        <G>
          <Rect x={30} y={76} width={14} height={13} rx={3} fill={stroke} />
          <Rect x={56} y={76} width={14} height={13} rx={3} fill={stroke} />
        </G>
      ) : null}
      {figure.extra === 'b' ? (
        <G>
          <Circle cx={36} cy={83} r={6.5} fill="#241F36" stroke={stroke} strokeWidth={2} />
          <Circle cx={64} cy={83} r={6.5} fill="#241F36" stroke={stroke} strokeWidth={2} />
          <Circle cx={36} cy={83} r={2.2} fill="#FFFDF9" />
          <Circle cx={64} cy={83} r={2.2} fill="#FFFDF9" />
        </G>
      ) : null}
      {figure.extra === 'c' ? (
        <Rect x={26} y={76} width={48} height={12} rx={6} fill={stroke} />
      ) : null}
    </G>
  );
}

function FishBody({ figure }: { figure: ClosureFigure }) {
  const fill = FIGURE_COLORS[figure.color];
  const stroke = FIGURE_STROKES[figure.color];
  return (
    <G>
      {/* top (sırt yüzgeci): x 28..64, y 10..26 */}
      {figure.top === 'a' ? (
        <Polygon points="34,26 46,11 58,26" fill={fill} stroke={stroke} strokeWidth={2} strokeLinejoin="round" />
      ) : null}
      {figure.top === 'b' ? (
        <Rect x={32} y={14} width={28} height={12} rx={6} fill="#F29F05" stroke="#B57100" strokeWidth={1.8} />
      ) : null}
      {figure.top === 'c' ? (
        <Polygon
          points="30,26 36,12 45,20 53,12 61,26"
          fill={fill}
          stroke={stroke}
          strokeWidth={2}
          strokeLinejoin="round"
        />
      ) : null}

      {/* extra (kuyruk): x 70..90, y 26..74 */}
      {figure.extra === 'a' ? (
        <Polygon points="70,50 89,28 89,72" fill={fill} stroke={stroke} strokeWidth={2.2} strokeLinejoin="round" />
      ) : null}
      {figure.extra === 'b' ? (
        <Polygon
          points="70,50 89,27 81,50 89,73"
          fill="#F29F05"
          stroke="#B57100"
          strokeWidth={2.2}
          strokeLinejoin="round"
        />
      ) : null}
      {figure.extra === 'c' ? (
        <G>
          <Circle cx={81} cy={38} r={8.5} fill={fill} stroke={stroke} strokeWidth={2} />
          <Circle cx={81} cy={62} r={8.5} fill={fill} stroke={stroke} strokeWidth={2} />
        </G>
      ) : null}

      {/* color gövde: x 16..70, y 28..72 */}
      <Ellipse cx={43} cy={50} rx={27} ry={22} fill={fill} stroke={stroke} strokeWidth={2.5} />

      {/* eyes (sol baş): x 18..36, y 34..56 */}
      {figure.eyes === 'open' ? (
        <G>
          <Circle cx={27} cy={45} r={6} fill="#FFFFFF" stroke="#241F36" strokeWidth={1.8} />
          <Circle cx={25.8} cy={45} r={2.8} fill="#241F36" />
          <Circle cx={24.8} cy={43.8} r={1} fill="#FFFFFF" />
        </G>
      ) : null}
      {figure.eyes === 'closed' ? (
        <G>
          <Circle cx={27} cy={45} r={6} fill="#FFFDF9" stroke="#241F36" strokeWidth={1.6} />
          <Path d="M 23 45 Q 27 49 31 45" fill="none" stroke="#241F36" strokeWidth={2} strokeLinecap="round" />
        </G>
      ) : null}
      {figure.eyes === 'glasses' ? (
        <Rect x={20} y={39} width={14} height={12} rx={3} fill="#DFF4F6" stroke="#241F36" strokeWidth={2.2} />
      ) : null}

      {/* pattern: x 40..66, y 34..66 */}
      {renderBellyPattern(figure.pattern, 41, 36, 24, 28, stroke)}
    </G>
  );
}

function ClosureFigureSvg({ figure, masks }: { figure: ClosureFigure; masks?: readonly ClosureMaskRect[] }) {
  return (
    <G>
      {figure.theme === 'owl' ? <OwlBody figure={figure} /> : null}
      {figure.theme === 'robot' ? <RobotBody figure={figure} /> : null}
      {figure.theme === 'fish' ? <FishBody figure={figure} /> : null}
      {masks
        ? masks.map((m, i) => (
            <Rect
              key={i}
              x={m.x}
              y={m.y}
              width={m.w}
              height={m.h}
              rx={2.5}
              fill="#FFFFFF"
              stroke="#C8BFA8"
              strokeWidth={1.2}
              strokeDasharray="3,2.5"
            />
          ))
        : null}
    </G>
  );
}

export function ClosureStimulusView({
  figure,
  masks,
  size,
}: {
  figure: ClosureFigure;
  masks: readonly ClosureMaskRect[];
  size: number;
}) {
  const inner = Math.max(48, size - 16);
  return (
    <View
      accessible
      accessibilityLabel={describeClosureStimulus(figure)}
      style={[styles.frame, { width: size, height: size }]}
    >
      <Svg width={inner} height={inner} viewBox="0 0 100 100">
        <Rect x={6} y={6} width={88} height={88} rx={10} fill={C.surface} />
        <ClosureFigureSvg figure={figure} masks={masks} />
      </Svg>
    </View>
  );
}

export function ClosureFigureView({ figure, size }: { figure: ClosureFigure; size: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      <ClosureFigureSvg figure={figure} />
    </Svg>
  );
}

const styles = StyleSheet.create({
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
});
