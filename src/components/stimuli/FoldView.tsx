import { StyleSheet, View } from 'react-native';
import Svg, { Circle, G, Line, Polygon, Polyline, Rect } from 'react-native-svg';

import type { FoldPaper, FoldStep } from '@/core/types';

import { C, R, SHADOW, useLayout } from '../theme';

type Pt = readonly [number, number];

const PAD = 10;
const SPAN = 80;
const toSvgPt = ([x, y]: Pt): Pt => [PAD + x * SPAN, PAD + y * SPAN];
const toPointsStr = (pts: readonly Pt[]): string =>
  pts.map((p) => {
    const [sx, sy] = toSvgPt(p);
    return `${sx.toFixed(1)},${sy.toFixed(1)}`;
  }).join(' ');

type HalfPlane = { fn: (p: Pt) => number };

function clipPolygon(poly: readonly Pt[], hp: HalfPlane): Pt[] {
  if (poly.length === 0) return [];
  const EPS = 1e-7;
  const out: Pt[] = [];
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % poly.length];
    const da = hp.fn(a);
    const db = hp.fn(b);
    const inA = da >= -EPS;
    const inB = db >= -EPS;
    if (inA && inB) {
      out.push(b);
    } else if (inA && !inB) {
      const t = da / (da - db);
      out.push([a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])]);
    } else if (!inA && inB) {
      const t = da / (da - db);
      out.push([a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])]);
      out.push(b);
    }
  }
  return out;
}

function polygonCentroid(poly: readonly Pt[]): Pt {
  if (poly.length === 0) return [0.5, 0.5];
  let area = 0;
  let cx = 0;
  let cy = 0;
  for (let i = 0; i < poly.length; i++) {
    const [x0, y0] = poly[i];
    const [x1, y1] = poly[(i + 1) % poly.length];
    const cross = x0 * y1 - x1 * y0;
    area += cross;
    cx += (x0 + x1) * cross;
    cy += (y0 + y1) * cross;
  }
  if (Math.abs(area) < 1e-6) {
    const sx = poly.reduce((s, p) => s + p[0], 0) / poly.length;
    const sy = poly.reduce((s, p) => s + p[1], 0) / poly.length;
    return [sx, sy];
  }
  return [cx / (3 * area), cy / (3 * area)];
}

type FoldGeom = {
  keep: HalfPlane;
  discard: HalfPlane;
  crease: [Pt, Pt];
  reflect: (p: Pt) => Pt;
  label: string;
};

const FOLD_GEOM: Record<FoldStep, FoldGeom> = {
  leftToRight: {
    keep: { fn: ([x]) => x - 0.5 },
    discard: { fn: ([x]) => 0.5 - x },
    crease: [
      [0.5, 0],
      [0.5, 1],
    ],
    reflect: ([x, y]) => [1 - x, y],
    label: 'soldan sağa katla',
  },
  rightToLeft: {
    keep: { fn: ([x]) => 0.5 - x },
    discard: { fn: ([x]) => x - 0.5 },
    crease: [
      [0.5, 0],
      [0.5, 1],
    ],
    reflect: ([x, y]) => [1 - x, y],
    label: 'sağdan sola katla',
  },
  topToBottom: {
    keep: { fn: ([, y]) => y - 0.5 },
    discard: { fn: ([, y]) => 0.5 - y },
    crease: [
      [0, 0.5],
      [1, 0.5],
    ],
    reflect: ([x, y]) => [x, 1 - y],
    label: 'yukarıdan aşağıya katla',
  },
  bottomToTop: {
    keep: { fn: ([, y]) => 0.5 - y },
    discard: { fn: ([, y]) => y - 0.5 },
    crease: [
      [0, 0.5],
      [1, 0.5],
    ],
    reflect: ([x, y]) => [x, 1 - y],
    label: 'aşağıdan yukarıya katla',
  },
  diagMainToBL: {
    keep: { fn: ([x, y]) => y - x },
    discard: { fn: ([x, y]) => x - y },
    crease: [
      [0, 0],
      [1, 1],
    ],
    reflect: ([x, y]) => [y, x],
    label: 'sol alt köşeye çapraz katla',
  },
  diagMainToTR: {
    keep: { fn: ([x, y]) => x - y },
    discard: { fn: ([x, y]) => y - x },
    crease: [
      [0, 0],
      [1, 1],
    ],
    reflect: ([x, y]) => [y, x],
    label: 'sağ üst köşeye çapraz katla',
  },
  diagAntiToBR: {
    keep: { fn: ([x, y]) => x + y - 1 },
    discard: { fn: ([x, y]) => 1 - x - y },
    crease: [
      [1, 0],
      [0, 1],
    ],
    reflect: ([x, y]) => [1 - y, 1 - x],
    label: 'sağ alt köşeye çapraz katla',
  },
  diagAntiToTL: {
    keep: { fn: ([x, y]) => 1 - x - y },
    discard: { fn: ([x, y]) => x + y - 1 },
    crease: [
      [1, 0],
      [0, 1],
    ],
    reflect: ([x, y]) => [1 - y, 1 - x],
    label: 'sol üst köşeye çapraz katla',
  },
};

