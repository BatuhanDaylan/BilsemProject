// Bağımsız çözücüler: grup 6 (karışık resim, eksik bölüm, resimli yapboz, parçanın yeri, gölge, resimdeki şekiller).
// Üreteç kodunu içe aktarmaz; yalnızca uyaran ve seçeneklerdeki ham şekil verisini bağımsız örnekler.
import type {
  Choice,
  JigsawEdge,
  JigsawEdges,
  JigsawTabs,
  PictureCrop,
  Question,
  Stimulus,
  VectorPicture,
  VectorShape,
} from '../../types';

const MIN_PAIR_DIFF = 0.06;
const SAMPLE_N = 10;

function invRotate(px: number, py: number, cx: number, cy: number, deg: number): [number, number] {
  const rad = (-deg * Math.PI) / 180;
  const dx = px - cx;
  const dy = py - cy;
  const c = Math.cos(rad);
  const s = Math.sin(rad);
  return [cx + dx * c - dy * s, cy + dx * s + dy * c];
}

function insidePoly(px: number, py: number, pts: readonly [number, number][]): boolean {
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const xi = pts[i][0];
    const yi = pts[i][1];
    const xj = pts[j][0];
    const yj = pts[j][1];
    const hit = yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi;
    if (hit) inside = !inside;
  }
  return inside;
}

function hitsShape(px: number, py: number, sh: VectorShape): boolean {
  if (sh.kind === 'circle') {
    const dx = px - sh.cx;
    const dy = py - sh.cy;
    return dx * dx + dy * dy <= sh.r * sh.r;
  }
  if (sh.kind === 'ellipse') {
    const [x, y] = sh.rotate ? invRotate(px, py, sh.cx, sh.cy, sh.rotate) : [px, py];
    const nx = (x - sh.cx) / sh.rx;
    const ny = (y - sh.cy) / sh.ry;
    return nx * nx + ny * ny <= 1;
  }
  if (sh.kind === 'rect') {
    const cx = sh.x + sh.w / 2;
    const cy = sh.y + sh.h / 2;
    const [x, y] = sh.rotate ? invRotate(px, py, cx, cy, sh.rotate) : [px, py];
    return x >= sh.x && x <= sh.x + sh.w && y >= sh.y && y <= sh.y + sh.h;
  }
  let x = px;
  let y = py;
  if (sh.rotate) {
    let sx = 0;
    let sy = 0;
    for (const [qx, qy] of sh.points) {
      sx += qx;
      sy += qy;
    }
    [x, y] = invRotate(px, py, sx / sh.points.length, sy / sh.points.length, sh.rotate);
  }
  return insidePoly(x, y, sh.points);
}

function pixelAt(pic: VectorPicture, px: number, py: number, shadow: boolean): string {
  for (let i = pic.shapes.length - 1; i >= 0; i--) {
    if (hitsShape(px, py, pic.shapes[i])) return shadow ? '#' : pic.shapes[i].fill;
  }
  return '';
}

const rasters = new WeakMap<VectorPicture, Map<string, string[]>>();

function rasterCrop(pic: VectorPicture, crop: PictureCrop, shadow: boolean, n = SAMPLE_N): string[] {
  const key = `${crop.x},${crop.y},${crop.size},${shadow},${n}`;
  let known = rasters.get(pic);
  if (!known) rasters.set(pic, (known = new Map()));
  const hit = known.get(key);
  if (hit) return hit;
  const out: string[] = new Array(n * n);
  const step = crop.size / n;
  let k = 0;
  for (let r = 0; r < n; r++) {
    const py = crop.y + (r + 0.5) * step;
    for (let c = 0; c < n; c++) {
      const px = crop.x + (c + 0.5) * step;
      out[k++] = pixelAt(pic, px, py, shadow);
    }
  }
  known.set(key, out);
  return out;
}

function diffRatio(a: readonly string[], b: readonly string[]): number {
  let d = 0;
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) d++;
  return a.length === 0 ? 0 : d / a.length;
}

function fgRatio(s: readonly string[]): number {
  let c = 0;
  for (let i = 0; i < s.length; i++) if (s[i] !== '') c++;
  return s.length === 0 ? 0 : c / s.length;
}

