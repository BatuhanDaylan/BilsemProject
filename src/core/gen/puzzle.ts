import { assemble } from '../generators';
import { pick, randInt, sample, shuffle } from '../random';
import type {
  ColorKey,
  JigsawEdge,
  JigsawEdges,
  JigsawTabs,
  PuzzlePiece,
  PuzzlePoint,
  Question,
  Rng,
  VectorPicture,
} from '../types';
import {
  colorSimilarity,
  foregroundRatio,
  grid3CellCrop,
  jigsawCellEdges,
  pixelDiffRatio,
  sampleCropGrid,
  VECTOR_PICTURES,
} from './vectorPictures';

const PROMPT_PUZZLE = 'İşaretli yere hangi parça gelir?';
const PROMPT_PICTURE_JIGSAW = 'Yapbozun eksik parçası hangisidir?';
const PROMPT_PIECE_PLACE = 'Alttaki parça resimde kaç numaralı yere aittir?';
const COLORS: readonly ColorKey[] = ['red', 'blue', 'green', 'orange', 'purple'];
const EPS = 1e-6;

function roundHalf(v: number): number {
  return Math.round(v * 2) / 2;
}

function cross(a: PuzzlePoint, b: PuzzlePoint, c: PuzzlePoint): number {
  return (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
}

export function polygonArea(poly: readonly PuzzlePoint[]): number {
  let sum = 0;
  for (let i = 0; i < poly.length; i++) {
    const [x1, y1] = poly[i];
    const [x2, y2] = poly[(i + 1) % poly.length];
    sum += x1 * y2 - x2 * y1;
  }
  return Math.abs(sum) / 2;
}

function signedArea(poly: readonly PuzzlePoint[]): number {
  let sum = 0;
  for (let i = 0; i < poly.length; i++) {
    const [x1, y1] = poly[i];
    const [x2, y2] = poly[(i + 1) % poly.length];
    sum += x1 * y2 - x2 * y1;
  }
  return sum / 2;
}

export function polygonCentroid(poly: readonly PuzzlePoint[]): PuzzlePoint {
  const sa = signedArea(poly);
  if (Math.abs(sa) < EPS) {
    const sx = poly.reduce((acc, p) => acc + p[0], 0);
    const sy = poly.reduce((acc, p) => acc + p[1], 0);
    return [sx / poly.length, sy / poly.length];
  }
  let cx = 0;
  let cy = 0;
  for (let i = 0; i < poly.length; i++) {
    const [x1, y1] = poly[i];
    const [x2, y2] = poly[(i + 1) % poly.length];
    const f = x1 * y2 - x2 * y1;
    cx += (x1 + x2) * f;
    cy += (y1 + y2) * f;
  }
  return [cx / (6 * sa), cy / (6 * sa)];
}

function minEdgeLength(poly: readonly PuzzlePoint[]): number {
  let min = Infinity;
  for (let i = 0; i < poly.length; i++) {
    const [x1, y1] = poly[i];
    const [x2, y2] = poly[(i + 1) % poly.length];
    const len = Math.hypot(x2 - x1, y2 - y1);
    if (len < min) min = len;
  }
  return min;
}

function inscribedRadius(poly: readonly PuzzlePoint[]): number {
  const [cx, cy] = polygonCentroid(poly);
  let minD = Infinity;
  for (let i = 0; i < poly.length; i++) {
    const [x1, y1] = poly[i];
    const [x2, y2] = poly[(i + 1) % poly.length];
    const len = Math.hypot(x2 - x1, y2 - y1);
    if (len < EPS) return 0;
    const dist = Math.abs((x2 - x1) * (y1 - cy) - (x1 - cx) * (y2 - y1)) / len;
    if (dist < minD) minD = dist;
  }
  return minD;
}

function cleanPolygon(raw: readonly PuzzlePoint[]): PuzzlePoint[] {
  const pts: PuzzlePoint[] = raw.map(([x, y]) => [roundHalf(x), roundHalf(y)]);
  const dedup: PuzzlePoint[] = [];
  for (const p of pts) {
    const prev = dedup[dedup.length - 1];
    if (!prev || Math.hypot(p[0] - prev[0], p[1] - prev[1]) >= 0.4) {
      dedup.push(p);
    }
  }
  if (dedup.length > 1) {
    const first = dedup[0];
    const last = dedup[dedup.length - 1];
    if (Math.hypot(first[0] - last[0], first[1] - last[1]) < 0.4) dedup.pop();
  }
  if (dedup.length < 3) return [];

  if (signedArea(dedup) < 0) dedup.reverse();

  // Ardışık doğrusal (collinear) köşeleri temizle
  const out: PuzzlePoint[] = [];
  for (let i = 0; i < dedup.length; i++) {
    const prev = dedup[(i - 1 + dedup.length) % dedup.length];
    const cur = dedup[i];
    const next = dedup[(i + 1) % dedup.length];
    const edgeLen = Math.hypot(next[0] - prev[0], next[1] - prev[1]);
    if (edgeLen < EPS) continue;
    const distToLine = Math.abs(cross(prev, cur, next)) / edgeLen;
    if (distToLine >= 0.35) out.push(cur);
  }
  return out.length >= 3 ? out : [];
}

function isConvexSimple(poly: readonly PuzzlePoint[]): boolean {
  if (poly.length < 3) return false;
  let sign = 0;
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % poly.length];
    const c = poly[(i + 2) % poly.length];
    const cr = cross(a, b, c);
    if (Math.abs(cr) < 1e-3) return false;
    const s = cr > 0 ? 1 : -1;
    if (sign === 0) sign = s;
    else if (sign !== s) return false;
  }
  return true;
}