function ArrowIcon({ width }: { width: number }) {
  const height = Math.round(width * 0.65);
  return (
    <Svg width={width} height={height} viewBox="0 0 36 24">
      <Line x1={3} y1={12} x2={29} y2={12} stroke={C.accent} strokeWidth={4} strokeLinecap="round" />
      <Polyline
        points="21,4 31,12 21,20"
        fill="none"
        stroke={C.accent}
        strokeWidth={4}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

function FoldStepPanel({ poly, step, panelSize }: { poly: readonly Pt[]; step: FoldStep; panelSize: number }) {
  const geom = FOLD_GEOM[step];
  const kept = clipPolygon(poly, geom.keep);
  const folded = clipPolygon(poly, geom.discard);
  const from = polygonCentroid(folded);
  const to = geom.reflect(from);
  const [fx, fy] = toSvgPt(from);
  const [tx, ty] = toSvgPt(to);
  const [cx1, cy1] = toSvgPt(geom.crease[0]);
  const [cx2, cy2] = toSvgPt(geom.crease[1]);

  const dx = tx - fx;
  const dy = ty - fy;
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;
  const sx = fx + ux * len * 0.12;
  const sy = fy + uy * len * 0.12;
  const ex = tx - ux * len * 0.12;
  const ey = ty - uy * len * 0.12;
  const head = 6.5;
  const px = -uy;
  const py = ux;
  const h1x = ex - ux * head + px * (head * 0.65);
  const h1y = ey - uy * head + py * (head * 0.65);
  const h2x = ex - ux * head - px * (head * 0.65);
  const h2y = ey - uy * head - py * (head * 0.65);

  return (
    <View style={[styles.panel, { width: panelSize, height: panelSize }]}>
      <Svg width={panelSize - 10} height={panelSize - 10} viewBox="0 0 100 100">
        <Rect
          x={PAD}
          y={PAD}
          width={SPAN}
          height={SPAN}
          fill="none"
          stroke={C.border}
          strokeWidth={1.6}
          strokeDasharray="3,3"
        />
        {kept.length >= 3 ? (
          <Polygon points={toPointsStr(kept)} fill={C.card} stroke={C.text} strokeWidth={2.2} strokeLinejoin="round" />
        ) : null}
        {folded.length >= 3 ? (
          <Polygon
            points={toPointsStr(folded)}
            fill={C.accentSoft}
            stroke={C.text}
            strokeWidth={2.2}
            strokeLinejoin="round"
          />
        ) : null}
        <Line
          x1={cx1}
          y1={cy1}
          x2={cx2}
          y2={cy2}
          stroke={C.accent}
          strokeWidth={2.6}
          strokeDasharray="5,3"
          strokeLinecap="round"
        />
        <Line x1={sx} y1={sy} x2={ex} y2={ey} stroke={C.accent} strokeWidth={3} strokeLinecap="round" />
        <Polyline
          points={`${h1x.toFixed(1)},${h1y.toFixed(1)} ${ex.toFixed(1)},${ey.toFixed(1)} ${h2x.toFixed(1)},${h2y.toFixed(1)}`}
          fill="none"
          stroke={C.accent}
          strokeWidth={3}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </Svg>
    </View>
  );
}

function PunchPanel({
  poly,
  size,
  punches,
  panelSize,
}: {
  poly: readonly Pt[];
  size: number;
  punches: readonly number[];
  panelSize: number;
}) {
  const cell = SPAN / size;
  const rHole = Math.max(3.6, cell * 0.27);

  return (
    <View style={[styles.panel, styles.punchPanel, { width: panelSize, height: panelSize }]}>
      <Svg width={panelSize - 10} height={panelSize - 10} viewBox="0 0 100 100">
        <Rect
          x={PAD}
          y={PAD}
          width={SPAN}
          height={SPAN}
          fill="none"
          stroke={C.border}
          strokeWidth={1.6}
          strokeDasharray="3,3"
        />
        {Array.from({ length: size - 1 }, (_, i) => {
          const p = PAD + (i + 1) * cell;
          return (
            <G key={i}>
              <Line x1={p} y1={PAD} x2={p} y2={PAD + SPAN} stroke={C.border} strokeWidth={0.8} opacity={0.55} />
              <Line x1={PAD} y1={p} x2={PAD + SPAN} y2={p} stroke={C.border} strokeWidth={0.8} opacity={0.55} />
            </G>
          );
        })}
        {poly.length >= 3 ? (
          <Polygon
            points={toPointsStr(poly)}
            fill={C.surface}
            stroke={C.text}
            strokeWidth={2.4}
            strokeLinejoin="round"
          />
        ) : null}
        {punches.map((idx) => {
          const r = Math.floor(idx / size);
          const c = idx % size;
          return (
            <Circle
              key={idx}
              cx={PAD + (c + 0.5) * cell}
              cy={PAD + (r + 0.5) * cell}
              r={rHole}
              fill={C.text}
              stroke={C.primary}
              strokeWidth={1.6}
            />
          );
        })}
      </Svg>
    </View>
  );
}

export function describeFoldStimulus(size: number, folds: readonly FoldStep[], punches: readonly number[]): string {
  const steps = folds.map((f, i) => `${i + 1}. adım: ${FOLD_GEOM[f].label}`).join(', ');
  return `${size}x${size} kare kağıt. ${steps}. Ardından ${punches.length} delik açılır.`;
}

export function describeFoldPaper(paper: FoldPaper): string {
  if (paper.cuts) return `${paper.size}x${paper.size} açılmış kağıt, ${paper.cuts.length} kesik kare`;
  if (paper.activeFold) return `${paper.size}x${paper.size} katlanmış saydam kağıt, ${paper.holes.length} boyalı kutu`;
  return `${paper.size}x${paper.size} açılmış kağıt, ${paper.holes.length} delik`;
}

export function FoldStimulusView({
  size,
  folds,
  punches,
}: {
  size: number;
  folds: FoldStep[];
  punches: number[];
}) {
  const { stimW, unit, landscape, height } = useLayout();
  const panelCount = folds.length + 1;
  const arrowCount = folds.length;
  const arrowW = panelCount >= 3 ? 20 : 28;
  const gap = panelCount >= 3 ? 4 : 8;
  const maxW = (stimW - arrowCount * arrowW - (panelCount + arrowCount - 1) * gap) / panelCount;
  const maxH = landscape ? height - 220 : height * 0.34;
  const panelSize = Math.max(72, Math.min(unit * 1.25, maxW, maxH));

  const stages: Pt[][] = [[[0, 0], [1, 0], [1, 1], [0, 1]]];
  for (const step of folds) {
    stages.push(clipPolygon(stages[stages.length - 1], FOLD_GEOM[step].keep));
  }

  return (
    <View accessible accessibilityLabel={describeFoldStimulus(size, folds, punches)} style={[styles.row, { gap }]}>
      {folds.map((step, i) => (
        <View key={i} style={[styles.row, { gap }]}>
          <FoldStepPanel poly={stages[i]} step={step} panelSize={panelSize} />
          <ArrowIcon width={arrowW} />
        </View>
      ))}
      <PunchPanel poly={stages[stages.length - 1]} size={size} punches={punches} panelSize={panelSize} />
    </View>
  );
}

export function FoldPaperView({ paper, size }: { paper: FoldPaper; size: number }) {
  const pad = 8;
  const span = 100 - pad * 2;
  const cell = span / paper.size;

  if (paper.cuts) {
    const cutSet = new Set(paper.cuts);
    return (
      <Svg width={size} height={size} viewBox="0 0 100 100">
        <Rect
          x={pad}
          y={pad}
          width={span}
          height={span}
          rx={4}
          fill={C.card}
          stroke={C.border}
          strokeWidth={1.6}
          strokeDasharray="3,3"
        />
        {Array.from({ length: paper.size * paper.size }, (_, idx) => {
          const r = Math.floor(idx / paper.size);
          const c = idx % paper.size;
          const isCut = cutSet.has(idx);
          return (
            <Rect
              key={idx}
              x={pad + c * cell + 0.4}
              y={pad + r * cell + 0.4}
              width={cell - 0.8}
              height={cell - 0.8}
              rx={1.5}
              fill={isCut ? C.card : C.primarySoft}
              stroke={isCut ? C.accent : C.primaryDark}
              strokeWidth={isCut ? 1.1 : 1.2}
              strokeDasharray={isCut ? '2.5,2' : undefined}
            />
          );
        })}
      </Svg>
    );
  }

  if (paper.activeFold) {
    const keptPoly = clipPolygon([[0, 0], [1, 0], [1, 1], [0, 1]], FOLD_GEOM[paper.activeFold].keep);
    const litSet = new Set(paper.holes);
    return (
      <Svg width={size} height={size} viewBox="0 0 100 100">
        <Rect
          x={PAD}
          y={PAD}
          width={SPAN}
          height={SPAN}
          rx={3}
          fill="none"
          stroke={C.border}
          strokeWidth={1.5}
          strokeDasharray="3,3"
        />
        {keptPoly.length >= 3 ? (
          <Polygon
            points={toPointsStr(keptPoly)}
            fill={C.surface}
            stroke={C.text}
            strokeWidth={2}
            strokeLinejoin="round"
          />
        ) : null}
        {Array.from({ length: paper.size * paper.size }, (_, idx) => {
          if (!litSet.has(idx)) return null;
          const r = Math.floor(idx / paper.size);
          const c = idx % paper.size;
          const step = SPAN / paper.size;
          const inset = Math.max(1.2, step * 0.14);
          return (
            <Rect
              key={idx}
              x={PAD + c * step + inset}
              y={PAD + r * step + inset}
              width={step - inset * 2}
              height={step - inset * 2}
              rx={2.5}
              fill={C.lit}
              stroke={C.primaryDark}
              strokeWidth={1.1}
            />
          );
        })}
      </Svg>
    );
  }

  const holeR = Math.max(3.2, cell * 0.28);

  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      <Rect x={pad} y={pad} width={span} height={span} rx={4} fill={C.surface} stroke={C.borderStrong} strokeWidth={2.2} />
      {Array.from({ length: paper.size - 1 }, (_, i) => {
        const pos = pad + (i + 1) * cell;
        return (
          <G key={i}>
            <Line x1={pos} y1={pad} x2={pos} y2={pad + span} stroke={C.border} strokeWidth={1} opacity={0.7} />
            <Line x1={pad} y1={pos} x2={pad + span} y2={pos} stroke={C.border} strokeWidth={1} opacity={0.7} />
          </G>
        );
      })}
      {paper.holes.map((idx) => {
        const r = Math.floor(idx / paper.size);
        const c = idx % paper.size;
        return (
          <Circle
            key={idx}
            cx={pad + (c + 0.5) * cell}
            cy={pad + (r + 0.5) * cell}
            r={holeR}
            fill={C.text}
            stroke={C.primary}
            strokeWidth={1.4}
          />
        );
      })}
    </Svg>
  );
}

function CutPanel({
  poly,
  size,
  cuts,
  panelSize,
}: {
  poly: readonly Pt[];
  size: number;
  cuts: readonly number[];
  panelSize: number;
}) {
  const cell = SPAN / size;
  return (
    <View style={[styles.panel, styles.punchPanel, { width: panelSize, height: panelSize }]}>
      <Svg width={panelSize - 10} height={panelSize - 10} viewBox="0 0 100 100">
        <Rect
          x={PAD}
          y={PAD}
          width={SPAN}
          height={SPAN}
          fill="none"
          stroke={C.border}
          strokeWidth={1.6}
          strokeDasharray="3,3"
        />
        {poly.length >= 3 ? (
          <Polygon
            points={toPointsStr(poly)}
            fill={C.primarySoft}
            stroke={C.text}
            strokeWidth={2.2}
            strokeLinejoin="round"
          />
        ) : null}
        {cuts.map((idx) => {
          const r = Math.floor(idx / size);
          const c = idx % size;
          return (
            <Rect
              key={idx}
              x={PAD + c * cell + 0.8}
              y={PAD + r * cell + 0.8}
              width={cell - 1.6}
              height={cell - 1.6}
              rx={1.5}
              fill={C.card}
              stroke={C.danger}
              strokeWidth={1.8}
              strokeDasharray="3,2"
            />
          );
        })}
      </Svg>
    </View>
  );
}

export function FoldCutStimulusView({
  size,
  folds,
  cuts,
}: {
  size: number;
  folds: FoldStep[];
  cuts: number[];
}) {
  const { stimW, unit, landscape, height } = useLayout();
  const panelCount = folds.length + 1;
  const arrowCount = folds.length;
  const arrowW = panelCount >= 3 ? 20 : 28;
  const gap = panelCount >= 3 ? 4 : 8;
  const maxW = (stimW - arrowCount * arrowW - (panelCount + arrowCount - 1) * gap) / panelCount;
  const maxH = landscape ? height - 220 : height * 0.34;
  const panelSize = Math.max(72, Math.min(unit * 1.25, maxW, maxH));

  const stages: Pt[][] = [[[0, 0], [1, 0], [1, 1], [0, 1]]];
  for (const step of folds) {
    stages.push(clipPolygon(stages[stages.length - 1], FOLD_GEOM[step].keep));
  }

  return (
    <View
      accessible
      accessibilityLabel={`${size}x${size} kağıt, ${folds.length} katlama ve ${cuts.length} kesik`}
      style={[styles.row, { gap }]}
    >
      {folds.map((step, i) => (
        <View key={i} style={[styles.row, { gap }]}>
          <FoldStepPanel poly={stages[i]} step={step} panelSize={panelSize} />
          <ArrowIcon width={arrowW} />
        </View>
      ))}
      <CutPanel poly={stages[stages.length - 1]} size={size} cuts={cuts} panelSize={panelSize} />
    </View>
  );
}

export function FoldTransparentStimulusView({
  size,
  fold,
  lit,
}: {
  size: number;
  fold: FoldStep;
  lit: number[];
}) {
  const { stimW, unit, landscape, height } = useLayout();
  const panelSize = Math.min(stimW, unit * 2.7, landscape ? height - 180 : height * 0.36);
  const geom = FOLD_GEOM[fold];
  const full: Pt[] = [[0, 0], [1, 0], [1, 1], [0, 1]];
  const folded = clipPolygon(full, geom.discard);
  const from = polygonCentroid(folded);
  const to = geom.reflect(from);
  const [fx, fy] = toSvgPt(from);
  const [tx, ty] = toSvgPt(to);
  const [cx1, cy1] = toSvgPt(geom.crease[0]);
  const [cx2, cy2] = toSvgPt(geom.crease[1]);
  const cell = SPAN / size;

  const dx = tx - fx;
  const dy = ty - fy;
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;
  const sx = fx + ux * len * 0.16;
  const sy = fy + uy * len * 0.16;
  const ex = tx - ux * len * 0.16;
  const ey = ty - uy * len * 0.16;
  const head = 6.5;
  const px = -uy;
  const py = ux;
  const h1x = ex - ux * head + px * (head * 0.65);
  const h1y = ey - uy * head + py * (head * 0.65);
  const h2x = ex - ux * head - px * (head * 0.65);
  const h2y = ey - uy * head - py * (head * 0.65);

  return (
    <View
      accessible
      accessibilityLabel={`${size}x${size} saydam kağıt, ${geom.label}, ${lit.length} işaretli kutu`}
      style={[styles.panel, { width: panelSize, height: panelSize }]}
    >
      <Svg width={panelSize - 12} height={panelSize - 12} viewBox="0 0 100 100">
        <Rect x={PAD} y={PAD} width={SPAN} height={SPAN} rx={3} fill={C.card} stroke={C.text} strokeWidth={2.2} />
        {folded.length >= 3 ? (
          <Polygon points={toPointsStr(folded)} fill={C.accentSoft} opacity={0.55} />
        ) : null}
        {Array.from({ length: size - 1 }, (_, i) => {
          const p = PAD + (i + 1) * cell;
          return (
            <G key={i}>
              <Line x1={p} y1={PAD} x2={p} y2={PAD + SPAN} stroke={C.border} strokeWidth={0.9} />
              <Line x1={PAD} y1={p} x2={PAD + SPAN} y2={p} stroke={C.border} strokeWidth={0.9} />
            </G>
          );
        })}
        {lit.map((idx) => {
          const r = Math.floor(idx / size);
          const c = idx % size;
          const inset = Math.max(1.1, cell * 0.14);
          return (
            <Rect
              key={idx}
              x={PAD + c * cell + inset}
              y={PAD + r * cell + inset}
              width={cell - inset * 2}
              height={cell - inset * 2}
              rx={2.4}
              fill={C.lit}
              stroke={C.primaryDark}
              strokeWidth={1.1}
            />
          );
        })}
        <Line
          x1={cx1}
          y1={cy1}
          x2={cx2}
          y2={cy2}
          stroke={C.accent}
          strokeWidth={3}
          strokeDasharray="5,3"
          strokeLinecap="round"
        />
        <Line x1={sx} y1={sy} x2={ex} y2={ey} stroke={C.accent} strokeWidth={3.2} strokeLinecap="round" />
        <Polyline
          points={`${h1x.toFixed(1)},${h1y.toFixed(1)} ${ex.toFixed(1)},${ey.toFixed(1)} ${h2x.toFixed(1)},${h2y.toFixed(1)}`}
          fill="none"
          stroke={C.accent}
          strokeWidth={3.2}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  panel: {
    backgroundColor: C.card,
    borderRadius: R.md,
    borderWidth: 2,
    borderColor: C.border,
    alignItems: 'center',
    justifyContent: 'center',
    ...SHADOW.card,
  },
  punchPanel: {
    borderColor: C.primary,
  },
});