function allPairsDistinct(samplesList: readonly (readonly string[])[], minDiff = MIN_PAIR_DIFF): boolean {
  for (let i = 0; i < samplesList.length; i++) {
    for (let j = i + 1; j < samplesList.length; j++) {
      if (diffRatio(samplesList[i], samplesList[j]) < minDiff) return false;
    }
  }
  return true;
}

const FULL: PictureCrop = { x: 0, y: 0, size: 100 };

function cellCrop3(cell: number): PictureCrop {
  const s = 100 / 3;
  return { x: (cell % 3) * s, y: Math.floor(cell / 3) * s, size: s };
}

function expectedEdges(tabs: JigsawTabs, cell: number): JigsawEdges {
  const r = Math.floor(cell / 3);
  const c = cell % 3;
  const top: JigsawEdge = r === 0 ? 0 : ((-tabs.h[r - 1][c]) as JigsawEdge);
  const right: JigsawEdge = c === 2 ? 0 : tabs.v[r][c];
  const bottom: JigsawEdge = r === 2 ? 0 : tabs.h[r][c];
  const left: JigsawEdge = c === 0 ? 0 : ((-tabs.v[r][c - 1]) as JigsawEdge);
  return [top, right, bottom, left];
}

// --- Görsel anahtarlar (choiceVisualKey) ------------------------------------

export function vectorPictureVisualKey(pic: VectorPicture): string {
  return `vpic:${rasterCrop(pic, FULL, false, 8).join(',')}`;
}

export function pictureCropVisualKey(pic: VectorPicture, crop: PictureCrop): string {
  return `vcrop:${crop.size}:${rasterCrop(pic, crop, false, 8).join(',')}`;
}

export function jigsawPieceVisualKey(pic: VectorPicture, cell: number, edges: JigsawEdges): string {
  return `vjig:${edges.join(',')}:${rasterCrop(pic, cellCrop3(cell), false, 8).join(',')}`;
}

export function vectorShadowGroupVisualKey(pics: readonly VectorPicture[]): string {
  return `vsgrp:${pics.map((p) => rasterCrop(p, FULL, true, 8).join(',')).join('|')}`;
}

// --- 1. assemble:scrambled-picture ------------------------------------------

export function scrambledPictureFits(
  q: Question,
  choice: Extract<Choice, { type: 'vectorPicture' }>,
): boolean {
  if (q.stimulus.type !== 'scrambledPicture') return false;
  const { picture, order } = q.stimulus;
  if (order.length !== 4 || new Set(order).size !== 4) return false;
  // En az bir parça yerinden oynamış olmalı
  if (order.every((v, i) => v === i)) return false;

  const optionSamples = q.options.map((o) =>
    o.type === 'vectorPicture' ? rasterCrop(o.picture, FULL, false) : null,
  );
  if (optionSamples.some((x) => x === null)) return false;
  if (!allPairsDistinct(optionSamples as string[][])) return false;

  const target = rasterCrop(picture, FULL, false);
  const cand = rasterCrop(choice.picture, FULL, false);
  return diffRatio(target, cand) < 0.01;
}

// --- 2. closure:missing-part ------------------------------------------------

export function missingPartFits(
  q: Question,
  choice: Extract<Choice, { type: 'pictureCrop' }>,
): boolean {
  if (q.stimulus.type !== 'missingPart') return false;
  const { picture, hole } = q.stimulus;
  if (choice.crop.size !== hole.size) return false;

  const target = rasterCrop(picture, hole, false);
  if (fgRatio(target) < 0.15) return false;

  const optionSamples: string[][] = [];
  for (const o of q.options) {
    if (o.type !== 'pictureCrop' || o.crop.size !== hole.size) return false;
    const s = rasterCrop(o.picture, o.crop, false);
    if (fgRatio(s) < 0.15) return false;
    optionSamples.push(s);
  }
  if (!allPairsDistinct(optionSamples)) return false;

  const cand = rasterCrop(choice.picture, choice.crop, false);
  return diffRatio(target, cand) < 0.01;
}

// --- 3. puzzle:picture-jigsaw -----------------------------------------------