function bounds(poly: readonly PuzzlePoint[]): { minX: number; minY: number; maxX: number; maxY: number } {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const [x, y] of poly) {
    if (x < minX) minX = x;
    if (y < minY) minY = y;
    if (x > maxX) maxX = x;
    if (y > maxY) maxY = y;
  }
  return { minX, minY, maxX, maxY };
}

function clipHalfPlane(poly: readonly PuzzlePoint[], nx: number, ny: number, c: number, keepLe: boolean): PuzzlePoint[] {
  const out: PuzzlePoint[] = [];
  const val = (p: PuzzlePoint) => nx * p[0] + ny * p[1] - c;
  const inside = (v: number) => (keepLe ? v <= EPS : v >= -EPS);

  for (let i = 0; i < poly.length; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % poly.length];
    const va = val(a);
    const vb = val(b);
    const inA = inside(va);
    const inB = inside(vb);

    if (inA && inB) {
      out.push(b);
    } else if (inA && !inB) {
      const t = va / (va - vb);
      out.push([a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])]);
    } else if (!inA && inB) {
      const t = va / (va - vb);
      out.push([a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])]);
      out.push(b);
    }
  }
  return cleanPolygon(out);
}

function splitConvexPolygon(
  poly: readonly PuzzlePoint[],
  nx: number,
  ny: number,
  t: number,
): [PuzzlePoint[], PuzzlePoint[]] | null {
  let minP = Infinity;
  let maxP = -Infinity;
  for (const [x, y] of poly) {
    const p = nx * x + ny * y;
    if (p < minP) minP = p;
    if (p > maxP) maxP = p;
  }
  const c = roundHalf(minP + t * (maxP - minP));
  const left = clipHalfPlane(poly, nx, ny, c, true);
  const right = clipHalfPlane(poly, nx, ny, c, false);
  if (left.length < 3 || right.length < 3) return null;
  if (!isConvexSimple(left) || !isConvexSimple(right)) return null;
  if (
    polygonArea(left) < 420 ||
    polygonArea(right) < 420 ||
    minEdgeLength(left) < 12 ||
    minEdgeLength(right) < 12 ||
    inscribedRadius(left) < 8 ||
    inscribedRadius(right) < 8
  ) {
    return null;
  }
  return [left, right];
}

export function normalizePolygon(poly: readonly PuzzlePoint[]): PuzzlePoint[] {
  const cleaned = cleanPolygon(poly);
  if (cleaned.length < 3) return [...poly];
  const { minX, minY } = bounds(cleaned);
  const shifted: PuzzlePoint[] = cleaned.map(([x, y]) => [roundHalf(x - minX), roundHalf(y - minY)]);
  let bestIdx = 0;
  for (let i = 1; i < shifted.length; i++) {
    const [bx, by] = shifted[bestIdx];
    const [px, py] = shifted[i];
    if (px < bx || (px === bx && py < by)) bestIdx = i;
  }
  return [...shifted.slice(bestIdx), ...shifted.slice(0, bestIdx)];
}

