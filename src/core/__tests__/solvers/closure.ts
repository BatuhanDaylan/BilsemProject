import type { ClosureFigure, ClosureMaskRect, ClosureTheme, Stimulus } from '../../types';

export type ClosureAttr = 'color' | 'top' | 'eyes' | 'pattern' | 'extra';
export const CLOSURE_ATTRS: readonly ClosureAttr[] = ['color', 'top', 'eyes', 'pattern', 'extra'];

const FIG_BOX = { x: 10, y: 10, w: 80, h: 80 } as const;

const OWL_ROBOT_REGIONS: Record<ClosureAttr, ClosureMaskRect> = {
  top: { x: 24, y: 10, w: 52, h: 16 },
  eyes: { x: 26, y: 30, w: 48, h: 16 },
  pattern: { x: 30, y: 50, w: 40, h: 22 },
  extra: { x: 22, y: 76, w: 56, h: 14 },
  color: { x: 20, y: 26, w: 60, h: 50 },
};

const FISH_REGIONS: Record<ClosureAttr, ClosureMaskRect> = {
  top: { x: 28, y: 10, w: 36, h: 16 },
  eyes: { x: 18, y: 34, w: 18, h: 22 },
  pattern: { x: 40, y: 34, w: 26, h: 32 },
  extra: { x: 70, y: 26, w: 20, h: 48 },
  color: { x: 16, y: 28, w: 54, h: 44 },
};

export function regionForAttr(theme: ClosureTheme, attr: ClosureAttr): ClosureMaskRect {
  return theme === 'fish' ? FISH_REGIONS[attr] : OWL_ROBOT_REGIONS[attr];
}

function pointInMask(px: number, py: number, masks: readonly ClosureMaskRect[]): boolean {
  for (const m of masks) {
    if (px >= m.x && px <= m.x + m.w && py >= m.y && py <= m.y + m.h) return true;
  }
  return false;
}

/** Verilen öznitelik bölgesinin maskeler dışında kalan görünür oranını (0..1) hesaplar. */
export function visibleRatio(region: ClosureMaskRect, masks: readonly ClosureMaskRect[]): number {
  let total = 0;
  let visible = 0;
  for (let y = region.y; y < region.y + region.h; y++) {
    const py = y + 0.5;
    for (let x = region.x; x < region.x + region.w; x++) {
      total++;
      if (!pointInMask(x + 0.5, py, masks)) visible++;
    }
  }
  return total === 0 ? 0 : visible / total;
}

/** Figür kutusu üzerindeki toplam maske örtme oranını (0..1) hesaplar. */
export function closureOcclusionRatio(masks: readonly ClosureMaskRect[]): number {
  return 1 - visibleRatio(FIG_BOX, masks);
}

export function closureChoiceVisualKey(figure: ClosureFigure): string {
  return `closureFigure:${figure.theme}:${figure.color}:${figure.top}:${figure.eyes}:${figure.pattern}:${figure.extra}`;
}

/** Bağımsız çözücü: görünür bölgedeki tüm özniteliklerle tutarlıysa true döner. */
export function closureFits(
  stimulus: Extract<Stimulus, { type: 'closure' }>,
  candidate: ClosureFigure,
): boolean {
  if (candidate.theme !== stimulus.figure.theme) return false;
  for (const attr of CLOSURE_ATTRS) {
    const ratio = visibleRatio(regionForAttr(stimulus.figure.theme, attr), stimulus.masks);
    if (ratio > 0.05 && candidate[attr] !== stimulus.figure[attr]) {
      return false;
    }
  }
  return true;
}

test('closureFits: görünür öznitelik farkını reddeder, yalnızca örtülü farkı tutarlı sayar', () => {
  const base: ClosureFigure = {
    theme: 'owl',
    color: 'blue',
    top: 'a',
    eyes: 'open',
    pattern: 'dots',
    extra: 'b',
  };
  const stim: Extract<Stimulus, { type: 'closure' }> = {
    type: 'closure',
    figure: base,
    masks: [{ x: 10, y: 10, w: 80, h: 20 }], // yalnızca top örtülü
  };
  expect(closureFits(stim, base)).toBe(true);
  expect(closureFits(stim, { ...base, eyes: 'closed' })).toBe(false);
  expect(closureFits(stim, { ...base, top: 'b' })).toBe(true);
});