export function pictureJigsawFits(
  q: Question,
  choice: Extract<Choice, { type: 'jigsawPiece' }>,
): boolean {
  if (q.stimulus.type !== 'pictureJigsaw') return false;
  const { picture, missingCell, tabs } = q.stimulus;
  const expEdges = expectedEdges(tabs, missingCell);
  const edgesEq = (a: JigsawEdges, b: JigsawEdges) =>
    a[0] === b[0] && a[1] === b[1] && a[2] === b[2] && a[3] === b[3];

  const optionSamples: string[][] = [];
  for (const o of q.options) {
    if (o.type !== 'jigsawPiece') return false;
    if (!edgesEq(o.edges, expEdges)) return false;
    const s = rasterCrop(o.picture, cellCrop3(o.cell), false);
    if (fgRatio(s) < 0.15) return false;
    optionSamples.push(s);
  }
  if (!allPairsDistinct(optionSamples)) return false;

  const target = rasterCrop(picture, cellCrop3(missingCell), false);
  const cand = rasterCrop(choice.picture, cellCrop3(choice.cell), false);
  return diffRatio(target, cand) < 0.01;
}

// --- 4. puzzle:piece-place --------------------------------------------------

export function piecePlaceFits(
  s: Extract<Stimulus, { type: 'piecePlace' }>,
  value: number,
): boolean {
  if (s.holes.length !== 4 || new Set(s.holes).size !== 4) return false;
  const holeSamples = s.holes.map((cell) => rasterCrop(s.picture, cellCrop3(cell), false));
  if (holeSamples.some((hs) => fgRatio(hs) < 0.15)) return false;
  if (!allPairsDistinct(holeSamples)) return false;

  const pieceSamples = rasterCrop(s.picture, s.pieceCrop, false);
  const matching: number[] = [];
  for (let i = 0; i < 4; i++) {
    if (diffRatio(holeSamples[i], pieceSamples) < 0.01) matching.push(i + 1);
  }
  return matching.length === 1 && matching[0] === value;
}

// --- 5. shadow:whose-shadow -------------------------------------------------

export function vectorShadowFits(
  q: Question,
  choice: Extract<Choice, { type: 'vectorPicture' }>,
): boolean {
  if (q.stimulus.type !== 'vectorShadow') return false;
  const optionMasks: string[][] = [];
  for (const o of q.options) {
    if (o.type !== 'vectorPicture') return false;
    optionMasks.push(rasterCrop(o.picture, FULL, true));
  }
  if (!allPairsDistinct(optionMasks)) return false;

  const targetMask = rasterCrop(q.stimulus.picture, FULL, true);
  const candMask = rasterCrop(choice.picture, FULL, true);
  return diffRatio(targetMask, candMask) < 0.01;
}

// --- 6. shadow:group --------------------------------------------------------

export function vectorShadowGroupFits(
  q: Question,
  choice: Extract<Choice, { type: 'vectorShadowGroup' }>,
): boolean {
  if (q.stimulus.type !== 'vectorShadowGroup') return false;
  const masks = (pics: readonly VectorPicture[]) => pics.map((p) => rasterCrop(p, FULL, true, 20));
  // Yer yer karşılaştırılır: en az bir yerdeki gölge açıkça (≥%10) farklıysa iki grup ayırt edilir.
  const groupDiff = (a: string[][], b: string[][]) => Math.max(...a.map((m, i) => diffRatio(m, b[i])));

  const optionMasks: string[][][] = [];
  for (const o of q.options) {
    if (o.type !== 'vectorShadowGroup' || o.pictures.length !== 3) return false;
    optionMasks.push(masks(o.pictures));
  }
  if (optionMasks.some((a, i) => optionMasks.some((b, j) => i < j && groupDiff(a, b) < 0.1))) return false;

  return groupDiff(masks(q.stimulus.pictures), masks(choice.pictures)) < 0.01;
}

// --- 7. count:picture-shapes ------------------------------------------------