function polygonKey(poly: readonly PuzzlePoint[]): string {
  return normalizePolygon(poly)
    .map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`)
    .join(';');
}

function pointInConvex(px: number, py: number, poly: readonly PuzzlePoint[]): boolean {
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % poly.length];
    if (cross(a, b, [px, py]) < -1e-4) return false;
  }
  return true;
}

const RASTER_N = 40;

function rasterXorArea(a: readonly PuzzlePoint[], b: readonly PuzzlePoint[]): number {
  const ba = bounds(a);
  const bb = bounds(b);
  const maxW = Math.max(ba.maxX - ba.minX, bb.maxX - bb.minX, 1);
  const maxH = Math.max(ba.maxY - ba.minY, bb.maxY - bb.minY, 1);
  const stepX = maxW / RASTER_N;
  const stepY = maxH / RASTER_N;
  let diffCells = 0;
  for (let r = 0; r < RASTER_N; r++) {
    const py = (r + 0.5) * stepY;
    for (let c = 0; c < RASTER_N; c++) {
      const px = (c + 0.5) * stepX;
      if (pointInConvex(px, py, a) !== pointInConvex(px, py, b)) diffCells++;
    }
  }
  return diffCells * stepX * stepY;
}

function polygonsVisuallyDistinct(a: readonly PuzzlePoint[], b: readonly PuzzlePoint[]): boolean {
  const na = normalizePolygon(a);
  const nb = normalizePolygon(b);
  if (polygonKey(na) === polygonKey(nb)) return false;
  const ba = bounds(na);
  const bb = bounds(nb);
  const sizeDiff = Math.max(Math.abs(ba.maxX - bb.maxX), Math.abs(ba.maxY - bb.maxY));
  const xorArea = rasterXorArea(na, nb);
  return xorArea >= 120 || (sizeDiff >= 6 && xorArea >= 80);
}

function isAxisAlignedRect(poly: readonly PuzzlePoint[]): boolean {
  if (poly.length !== 4) return false;
  for (let i = 0; i < 4; i++) {
    const [x1, y1] = poly[i];
    const [x2, y2] = poly[(i + 1) % 4];
    if (Math.abs(x2 - x1) > EPS && Math.abs(y2 - y1) > EPS) return false;
  }
  return true;
}

function aspectRatio(poly: readonly PuzzlePoint[]): number {
  const b = bounds(poly);
  const w = Math.max(b.maxX - b.minX, EPS);
  const h = Math.max(b.maxY - b.minY, EPS);
  return w / h;
}

function aspectRatioDiff(a: readonly PuzzlePoint[], b: readonly PuzzlePoint[]): number {
  const r1 = aspectRatio(a);
  const r2 = aspectRatio(b);
  return Math.max(r1 / r2, r2 / r1);
}

function hasClearDiagonalEdge(poly: readonly PuzzlePoint[]): boolean {
  const minAngleRad = (10 * Math.PI) / 180;
  for (let i = 0; i < poly.length; i++) {
    const [x1, y1] = poly[i];
    const [x2, y2] = poly[(i + 1) % poly.length];
    const dx = Math.abs(x2 - x1);
    const dy = Math.abs(y2 - y1);
    if (dx >= 7 && dy >= 7) {
      const ang = Math.atan2(Math.min(dx, dy), Math.max(dx, dy));
      if (ang >= minAngleRad) return true;
    }
  }
  return false;
}

function triangleEdgeAngles(tri: readonly PuzzlePoint[]): number[] {
  const angles: number[] = [];
  for (let i = 0; i < 3; i++) {
    const [x1, y1] = tri[i];
    const [x2, y2] = tri[(i + 1) % 3];
    let ang = Math.atan2(y2 - y1, x2 - x1);
    if (ang < 0) ang += Math.PI * 2;
    angles.push(ang);
  }
  return angles.sort((u, v) => u - v);
}

function circularAngleDiff(a: number, b: number): number {
  const diff = Math.abs(a - b) % (Math.PI * 2);
  return Math.min(diff, Math.PI * 2 - diff);
}

function trianglesDifferInAngleOrOrientation(a: readonly PuzzlePoint[], b: readonly PuzzlePoint[]): boolean {
  if (a.length !== 3 || b.length !== 3) return false;
  const aa = triangleEdgeAngles(a);
  const bb = triangleEdgeAngles(b);
  let bestMaxDiff = Infinity;
  for (let shift = 0; shift < 3; shift++) {
    let maxDiff = 0;
    for (let i = 0; i < 3; i++) {
      const diff = circularAngleDiff(aa[i], bb[(i + shift) % 3]);
      if (diff > maxDiff) maxDiff = diff;
    }
    if (maxDiff < bestMaxDiff) bestMaxDiff = maxDiff;
  }
  return bestMaxDiff >= (8 * Math.PI) / 180;
}

function transformPolygon(
  poly: readonly PuzzlePoint[],
  kind: 'rot90' | 'rot180' | 'rot270' | 'flipX' | 'flipY',
): PuzzlePoint[] {
  const [cx, cy] = polygonCentroid(poly);
  const raw: PuzzlePoint[] = poly.map(([x, y]) => {
    const dx = x - cx;
    const dy = y - cy;
    switch (kind) {
      case 'rot90':
        return [cx - dy, cy + dx];
      case 'rot180':
        return [cx - dx, cy - dy];
      case 'rot270':
        return [cx + dy, cy - dx];
      case 'flipX':
        return [cx - dx, cy + dy];
      case 'flipY':
        return [cx + dx, cy - dy];
    }
  });
  return normalizePolygon(raw);
}

function perturbOneVertex(
  target: readonly PuzzlePoint[],
  accepted: readonly PuzzlePoint[][],
  rng: Rng,
  extraCheck?: (cand: PuzzlePoint[]) => boolean,
): PuzzlePoint[] | null {
  const norm = normalizePolygon(target);
  const dirs: readonly [number, number][] = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
    [0.7, 0.7],
    [-0.7, 0.7],
    [0.7, -0.7],
    [-0.7, -0.7],
  ];
  const steps = isAxisAlignedRect(norm) ? [16, 20, 14] : [14, 18, 11];
  const indices = shuffle(
    rng,
    norm.map((_, i) => i),
  );

  for (const idx of indices) {
    for (const step of steps) {
      for (const [dx, dy] of shuffle(rng, dirs)) {
        const candRaw: PuzzlePoint[] = norm.map((pt, i) =>
          i === idx ? [roundHalf(pt[0] + dx * step), roundHalf(pt[1] + dy * step)] : pt,
        );
        const cand = normalizePolygon(candRaw);
        if (cand.length !== norm.length) continue;
        if (!isConvexSimple(cand)) continue;
        const b = bounds(cand);
        if (b.maxX > 82 || b.maxY > 82) continue;
        if (polygonArea(cand) < 350 || minEdgeLength(cand) < 11 || inscribedRadius(cand) < 6.5) continue;
        if (extraCheck && !extraCheck(cand)) continue;
        if (accepted.every((other) => polygonsVisuallyDistinct(cand, other))) {
          return cand;
        }
      }
    }
  }
  return null;
}

function buildOptionsFromRegions(
  regions: readonly PuzzlePoint[][],
  d: number,
  rng: Rng,
): { targetIndex: number; correct: PuzzlePoint[]; distractors: PuzzlePoint[][] } | null {
  const regionKeys = new Set(regions.map(polygonKey));
  const candidateTargets = shuffle(
    rng,
    regions.map((_, i) => i),
  );

  for (const targetIndex of candidateTargets) {
    const correct = normalizePolygon(regions[targetIndex]);
    const correctIsRect = isAxisAlignedRect(correct);
    const triangleOnlyMode = d >= 5 && correct.length === 3;

    const accepted: PuzzlePoint[][] = [correct];
    const perturbedList: PuzzlePoint[][] = [];
    const otherRegionList: PuzzlePoint[][] = [];

    const isAcceptableDistractor = (cand: PuzzlePoint[]): boolean => {
      if (triangleOnlyMode) {
        if (cand.length !== 3) return false;
        if (!trianglesDifferInAngleOrOrientation(correct, cand)) return false;
      }
      if (correctIsRect) {
        if (isAxisAlignedRect(cand)) {
          if (aspectRatioDiff(correct, cand) < 1.3) return false;
          // Diğer dikdörtgen çeldiricilerle de belirgin en-boy farkı olsun.
          for (const prev of accepted.slice(1)) {
            if (isAxisAlignedRect(prev) && aspectRatioDiff(prev, cand) < 1.25) return false;
          }
        } else if (!hasClearDiagonalEdge(cand)) {
          return false;
        }
      }
      return accepted.every((p) => polygonsVisuallyDistinct(cand, p));
    };

    if (triangleOnlyMode) {
      // d=5 üçgen boşluk: tüm çeldiriciler üçgen olmalı ve açı/yönelimle ayrışmalı.
      const otherTriangles = shuffle(
        rng,
        regions
          .filter((_, i) => i !== targetIndex)
          .map(normalizePolygon)
          .filter((p) => p.length === 3),
      );
      for (const reg of otherTriangles) {
        if (otherRegionList.length >= 1) break;
        if (isAcceptableDistractor(reg)) {
          accepted.push(reg);
          otherRegionList.push(reg);
        }
      }
      if (otherRegionList.length === 0) continue;

      const transforms = shuffle(rng, ['rot90', 'rot180', 'rot270', 'flipX', 'flipY'] as const);
      for (const kind of transforms) {
        if (accepted.length >= 4) break;
        const cand = transformPolygon(correct, kind);
        if (cand.length !== 3 || !isConvexSimple(cand)) continue;
        const b = bounds(cand);
        if (b.maxX > 82 || b.maxY > 82) continue;
        if (regionKeys.has(polygonKey(cand))) continue;
        if (isAcceptableDistractor(cand)) {
          accepted.push(cand);
          perturbedList.push(cand);
        }
      }

      while (accepted.length < 4) {
        const extra = perturbOneVertex(correct, accepted, rng, (cand) => {
          if (regionKeys.has(polygonKey(cand))) return false;
          return isAcceptableDistractor(cand);
        });
        if (!extra) break;
        accepted.push(extra);
        perturbedList.push(extra);
      }

      if (accepted.length < 4 && perturbedList.length >= 1) {
        for (const reg of otherTriangles) {
          if (accepted.length >= 4) break;
          if (isAcceptableDistractor(reg)) {
            accepted.push(reg);
            otherRegionList.push(reg);
          }
        }
      }

      if (accepted.length === 4 && otherRegionList.length >= 1 && perturbedList.length >= 1) {
        return { targetIndex, correct, distractors: [...perturbedList, ...otherRegionList].slice(0, 3) };
      }
      continue;
    }

    const perturbCheck = (cand: PuzzlePoint[]) => {
      if (regionKeys.has(polygonKey(cand))) return false;
      return isAcceptableDistractor(cand);
    };

    const firstPerturbed = perturbOneVertex(correct, accepted, rng, perturbCheck);
    if (!firstPerturbed) continue;
    accepted.push(firstPerturbed);
    perturbedList.push(firstPerturbed);

    const others = shuffle(
      rng,
      regions.filter((_, i) => i !== targetIndex).map(normalizePolygon),
    );
    for (const reg of others) {
      if (otherRegionList.length >= 2) break;
      if (isAcceptableDistractor(reg)) {
        accepted.push(reg);
        otherRegionList.push(reg);
      }
    }

    if (otherRegionList.length === 0) continue;

    while (accepted.length < 4) {
      const extraPerturbed = perturbOneVertex(correct, accepted, rng, perturbCheck);
      if (!extraPerturbed) break;
      accepted.push(extraPerturbed);
      perturbedList.push(extraPerturbed);
    }

    // Yüksek zorlukta da en az 1 köşe oynatılmış + en az 1 diğer bölge garantisi var.
    if (accepted.length === 4) {
      const distractors = d >= 4 ? [...perturbedList, ...otherRegionList] : [...otherRegionList, ...perturbedList];
      return { targetIndex, correct, distractors: distractors.slice(0, 3) };
    }
  }

  return null;
}

function pickCutAngleDeg(rng: Rng, wantDiagonal: boolean): number {
  if (!wantDiagonal) return rng() < 0.5 ? 0 : 90;
  const band = rng() < 0.5 ? [22, 68] : [112, 158];
  return randInt(rng, band[0], band[1]);
}

function tryGenerateRegions(rng: Rng, d: number): PuzzlePoint[][] | null {
  const shapeKind = Math.floor(rng() * 3);
  const base: PuzzlePoint[] =
    shapeKind === 0
      ? [
          [10, 10],
          [90, 10],
          [90, 90],
          [10, 90],
        ]
      : shapeKind === 1
        ? [
            [10, 18],
            [90, 18],
            [90, 82],
            [10, 82],
          ]
        : [
            [18, 10],
            [82, 10],
            [82, 90],
            [18, 90],
          ];

  const targetCount = d <= 1 ? 3 : d === 2 ? 4 : d === 3 ? (rng() < 0.5 ? 4 : 5) : d === 4 ? 5 : 6;
  const minDiagonals = d <= 2 ? 0 : d === 3 ? 1 : d === 4 ? 2 : 3;

  let regions: PuzzlePoint[][] = [base];
  let diagonalCount = 0;
  let firstOrthoDeg: number | null = null;

  for (let step = 0; step < targetCount - 1; step++) {
    const remainingCuts = targetCount - 1 - step;
    const mustDiag = diagonalCount + remainingCuts <= minDiagonals;
    const allowDiag = d >= 3;
    const wantDiagonal = allowDiag && (mustDiag || (d >= 4 ? rng() < 0.78 : step === remainingCuts - 1 || rng() < 0.45));

    // Bölünebilirliği yüksek büyük bölgelerden birini seç.
    const ordered = [...regions]
      .map((poly, idx) => ({ poly, idx, area: polygonArea(poly) }))
      .sort((a, b) => b.area - a.area);
    const pool = ordered.slice(0, Math.min(2, ordered.length));
    const chosen = pick(rng, pool);

    let splitDone = false;
    for (let cutTry = 0; cutTry < 16; cutTry++) {
      const deg: number =
        !wantDiagonal && d <= 1 && step === 1 && firstOrthoDeg !== null
          ? firstOrthoDeg === 0
            ? 90
            : 0
          : pickCutAngleDeg(rng, wantDiagonal);
      const rad = (deg * Math.PI) / 180;
      const nx = Math.cos(rad);
      const ny = Math.sin(rad);
      // d1'de daha asimetrik (~30/70) kesimler; d2'de de belirgin oran çeşitliliği.
      const t =
        d <= 1
          ? rng() < 0.5
            ? 0.27 + rng() * 0.08
            : 0.65 + rng() * 0.08
          : d === 2
            ? rng() < 0.5
              ? 0.27 + rng() * 0.11
              : 0.62 + rng() * 0.11
            : 0.34 + rng() * 0.32;
      const res = splitConvexPolygon(chosen.poly, nx, ny, t);
      if (res) {
        regions = [...regions.slice(0, chosen.idx), res[0], res[1], ...regions.slice(chosen.idx + 1)];
        if (wantDiagonal) diagonalCount++;
        else if (firstOrthoDeg === null) firstOrthoDeg = deg;
        splitDone = true;
        break;
      }
    }
    if (!splitDone) return null;
  }

  return regions;
}

const FALLBACK_SPECS: Record<number, readonly { deg: number; t: number }[]> = {
  1: [
    { deg: 90, t: 0.3 },
    { deg: 0, t: 0.32 },
  ],
  2: [
    { deg: 90, t: 0.25 },
    { deg: 0, t: 0.3 },
    { deg: 90, t: 0.36 },
  ],
  3: [
    { deg: 0, t: 0.4 },
    { deg: 90, t: 0.42 },
    { deg: 35, t: 0.48 },
  ],
  4: [
    { deg: 26, t: 0.44 },
    { deg: 118, t: 0.42 },
    { deg: 150, t: 0.48 },
    { deg: 64, t: 0.46 },
  ],
  5: [
    { deg: 26, t: 0.44 },
    { deg: 118, t: 0.42 },
    { deg: 150, t: 0.48 },
    { deg: 64, t: 0.46 },
    { deg: 132, t: 0.45 },
  ],
};

function buildFallbackRegions(d: number): PuzzlePoint[][] {
  let regions: PuzzlePoint[][] = [
    [
      [10, 10],
      [90, 10],
      [90, 90],
      [10, 90],
    ],
  ];
  const cuts = FALLBACK_SPECS[d] ?? FALLBACK_SPECS[3];
  for (const { deg, t } of cuts) {
    const rad = (deg * Math.PI) / 180;
    const nx = Math.cos(rad);
    const ny = Math.sin(rad);
    let largestIdx = 0;
    let largestArea = -1;
    for (let i = 0; i < regions.length; i++) {
      const area = polygonArea(regions[i]);
      if (area > largestArea) {
        largestArea = area;
        largestIdx = i;
      }
    }
    const res = splitConvexPolygon(regions[largestIdx], nx, ny, t);
    if (res) {
      regions = [...regions.slice(0, largestIdx), res[0], res[1], ...regions.slice(largestIdx + 1)];
    }
  }
  return regions;
}

const CELLS_9 = [0, 1, 2, 3, 4, 5, 6, 7, 8] as const;

function randomTab(rng: Rng): JigsawEdge {
  return rng() < 0.5 ? 1 : -1;
}

function makeJigsawTabs(rng: Rng): JigsawTabs {
  return {
    v: [
      [randomTab(rng), randomTab(rng)],
      [randomTab(rng), randomTab(rng)],
      [randomTab(rng), randomTab(rng)],
    ],
    h: [
      [randomTab(rng), randomTab(rng), randomTab(rng)],
      [randomTab(rng), randomTab(rng), randomTab(rng)],
    ],
  };
}

type JigsawOption = { picture: VectorPicture; cell: number; edges: JigsawEdges };

export function generatePictureJigsaw(rng: Rng, d: number): Question {
  const targetPic = pick(rng, VECTOR_PICTURES);
  const tabs = makeJigsawTabs(rng);
  const scored = CELLS_9.map((cell) => {
    const samples = sampleCropGrid(targetPic, grid3CellCrop(cell), 12, false);
    return { cell, samples, fg: foregroundRatio(samples) };
  });
  const good = scored.filter((c) => c.fg >= 0.25);
  const missing = pick(rng, good.length > 0 ? good : scored);
  const edges = jigsawCellEdges(tabs, missing.cell);

  const correct: JigsawOption = { picture: targetPic, cell: missing.cell, edges };
  const accepted: JigsawOption[] = [correct];
  const acceptedSamples: (readonly string[])[] = [missing.samples];

  const tryAdd = (opt: JigsawOption, samples: readonly string[], minDiff: number): boolean => {
    if (accepted.length >= 4) return false;
    if (foregroundRatio(samples) < 0.2) return false;
    if (acceptedSamples.some((prev) => pixelDiffRatio(prev, samples) < minDiff)) return false;
    accepted.push(opt);
    acceptedSamples.push(samples);
    return true;
  };

  const samePicMax = d >= 3 ? 3 : 2;
  for (const cand of shuffle(rng, scored.filter((c) => c.cell !== missing.cell))) {
    if (accepted.length - 1 >= samePicMax) break;
    tryAdd({ picture: targetPic, cell: cand.cell, edges }, cand.samples, 0.14);
  }

  if (accepted.length < 4) {
    const others = VECTOR_PICTURES.filter((p) => p.id !== targetPic.id)
      .map((p) => ({ p, sim: colorSimilarity(targetPic, p) }))
      .sort((a, b) => b.sim - a.sim)
      .map((x) => x.p);
    for (const pic of [...shuffle(rng, others.slice(0, 6)), ...others.slice(6)]) {
      if (accepted.length >= 4) break;
      for (const cell of shuffle(rng, CELLS_9)) {
        if (accepted.length >= 4) break;
        const s = sampleCropGrid(pic, grid3CellCrop(cell), 12, false);
        if (tryAdd({ picture: pic, cell, edges }, s, 0.14)) break;
      }
    }
  }

  // Deterministik yedek
  if (accepted.length < 4) {
    for (const pic of VECTOR_PICTURES) {
      if (accepted.length >= 4) break;
      for (const cell of CELLS_9) {
        if (accepted.length >= 4) break;
        const s = sampleCropGrid(pic, grid3CellCrop(cell), 12, false);
        tryAdd({ picture: pic, cell, edges }, s, 0.08);
      }
    }
  }

  return assemble(
    rng,
    'puzzle',
    d,
    PROMPT_PICTURE_JIGSAW,
    { type: 'pictureJigsaw', picture: targetPic, missingCell: missing.cell, tabs },
    correct,
    accepted.slice(1, 4),
    (opt) => ({ type: 'jigsawPiece', picture: opt.picture, cell: opt.cell, edges: opt.edges }),
    'picture-jigsaw',
  );
}

function pickFourDistinctHoles(rng: Rng, pic: VectorPicture, minDiff: number): number[] | null {
  const scored = shuffle(rng, CELLS_9).map((cell) => {
    const samples = sampleCropGrid(pic, grid3CellCrop(cell), 12, false);
    return { cell, samples, fg: foregroundRatio(samples) };
  });
  const chosen: { cell: number; samples: readonly string[] }[] = [];
  for (const item of scored) {
    if (item.fg < 0.2) continue;
    if (chosen.every((prev) => pixelDiffRatio(prev.samples, item.samples) >= minDiff)) {
      chosen.push({ cell: item.cell, samples: item.samples });
      if (chosen.length === 4) {
        return chosen.map((c) => c.cell).sort((a, b) => a - b);
      }
    }
  }
  return null;
}

export function generatePiecePlace(rng: Rng, d: number): Question {
  const startIdx = Math.floor(rng() * VECTOR_PICTURES.length);
  let targetPic = VECTOR_PICTURES[startIdx];
  let holeList: number[] | null = null;

  for (let i = 0; i < VECTOR_PICTURES.length; i++) {
    const cand = VECTOR_PICTURES[(startIdx + i) % VECTOR_PICTURES.length];
    const found = pickFourDistinctHoles(rng, cand, 0.14);
    if (found) {
      targetPic = cand;
      holeList = found;
      break;
    }
  }

  if (!holeList) {
    // Deterministik yedek (daha gevşek eşikle)
    for (const cand of VECTOR_PICTURES) {
      const found = pickFourDistinctHoles(() => 0.5, cand, 0.08);
      if (found) {
        targetPic = cand;
        holeList = found;
        break;
      }
    }
  }

  const holes = (holeList ?? [0, 2, 4, 8]) as [number, number, number, number];
  const targetIdx = randInt(rng, 0, 3);
  const correct = targetIdx + 1;
  const distractors = [1, 2, 3, 4].filter((n) => n !== correct);
  const pieceCrop = grid3CellCrop(holes[targetIdx]);

  return assemble(
    rng,
    'puzzle',
    d,
    PROMPT_PIECE_PLACE,
    { type: 'piecePlace', picture: targetPic, holes, pieceCrop },
    correct,
    distractors,
    (value) => ({ type: 'number', value }),
    'piece-place',
  );
}

/** Düz kesim, resimli yapboz veya parçanın yeri (Yapboz) sorusu üretir. */
export function generatePuzzle(rng: Rng, d: number): Question {
  let chosenRegions: PuzzlePoint[][] | null = null;
  let built: { targetIndex: number; correct: PuzzlePoint[]; distractors: PuzzlePoint[][] } | null = null;

  for (let tries = 0; tries < 200; tries++) {
    const regions = tryGenerateRegions(rng, d);
    if (!regions) continue;
    const res = buildOptionsFromRegions(regions, d, rng);
    if (res) {
      chosenRegions = regions;
      built = res;
      break;
    }
  }

  if (!chosenRegions || !built) {
    chosenRegions = buildFallbackRegions(d);
    built = buildOptionsFromRegions(chosenRegions, d, rng);
  }

  if (!built) {
    throw new Error(`Yapboz sorusu üretilemedi (d=${d})`);
  }

  const palette = sample(rng, COLORS, 4);
  const correctPiece: PuzzlePiece = { points: built.correct, color: palette[0] };
  const distractorPieces: PuzzlePiece[] = built.distractors.map((points, i) => ({
    points,
    color: palette[i + 1],
  }));

  const hasAngledCut = chosenRegions.some((poly) =>
    poly.some(([x1, y1], i) => {
      const [x2, y2] = poly[(i + 1) % poly.length];
      return Math.abs(x2 - x1) > EPS && Math.abs(y2 - y1) > EPS;
    }),
  );

  return assemble(
    rng,
    'puzzle',
    d,
    PROMPT_PUZZLE,
    { type: 'puzzle', regions: chosenRegions, targetIndex: built.targetIndex },
    correctPiece,
    distractorPieces,
    (piece) => ({ type: 'puzzlePiece', piece }),
    hasAngledCut ? 'angled-cut' : 'rect-cut',
  );
}
