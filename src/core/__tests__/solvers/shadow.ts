import type { Choice, ShadowFigure, ShadowSilhouettePart, Stimulus } from '../../types';

const RASTER_RES = 32;
const CELL_SIZE = 100 / RASTER_RES;

function inRoundedRect(
  px: number,
  py: number,
  x: number,
  y: number,
  w: number,
  h: number,
  rx = 0,
): boolean {
  if (px < x || px > x + w || py < y || py > y + h) return false;
  const r = Math.min(rx, w / 2, h / 2);
  if (r <= 0) return true;
  if (px < x + r && py < y + r) return (px - (x + r)) ** 2 + (py - (y + r)) ** 2 <= r * r;
  if (px > x + w - r && py < y + r) return (px - (x + w - r)) ** 2 + (py - (y + r)) ** 2 <= r * r;
  if (px < x + r && py > y + h - r) return (px - (x + r)) ** 2 + (py - (y + h - r)) ** 2 <= r * r;
  if (px > x + w - r && py > y + h - r) return (px - (x + w - r)) ** 2 + (py - (y + h - r)) ** 2 <= r * r;
  return true;
}

function inPoly(px: number, py: number, pts: readonly [number, number][]): boolean {
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i];
    const [xj, yj] = pts[j];
    const hit = yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi;
    if (hit) inside = !inside;
  }
  return inside;
}

function hitPart(px: number, py: number, p: ShadowSilhouettePart): boolean {
  if (p.kind === 'rect') return inRoundedRect(px, py, p.x, p.y, p.w, p.h, p.rx ?? 0);
  if (p.kind === 'circle') return (px - p.cx) ** 2 + (py - p.cy) ** 2 <= p.r * p.r;
  return inPoly(px, py, p.points);
}

function boundsOf(p: ShadowSilhouettePart): [number, number, number, number] {
  if (p.kind === 'rect') return [p.x, p.y, p.x + p.w, p.y + p.h];
  if (p.kind === 'circle') return [p.cx - p.r, p.cy - p.r, p.cx + p.r, p.cy + p.r];
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const [x, y] of p.points) {
    if (x < minX) minX = x;
    if (y < minY) minY = y;
    if (x > maxX) maxX = x;
    if (y > maxY) maxY = y;
  }
  return [minX, minY, maxX, maxY];
}

/** Parça kümesinden bağımsız olarak 2B dış kontur maskesi üretir. */
export function shadowSilhouetteKey(parts: readonly ShadowSilhouettePart[], mirrorX = false): string {
  const rows = new Uint32Array(RASTER_RES);
  for (let k = 0; k < parts.length; k++) {
    const part = parts[k];
    const [bx0, by0, bx1, by1] = boundsOf(part);
    const minX = mirrorX ? 100 - bx1 : bx0;
    const maxX = mirrorX ? 100 - bx0 : bx1;
    const c0 = Math.max(0, Math.floor(minX / CELL_SIZE));
    const c1 = Math.min(RASTER_RES - 1, Math.ceil(maxX / CELL_SIZE));
    const r0 = Math.max(0, Math.floor(by0 / CELL_SIZE));
    const r1 = Math.min(RASTER_RES - 1, Math.ceil(by1 / CELL_SIZE));
    for (let r = r0; r <= r1; r++) {
      const py = (r + 0.5) * CELL_SIZE + 0.0001;
      let row = rows[r];
      for (let c = c0; c <= c1; c++) {
        const bit = 1 << c;
        if (row & bit) continue;
        const rawX = (c + 0.5) * CELL_SIZE;
        const px = mirrorX ? 100 - rawX : rawX;
        if (hitPart(px, py, part)) row |= bit;
      }
      rows[r] = row;
    }
  }
  return Array.from(rows).join(':');
}

export function shadowChoiceVisualKey(figure: ShadowFigure): string {
  const colors = figure.parts.map((p) => p.color).join(',');
  return `shadow:${figure.theme}:${shadowSilhouetteKey(figure.parts, false)}:${colors}`;
}

export function shadowFits(
  stimulus: Extract<Stimulus, { type: 'shadow' }>,
  choice: Extract<Choice, { type: 'shadowFigure' }>,
): boolean {
  return (
    shadowSilhouetteKey(stimulus.parts, Boolean(stimulus.mirrored)) ===
    shadowSilhouetteKey(choice.figure.parts, false)
  );
}

test('shadow çözücüsü dış konturu ve aynalamayı doğrular', () => {
  const parts: ShadowSilhouettePart[] = [
    { kind: 'rect', x: 20, y: 30, w: 40, h: 40 },
    { kind: 'circle', cx: 30, cy: 20, r: 8 },
  ];
  const fig: ShadowFigure = {
    theme: 'robot',
    parts: [
      { kind: 'rect', x: 20, y: 30, w: 40, h: 40, color: 'red' },
      { kind: 'circle', cx: 30, cy: 20, r: 8, color: 'blue' },
    ],
    details: [],
  };
  expect(shadowFits({ type: 'shadow', parts }, { type: 'shadowFigure', figure: fig })).toBe(true);
  expect(shadowFits({ type: 'shadow', parts, mirrored: true }, { type: 'shadowFigure', figure: fig })).toBe(false);
});