export function pictureShapesFits(
  s: Extract<Stimulus, { type: 'pictureShapes' }>,
  value: number,
): boolean {
  const { picture, target } = s;
  const shapes = picture.shapes;

  // Belirsizlik denetimi: dikdörtgen sorulurken kareye yakın dikdörtgen, daire sorulurken elips olmamalı.
  if (target === 'rect') {
    for (const sh of shapes) {
      if (sh.kind === 'rect') {
        const ratio = Math.max(sh.w / sh.h, sh.h / sh.w);
        if (ratio < 1.35) return false;
      }
    }
  }
  if (target === 'circle') {
    if (shapes.some((sh) => sh.kind === 'ellipse')) return false;
  }

  const targetIndices: number[] = [];
  shapes.forEach((sh, idx) => {
    if (target === 'circle' && sh.kind === 'circle') targetIndices.push(idx);
    else if (target === 'rect' && sh.kind === 'rect') targetIndices.push(idx);
    else if (target === 'triangle' && sh.kind === 'polygon' && sh.points.length === 3) {
      targetIndices.push(idx);
    }
  });

  if (targetIndices.length < 2 || targetIndices.length > 7) return false;

  // Görünürlük denetimi: sayılan her şekil örneklemede >= %70 görünür olmalı.
  const totalPts = new Map<number, number>();
  const visiblePts = new Map<number, number>();
  for (const idx of targetIndices) {
    totalPts.set(idx, 0);
    visiblePts.set(idx, 0);
  }

  const gridN = 25;
  const step = 100 / gridN;
  for (let r = 0; r < gridN; r++) {
    const py = (r + 0.5) * step;
    for (let c = 0; c < gridN; c++) {
      const px = (c + 0.5) * step;
      let topIdx = -1;
      for (let i = shapes.length - 1; i >= 0; i--) {
        if (hitsShape(px, py, shapes[i])) {
          topIdx = i;
          break;
        }
      }
      for (const idx of targetIndices) {
        if (hitsShape(px, py, shapes[idx])) {
          totalPts.set(idx, (totalPts.get(idx) ?? 0) + 1);
          if (topIdx === idx) visiblePts.set(idx, (visiblePts.get(idx) ?? 0) + 1);
        }
      }
    }
  }

  for (const idx of targetIndices) {
    const tot = totalPts.get(idx) ?? 0;
    const vis = visiblePts.get(idx) ?? 0;
    if (tot === 0 || vis / tot < 0.7) return false;
  }

  return value === targetIndices.length;
}

if (typeof test === 'function') {
  test('group6 çözücüleri elle kurulmuş örnekleri doğrular', () => {
    const picA: VectorPicture = {
      id: 'a',
      label: 'A',
      shapes: [
        { kind: 'rect', x: 10, y: 10, w: 35, h: 80, fill: '#D93829' },
        { kind: 'circle', cx: 70, cy: 70, r: 20, fill: '#1B75BC' },
      ],
    };
    const picB: VectorPicture = {
      id: 'b',
      label: 'B',
      shapes: [
        { kind: 'polygon', points: [[10, 90], [50, 10], [90, 90]], fill: '#009E73' },
      ],
    };
    const picC: VectorPicture = {
      id: 'c',
      label: 'C',
      shapes: [
        { kind: 'rect', x: 10, y: 55, w: 80, h: 35, fill: '#F29F05' },
        { kind: 'circle', cx: 30, cy: 25, r: 15, fill: '#8E3CC8' },
      ],
    };
    const picD: VectorPicture = {
      id: 'd',
      label: 'D',
      shapes: [
        { kind: 'circle', cx: 50, cy: 50, r: 40, fill: '#FF6B8B' },
      ],
    };

    const qShadow: Question = {
      id: 't1',
      skill: 'shadow',
      difficulty: 1,
      prompt: 'Bu gölge hangisine aittir?',
      stimulus: { type: 'vectorShadow', picture: picA },
      options: [picA, picB, picC, picD].map((picture) => ({ type: 'vectorPicture', picture })),
      answerIndex: 0,
      variant: 'whose-shadow',
    };
    expect(vectorShadowFits(qShadow, { type: 'vectorPicture', picture: picA })).toBe(true);
    expect(vectorShadowFits(qShadow, { type: 'vectorPicture', picture: picB })).toBe(false);

    const geoPic: VectorPicture = {
      id: 'geo',
      label: 'Geo',
      shapes: [
        { kind: 'rect', x: 10, y: 50, w: 40, h: 20, fill: '#D93829' },
        { kind: 'rect', x: 60, y: 50, w: 30, h: 15, fill: '#1B75BC' },
        { kind: 'polygon', points: [[10, 45], [30, 15], [50, 45]], fill: '#009E73' },
        { kind: 'circle', cx: 75, cy: 25, r: 12, fill: '#FACC15' },
      ],
    };
    expect(pictureShapesFits({ type: 'pictureShapes', picture: geoPic, target: 'rect' }, 2)).toBe(true);
    expect(pictureShapesFits({ type: 'pictureShapes', picture: geoPic, target: 'rect' }, 3)).toBe(false);
  });
}
