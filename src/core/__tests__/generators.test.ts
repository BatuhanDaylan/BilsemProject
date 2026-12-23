import { generateQuestion, ROTATABLE } from '../generators';
import { mulberry32 } from '../random';
import {
  completeChoiceVisualKey,
  completeFits,
  jigsawSquareFits,
  patternedSquareFits,
  twoPiecesSquareFits,
} from './solvers/complete';
import {
  subgridChoiceVisualKey,
  subgridCountSeqFits,
  subgridFits,
  subgridSameSeqFits,
} from './solvers/subgrid';
import { oddChoiceVisualKey, oddFits } from './solvers/odd';
import { shadowChoiceVisualKey, shadowFits } from './solvers/shadow';
import {
  PROCEDURAL_SKILLS,
  type Choice,
  type CipherEntry,
  type CompoundShape,
  type DotCluster,
  type Figure,
  type Grid,
  type OverlapFigure,
  type PartStrip,
  type Question,
  type ShapeKind,
  type SliceCircle,
} from '../types';
import { assembleChoiceKey, assembleFits } from './solvers/assemble';
import { balanceChoiceVisualKey, balanceEquationFits, balanceFits } from './solvers/balance';
import { drawingKey } from '../gen/cubeSight';
import { cubeKindFits } from './solvers/cubeKinds';
import { cubesFits } from './solvers/cubes';
import { PIECE_VARIANTS, pieceChoiceKey, piecesFits } from './solvers/pieces';
import { boardFits, planKey } from './solvers/board';
import { CUBE3D_VARIANTS, cube3dFits } from './solvers/cube3d';
import { relationChoiceVisualKey, relationFits } from './solvers/relation';
import {
  foldChoiceVisualKey,
  foldCutFits,
  foldFits,
  foldHoleCountFits,
  foldTransparentFits,
} from './solvers/fold';
import { closureChoiceVisualKey, closureFits } from './solvers/closure';
import { puzzleChoiceVisualKey, puzzleFits } from './solvers/puzzle';
import { hiddenFits } from './solvers/hidden';
import { countFits } from './solvers/count';
import {
  constancyEmbeddedFits,
  constancyFits,
  differenceCount,
  negativeCutoutFits,
  negativeFits,
  negativeHalfFits,
  scaledShapeKey,
  spanFits,
  spanMarkedFits,
  spanShapesFits,
  spanSingleFits,
  topsVisible,
  topviewFits,
} from './solvers/newTypes';
import { cubeFaceVisualKey, cubenetFits } from './solvers/cubenet';
import { pathChoiceVisualKey, pathFits, pathRouteFits, pathTurnsFits } from './solvers/path';
import {
  countObjectsFits,
  emojiSequenceVisualKey,
  gridAnalogyFits,
  gridSequenceFits,
  memoryItemsFits,
  memoryPairsFits,
  memorySequenceFits,
  rotatedLetterVisualKey,
  rotationMirrorLetterFits,
  rotationOddMirrorFits,
} from './solvers/group4';
import {
  differenceWhereFits,
  hiddenArrowWalkFits,
  hiddenLetterFilterFits,
  hiddenPaintFits,
  hiddenPictureKeyFits,
  objectTransformFits,
  oddOrnamentFits,
  ornamentIdenticalFits,
  ornamentVisualKey,
  rotationTrayFits,
  rotationWheelFits,
  transformedEmojiVisualKey,
  trayVisualKey,
} from './solvers/group5';
import {
  jigsawPieceVisualKey,
  missingPartFits,
  pictureCropVisualKey,
  pictureJigsawFits,
  pictureShapesFits,
  piecePlaceFits,
  scrambledPictureFits,
  vectorPictureVisualKey,
  vectorShadowFits,
  vectorShadowGroupFits,
  vectorShadowGroupVisualKey,
} from './solvers/group6';
import {
  cipherMultiStepFits,
  cipherSwapFits,
  colorGridVisualKey,
  rotationSlideFits,
} from './solvers/group7';

/*
 * Üreteçlerden BAĞIMSIZ çözücü: her seçeneği boşluğa koyar ve bilinen kural ailelerinden
 * birine uyuyor mu bakar. Doğru soru = tam olarak bir seçenek uyar ve o da answerIndex'tir.
 */

type Attr = keyof Figure;
const ATTRS: Attr[] = ['shape', 'color', 'rotation'];

const figureVisualKey = (f: Figure) =>
  `${f.shape}:${f.color}:${f.strokeColor ?? ''}:${ROTATABLE.includes(f.shape) ? f.rotation : 0}`;

function choiceVisualKey(c: Choice): string {
  if (c.type === 'figure') return `figure:${figureVisualKey(c.figure)}`;
  if (c.type === 'figures') return `figures:${c.figures.map(figureVisualKey).join('|')}`;
  if (c.type === 'number') return `number:${c.value}`;
  if (c.type === 'text') return `text:${c.value}`;
  if (c.type === 'grid') return `grid:${c.grid.size}:${[...c.grid.lit].sort((a, b) => a - b).join(',')}`;
  if (c.type === 'dotCluster') return `dotCluster:${c.cluster.count}:${c.cluster.corner}:${c.cluster.color}`;
  if (c.type === 'partStrip')
    return `partStrip:${c.strip.rows}:${c.strip.colors.join(',')}:${[...c.strip.visible].sort((a, b) => a - b).join(',')}`;
  if (c.type === 'subgridPatch') return subgridChoiceVisualKey(c.cells);
  if (c.type === 'completePiece') return completeChoiceVisualKey(c.piece);
  if (c.type === 'oddItem') return oddChoiceVisualKey(c.item);
  if (c.type === 'shadowFigure') return shadowChoiceVisualKey(c.figure);
  if (c.type === 'assembleGrid') return assembleChoiceKey(c.grid);
  if (c.type === 'overlapFigure') return `overlap:${c.figure.shape}:${c.figure.color}:${c.figure.fill}`;
  if (c.type === 'sliceCircle') return `slice:${c.circle.slices}:${c.circle.mask}:${c.circle.color}`;
  if (c.type === 'emoji') return relationChoiceVisualKey(c.item);
  if (c.type === 'balancePan') return balanceChoiceVisualKey(c.items);
  if (c.type === 'foldPaper') return foldChoiceVisualKey(c.paper);
  if (c.type === 'closureFigure') return closureChoiceVisualKey(c.figure);
  if (c.type === 'puzzlePiece') return puzzleChoiceVisualKey(c.piece);
  if (c.type === 'spanGrid') return `span:${c.size}:${c.order.join(',')}`;
  if (c.type === 'scaledShape') return scaledShapeKey(c);
  if (c.type === 'cubeFace') return cubeFaceVisualKey(c.face);
  if (c.type === 'tiles' || c.type === 'tabPiece' || c.type === 'pieceSet' || c.type === 'silhouette') return pieceChoiceKey(c);
  if (c.type === 'boardPlan') return planKey(c);
  if (c.type === 'colorCube') return JSON.stringify(c.cube);
  if (c.type === 'cubeBlock') return `cubeBlock:${drawingKey(c.cubes)}`;
  if (c.type === 'cubes' || c.type === 'heightPlan') return `${c.type}:${JSON.stringify(c.heights)}`;
  if (c.type === 'pathCell') return pathChoiceVisualKey(c);
  if (c.type === 'emojiSequence') return emojiSequenceVisualKey(c.items);
  if (c.type === 'rotatedLetter') return rotatedLetterVisualKey(c);
  if (c.type === 'ornament') return ornamentVisualKey(c.items);
  if (c.type === 'tray') return trayVisualKey(c.items);
  if (c.type === 'transformedEmoji') return transformedEmojiVisualKey(c);
  if (c.type === 'vectorPicture') return vectorPictureVisualKey(c.picture);
  if (c.type === 'pictureCrop') return pictureCropVisualKey(c.picture, c.crop);
  if (c.type === 'jigsawPiece') return jigsawPieceVisualKey(c.picture, c.cell, c.edges);
  if (c.type === 'vectorShadowGroup') return vectorShadowGroupVisualKey(c.pictures);
  if (c.type === 'colorGrid') return colorGridVisualKey(c.grid, c.color);
  if (c.type === 'image') return `image:${c.image.file}`;
  return `compound:${c.shape.layers.map((l) => `${l.piece}:${l.color}:${l.flipX ? 1 : 0}:${l.flipY ? 1 : 0}`).join('|')}`;
}

const BLOCK_DIMS: readonly [number, number][] = [
  [1, 2],
  [1, 3],
  [2, 2],
  [3, 2],
  [2, 3],
];

// Şekil dizisi: her özellik ya periyodik (periyot 1-3) ya da (dönme) sabit adımlı artar; ayrıca AB/ABC/AABB/AAABBB/AABBCC blok örüntüleri.
function sequenceFits(seq: Figure[]): boolean {
  const attrPeriodicOrRot = ATTRS.every((a) => {
    const v = seq.map((f) => f[a]);
    const periodic = [1, 2, 3].some((p) => v.every((x, i) => i < p || x === v[i - p]));
    if (periodic) return true;
    if (a !== 'rotation') return false;
    const r = v as number[];
    const step = (r[1] - r[0] + 360) % 360;
    return r.every((x, i) => i === 0 || (x - r[i - 1] + 360) % 360 === step);
  });
  if (attrPeriodicOrRot) return true;

  const keys = seq.map(figureVisualKey);
  return BLOCK_DIMS.some(([k, m]) => {
    const period = k * m;
    if (keys.length < period) return false;
    const reps: string[] = [];
    for (let b = 0; b < m; b++) {
      const rep = keys[b * k];
      for (let j = 1; j < k; j++) {
        if (keys[b * k + j] !== rep) return false;
      }
      reps.push(rep);
    }
    if (new Set(reps).size !== m) return false;
    return keys.every((val, i) => val === keys[i % period]);
  });
}

// Sıralı parça eksiltme veya parça artırma: her adımda sabit sayıda parça eksilir (1) veya eklenir (1-2).
function partSequenceFits(items: PartStrip[]): boolean {
  if (items.length < 3) return false;
  const { rows, colors } = items[0];
  if (!items.every((it) => it.rows === rows && it.colors[0] === colors[0] && it.colors[1] === colors[1])) {
    return false;
  }
  const removed: number[] = [];
  let allRemove = true;
  for (let i = 0; i < items.length - 1; i++) {
    const prev = items[i].visible;
    const next = new Set(items[i + 1].visible);
    if (!items[i + 1].visible.every((x) => prev.includes(x))) {
      allRemove = false;
      break;
    }
    const diff = prev.filter((x) => !next.has(x));
    if (diff.length !== 1) {
      allRemove = false;
      break;
    }
    removed.push(diff[0]);
  }
  if (allRemove && removed.length >= 2) {
    const delta = removed[1] - removed[0];
    if (delta !== 0 && removed.every((val, i) => i === 0 || val - removed[i - 1] === delta)) return true;
  }

  // Parça artırma (count-step): her adımda sabit sayıda (step >= 1) parça sırayla eklenir.
  const addedGroups: number[][] = [];
  for (let i = 0; i < items.length - 1; i++) {
    const prev = new Set(items[i].visible);
    const next = items[i + 1].visible;
    if (!items[i].visible.every((x) => next.includes(x))) return false;
    const diff = next.filter((x) => !prev.has(x)).sort((a, b) => a - b);
    if (diff.length < 1) return false;
    addedGroups.push(diff);
  }
  if (addedGroups.length < 2) return false;
  const step = addedGroups[0].length;
  if (!addedGroups.every((g) => g.length === step)) return false;
  const delta = addedGroups[1][0] - addedGroups[0][0];
  return (
    delta !== 0 &&
    addedGroups.every((g, i) => i === 0 || g.every((val, j) => val - addedGroups[i - 1][j] === delta))
  );
}

// 3×3 nokta matrisi: sayı ve köşe satır+sütun boyunca doğrusal/mod 4 ilerler; renk sabit, satır/sütun sabit ya da latin kare.
function dotMatrixFits(cells: DotCluster[]): boolean {
  if (cells.length !== 9) return false;
  const rows = [0, 1, 2].map((r) => cells.slice(r * 3, r * 3 + 3));
  const cols = [0, 1, 2].map((c) => [cells[c], cells[c + 3], cells[c + 6]]);
  const allSameColor = cells.every((c) => c.color === cells[0].color);
  const rowConstColor = rows.every((g) => g.every((x) => x.color === g[0].color));
  const colConstColor = cols.every((g) => g.every((x) => x.color === g[0].color));
  const latinColor =
    rows.every((g) => new Set(g.map((x) => x.color)).size === 3) &&
    cols.every((g) => new Set(g.map((x) => x.color)).size === 3);
  if (!allSameColor && !rowConstColor && !colConstColor && !latinColor) return false;
  const at = (r: number, c: number) => cells[r * 3 + c];
  const drCount = at(1, 0).count - at(0, 0).count;
  const dcCount = at(0, 1).count - at(0, 0).count;
  if (drCount <= 0 && dcCount <= 0) return false;
  const drCorner = (at(1, 0).corner - at(0, 0).corner + 4) % 4;
  const dcCorner = (at(0, 1).corner - at(0, 0).corner + 4) % 4;
  if (drCorner === 0 && dcCorner === 0) return false;

  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3; c++) {
      const cell = at(r, c);
      if (cell.count !== at(0, 0).count + r * drCount + c * dcCount) return false;
      if (cell.corner !== (at(0, 0).corner + r * drCorner + c * dcCorner) % 4) return false;
    }
  }
  return true;
}

// Matris: her özellik tamamen sabit / satırca sabit / sütunca sabit / latin kare (dönme için sabit açı adımı).
function matrixFits(cells: Figure[]): boolean {
  const rows = [0, 1, 2].map((r) => cells.slice(r * 3, r * 3 + 3));
  const cols = [0, 1, 2].map((c) => [cells[c], cells[c + 3], cells[c + 6]]);
  const rotLinear = () => {
    const r00 = cells[0].rotation;
    const dr = (cells[3].rotation - r00 + 360) % 360;
    const dc = (cells[1].rotation - r00 + 360) % 360;
    if (dr === 0 && dc === 0) return false;
    return cells.every((f, i) => {
      const r = Math.floor(i / 3);
      const c = i % 3;
      return f.rotation === (r00 + r * dr + c * dc) % 360;
    });
  };
  return ATTRS.every((a) => {
    const constant = (g: Figure[]) => g.every((f) => f[a] === g[0][a]);
    if (rows.every(constant) || cols.every(constant)) return true;
    if (a === 'rotation') return rotLinear();
    const distinct = (g: Figure[]) => new Set(g.map((f) => f[a])).size === 3;
    return rows.every(distinct) && cols.every(distinct);
  });
}

// Izgara birleşim matrisi: her satırda 1. ⊕ 2. = 3. (OR / XOR / AND).
type GridOp = 'or' | 'xor' | 'and';

function gridEq(a: Grid, b: Grid): boolean {
  if (a.size !== b.size || a.lit.length !== b.lit.length) return false;
  const setB = new Set(b.lit);
  return a.lit.every((i) => setB.has(i));
}

function combineGrid(a: Grid, b: Grid, op: GridOp): Grid {
  const setA = new Set(a.lit);
  const setB = new Set(b.lit);
  const lit: number[] = [];
  for (let i = 0; i < a.size * a.size; i++) {
    const inA = setA.has(i);
    const inB = setB.has(i);
    if (op === 'or' ? inA || inB : op === 'xor' ? inA !== inB : inA && inB) lit.push(i);
  }
  return { size: a.size, lit };
}

function deduceGridMatrixOps(cells: (Grid | null)[]): GridOp[] {
  const completeRows: [Grid, Grid, Grid][] = [];
  for (let r = 0; r < 3; r++) {
    const a = cells[r * 3];
    const b = cells[r * 3 + 1];
    const c = cells[r * 3 + 2];
    if (a && b && c) completeRows.push([a, b, c]);
  }
  return (['or', 'xor', 'and'] as const).filter((op) =>
    completeRows.every(([a, b, c]) => gridEq(combineGrid(a, b, op), c)),
  );
}

function gridMatrixFits(cells: Grid[]): boolean {
  const rows = [0, 1, 2].map((r) => cells.slice(r * 3, r * 3 + 3));
  return (['or', 'xor', 'and'] as const).some((op) =>
    rows.every(([a, b, c]) => gridEq(combineGrid(a, b, op), c)),
  );
}

function combineSliceMask(a: number, b: number, op: GridOp): number {
  return op === 'or' ? a | b : op === 'xor' ? a ^ b : a & b;
}

function deduceSliceMatrixOps(cells: (SliceCircle | null)[]): GridOp[] {
  const completeRows: [SliceCircle, SliceCircle, SliceCircle][] = [];
  for (let r = 0; r < 3; r++) {
    const a = cells[r * 3];
    const b = cells[r * 3 + 1];
    const c = cells[r * 3 + 2];
    if (a && b && c) completeRows.push([a, b, c]);
  }
  return (['or', 'xor', 'and'] as const).filter((op) =>
    completeRows.every(
      ([a, b, c]) =>
        a.slices === b.slices &&
        a.slices === c.slices &&
        a.color === b.color &&
        a.color === c.color &&
        combineSliceMask(a.mask, b.mask, op) === c.mask,
    ),
  );
}

function arcMask(slices: number, start: number, count: number): number {
  let mask = 0;
  for (let i = 0; i < count; i++) mask |= 1 << ((start + i) % slices);
  return mask;
}

function sliceCountStepFits(cells: SliceCircle[]): boolean {
  const slices = cells[0].slices;
  const rows = [0, 1, 2].map((r) => cells.slice(r * 3, r * 3 + 3));
  const cols = [0, 1, 2].map((c) => [cells[c], cells[c + 3], cells[c + 6]]);
  const allSameColor = cells.every((c) => c.color === cells[0].color);
  const rowConstColor = rows.every((g) => g.every((x) => x.color === g[0].color));
  const colConstColor = cols.every((g) => g.every((x) => x.color === g[0].color));
  const latinColor =
    rows.every((g) => new Set(g.map((x) => x.color)).size === 3) &&
    cols.every((g) => new Set(g.map((x) => x.color)).size === 3);
  if (!allSameColor && !rowConstColor && !colConstColor && !latinColor) return false;

  for (let start = 0; start < slices; start++) {
    const counts: number[] = [];
    let validArcs = true;
    for (const cell of cells) {
      let found = -1;
      for (let cnt = 1; cnt <= slices; cnt++) {
        if (arcMask(slices, start, cnt) === cell.mask) {
          found = cnt;
          break;
        }
      }
      if (found < 0) {
        validArcs = false;
        break;
      }
      counts.push(found);
    }
    if (!validArcs) continue;
    const dr = counts[3] - counts[0];
    const dc = counts[1] - counts[0];
    if (dr < 0 || dc < 0 || dr + dc <= 0) continue;
    let linear = true;
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 3; c++) {
        if (counts[r * 3 + c] !== counts[0] + r * dr + c * dc) linear = false;
      }
    }
    if (linear) return true;
  }
  return false;
}

function sliceMatrixFits(cells: SliceCircle[]): boolean {
  if (cells.length !== 9) return false;
  const slices = cells[0].slices;
  if (!cells.every((c) => c.slices === slices)) return false;
  const rows = [0, 1, 2].map((r) => cells.slice(r * 3, r * 3 + 3));
  if (
    rows.every(([a, b, c]) => a.color === b.color && a.color === c.color) &&
    (['or', 'xor', 'and'] as const).some((op) =>
      rows.every(([a, b, c]) => combineSliceMask(a.mask, b.mask, op) === c.mask),
    )
  ) {
    return true;
  }
  return sliceCountStepFits(cells);
}

// Sayı: aritmetik / periyot-2 farklar / sabit ikinci fark / tam sayı oranlı / Fibonacci / iki işlemli (×m+c) / iç içe iki dizi.
function numbersFit(n: number[]): boolean {
  const diffs = n.slice(1).map((x, i) => x - n[i]);
  const second = diffs.slice(1).map((x, i) => x - diffs[i]);
  const allEq = (v: number[]) => v.every((x) => x === v[0]);
  const alt = diffs.every((x, i) => i < 2 || x === diffs[i - 2]);
  const ratio = n[1] / n[0];
  const geo = Number.isInteger(ratio) && ratio > 1 && n.every((x, i) => i === 0 || x === n[i - 1] * ratio);
  const fib = n.every((x, i) => i < 2 || x === n[i - 1] + n[i - 2]);
  const d0 = n[1] - n[0];
  const m = d0 !== 0 ? (n[2] - n[1]) / d0 : NaN;
  const c = n[1] - m * n[0];
  const twoOp =
    Number.isInteger(m) &&
    m >= 2 &&
    Number.isInteger(c) &&
    c !== 0 &&
    n.every((x, i) => i === 0 || x === n[i - 1] * m + c);
  const isArith = (arr: number[]) =>
    arr.length >= 3 && arr.every((x, i) => i < 2 || x - arr[i - 1] === arr[1] - arr[0]);
  const interleaved =
    n.length >= 6 &&
    isArith(n.filter((_, i) => i % 2 === 0)) &&
    isArith(n.filter((_, i) => i % 2 === 1));
  return allEq(diffs) || alt || allEq(second) || geo || fib || twoOp || interleaved;
}

// Şekil ızgarası: kaydırmadan bağımsız karşılaştır (çocuğun gözünde kaydırılmış şekil aynıdır).
const cellsOf = (g: Grid) => g.lit.map((i) => [Math.floor(i / g.size), i % g.size]);
const normalize = (cells: number[][]) => {
  const r0 = Math.min(...cells.map((x) => x[0]));
  const c0 = Math.min(...cells.map((x) => x[1]));
  return cells.map(([r, c]) => `${r - r0},${c - c0}`).sort().join(' ');
};
const turn = (cells: number[][], n: number) => cells.map(([r, c]) => [c, n - 1 - r]);
const flip = (cells: number[][], n: number) => cells.map(([r, c]) => [r, n - 1 - c]);
function rotationsOf(g: Grid): string[] {
  const out: string[] = [];
  let cur = cellsOf(g);
  for (let k = 0; k < 4; k++, cur = turn(cur, g.size)) out.push(normalize(cur));
  return out;
}

const POLYGON_SIDES: Partial<Record<ShapeKind, number>> = {
  triangle: 3,
  square: 4,
  pentagon: 5,
  hexagon: 6,
};

// Görsel benzeşim: şekil/kenar sayısı, dolgu/kenar rengi (veya takası) ve açı farkı korunur.
function analogyStepFits(a: Figure, b: Figure, c: Figure, d: Figure): boolean {
  const sA = POLYGON_SIDES[a.shape];
  const sB = POLYGON_SIDES[b.shape];
  const sC = POLYGON_SIDES[c.shape];
  const sD = POLYGON_SIDES[d.shape];
  const sameSideDelta =
    sA !== undefined && sB !== undefined && sC !== undefined && sD !== undefined && sB - sA === sD - sC;
  const shapeOk =
    a.shape === b.shape ? d.shape === c.shape : (c.shape === a.shape && d.shape === b.shape) || sameSideDelta;

  let colorOk: boolean;
  if (a.strokeColor || b.strokeColor || c.strokeColor || d.strokeColor) {
    if (!a.strokeColor || !b.strokeColor || !c.strokeColor || !d.strokeColor) {
      colorOk = false;
    } else if (a.color !== a.strokeColor && b.color === a.strokeColor && b.strokeColor === a.color) {
      colorOk = c.color !== c.strokeColor && d.color === c.strokeColor && d.strokeColor === c.color;
    } else {
      const fillOk = a.color === b.color ? d.color === c.color : c.color === a.color && d.color === b.color;
      const strokeOk =
        a.strokeColor === b.strokeColor
          ? d.strokeColor === c.strokeColor
          : c.strokeColor === a.strokeColor && d.strokeColor === b.strokeColor;
      colorOk = fillOk && strokeOk;
    }
  } else {
    colorOk = a.color === b.color ? d.color === c.color : c.color === a.color && d.color === b.color;
  }

  const rot = (f: Figure) => (ROTATABLE.includes(f.shape) ? f.rotation : 0);
  const delta = (rot(b) - rot(a) + 360) % 360;
  const rotOk = (rot(d) - rot(c) + 360) % 360 === delta;
  return shapeOk && colorOk && rotOk;
}

function compoundMirrorFits(stim: CompoundShape, opt: CompoundShape): boolean {
  if (stim.layers.length !== opt.layers.length) return false;
  return stim.layers.every((l, i) => {
    const o = opt.layers[i];
    return o.piece === l.piece && o.color === l.color && o.flipX === !l.flipX && o.flipY === l.flipY;
  });
}

// Hem yatay (A→B :: C→D) hem dikey (A→C :: B→D) okumada kural tutarlılığı aranır.
const analogyFits = (a: Figure, b: Figure, c: Figure, d: Figure) =>
  analogyStepFits(a, b, c, d) || analogyStepFits(a, c, b, d);

function overlapAnalogyStepFits(a: OverlapFigure, b: OverlapFigure, c: OverlapFigure, d: OverlapFigure): boolean {
  const shapeOk = a.shape === b.shape ? d.shape === c.shape : c.shape === a.shape && d.shape === b.shape;
  const colorOk = a.color === b.color ? d.color === c.color : c.color === a.color && d.color === b.color;
  const fillOk = a.fill === b.fill ? d.fill === c.fill : c.fill === a.fill && d.fill === b.fill;
  return shapeOk && colorOk && fillOk;
}

const overlapAnalogyFits = (a: OverlapFigure, b: OverlapFigure, c: OverlapFigure, d: OverlapFigure) =>
  overlapAnalogyStepFits(a, b, c, d) || overlapAnalogyStepFits(a, c, b, d);

// Şifreleme: her şekil anahtarda tek eşleşme vermeli; eşleşen rakamlar birleştirildiğinde hedef sayı oluşmalı.
function cipherDecode(key: CipherEntry[], matchColor: boolean, figures: Figure[]): number | null {
  const digits: number[] = [];
  for (const f of figures) {
    const matches = key.filter((e) =>
      matchColor
        ? e.figure.shape === f.shape && e.figure.color === f.color && e.figure.rotation === f.rotation
        : e.figure.shape === f.shape,
    );
    if (matches.length !== 1) return null;
    digits.push(matches[0].digit);
  }
  return Number(digits.join(''));
}

function cipherFits(
  key: CipherEntry[],
  matchColor: boolean,
  query: { kind: 'figures'; figures: Figure[] } | { kind: 'number'; value: number },
  choice: Choice,
): boolean {
  if (query.kind === 'figures' && choice.type === 'number') {
    return cipherDecode(key, matchColor, query.figures) === choice.value;
  }
  if (query.kind === 'number' && choice.type === 'figures') {
    return (
      choice.figures.length === String(query.value).length &&
      cipherDecode(key, matchColor, choice.figures) === query.value
    );
  }
  return false;
}

function countAnalogyFits(a: Figure[], b: Figure[], c: Figure[], d: Figure[]): boolean {
  const uniform = (arr: Figure[]) =>
    arr.length > 0 && arr.every((f) => f.shape === arr[0].shape && f.color === arr[0].color);
  if (!uniform(a) || !uniform(b) || !uniform(c) || !uniform(d)) return false;
  const shapeOk = a[0].shape === b[0].shape ? d[0].shape === c[0].shape : c[0].shape === a[0].shape && d[0].shape === b[0].shape;
  const colorOk = a[0].color === b[0].color ? d[0].color === c[0].color : c[0].color === a[0].color && d[0].color === b[0].color;
  const countOk = a.length === c.length ? d.length === b.length : b.length - a.length === d.length - c.length;
  return shapeOk && colorOk && countOk;
}

function fillAnalogyFits(
  a: { shape: string; color: string; hollow?: boolean },
  b: { shape: string; color: string; hollow?: boolean },
  c: { shape: string; color: string; hollow?: boolean },
  d: { shape: string; color: string; hollow?: boolean },
): boolean {
  const shapeOk = a.shape === b.shape ? d.shape === c.shape : c.shape === a.shape && d.shape === b.shape;
  const colorOk = a.color === b.color ? d.color === c.color : c.color === a.color && d.color === b.color;
  const fillOk = !!a.hollow === !!b.hollow ? !!d.hollow === !!c.hollow : !!c.hollow === !!a.hollow && !!d.hollow === !!b.hollow;
  return shapeOk && colorOk && fillOk;
}

function numberTableFits(cells: number[]): boolean {
  if (cells.length !== 9) return false;
  const rows = [0, 1, 2].map((r) => cells.slice(r * 3, r * 3 + 3));
  const rowSum = rows.every(([a, b, c]) => a + b === c);
  const rowDiff = rows.every(([a, b, c]) => a - b === c);
  const rowProd = rows.every(([a, b, c]) => a * b === c);
  const dr = cells[3] - cells[0];
  const dc = cells[1] - cells[0];
  const linear =
    (dr !== 0 || dc !== 0) &&
    cells.every((v, i) => v === cells[0] + Math.floor(i / 3) * dr + (i % 3) * dc);
  return rowSum || rowDiff || rowProd || linear;
}

function numberMachineFits(
  examples: { input: number; output: number }[],
  queryInput: number,
  value: number,
): boolean {
  if (examples.length < 2) return false;
  const [e0, e1] = examples;
  const dx = e1.input - e0.input;
  if (dx === 0) return false;
  const m = (e1.output - e0.output) / dx;
  if (!Number.isInteger(m) || m < 1) return false;
  const c = e0.output - m * e0.input;
  if (!examples.every((e) => e.input * m + c === e.output)) return false;
  return queryInput * m + c === value;
}

const SN_SIDES: Record<string, number> = { triangle: 3, square: 4, pentagon: 5, hexagon: 6 };

function shapeNumberFits(
  examples: { shape: string; inside: number; result: number }[],
  query: { shape: string; inside: number },
  value: number,
): boolean {
  const all = [...examples, { ...query, result: value }];
  const rules: ((s: number, n: number) => number)[] = [
    (s, n) => s + n,
    (s, n) => s * n,
    (s, n) => n - s,
    (s, n) => 2 * s + n,
    (s, n) => s * n + 1,
  ];
  return rules.some((fn) => all.every((it) => fn(SN_SIDES[it.shape], it.inside) === it.result));
}

function cipherTableFits(
  size: 3 | 4,
  cells: Figure[],
  example: { figure: Figure; code: number },
  query: Figure[],
  value: number,
): boolean {
  const findIdx = (f: Figure) => cells.findIndex((c) => c.shape === f.shape && c.color === f.color);
  const exIdx = findIdx(example.figure);
  if (exIdx < 0) return false;
  const exR = Math.floor(exIdx / size) + 1;
  const exC = (exIdx % size) + 1;
  const rowFirst = exR * 10 + exC === example.code;
  const colFirst = exC * 10 + exR === example.code;
  if (rowFirst === colFirst) return false;
  const codes = query.map((f) => {
    const idx = findIdx(f);
    if (idx < 0) return null;
    const r = Math.floor(idx / size) + 1;
    const c = (idx % size) + 1;
    return rowFirst ? r * 10 + c : c * 10 + r;
  });
  if (codes.some((x) => x === null)) return false;
  return Number(codes.join('')) === value;
}

function fits(q: Question, choice: Choice): boolean {
  if (PIECE_VARIANTS.includes(q.variant)) return piecesFits(q, choice);
  if (q.stimulus.type === 'board') return boardFits(q, choice);
  if (CUBE3D_VARIANTS.includes(q.variant)) return cube3dFits(q, choice);
  if (['hidden-cubes', 'fill-box', 'color-count', 'neighbors', 'compare', 'plan-to-model', 'height-map'].includes(q.variant ?? '') && ['cubes', 'topview'].includes(q.skill))
    return cubeKindFits(q, choice);
  const s = q.stimulus;
  if (s.type === 'sequence' && choice.type === 'figure')
    return sequenceFits(s.items.map((f) => f ?? choice.figure));
  if (s.type === 'partSequence' && choice.type === 'partStrip')
    return partSequenceFits(s.items.map((p) => p ?? choice.strip));
  if (s.type === 'matrix' && choice.type === 'figure') return matrixFits(s.cells.map((f) => f ?? choice.figure));
  if (s.type === 'gridMatrix' && choice.type === 'grid')
    return gridMatrixFits(s.cells.map((g) => g ?? choice.grid));
  if (s.type === 'dotMatrix' && choice.type === 'dotCluster')
    return dotMatrixFits(s.cells.map((c) => c ?? choice.cluster));
  if (s.type === 'numbers' && choice.type === 'number') return numbersFit(s.items.map((x) => x ?? choice.value));
  if (s.type === 'numberTable' && choice.type === 'number')
    return numberTableFits(s.cells.map((x) => x ?? choice.value));
  if (s.type === 'numberMachine' && choice.type === 'number')
    return numberMachineFits(s.examples, s.queryInput, choice.value);
  if (s.type === 'shapeNumber' && choice.type === 'number')
    return shapeNumberFits(s.examples, s.query, choice.value);
  if (s.type === 'memory' && choice.type === 'grid')
    return choice.grid.size === s.grid.size && choice.grid.lit.join() === s.grid.lit.join();
  if (s.type === 'memoryItems' && choice.type === 'emoji') return memoryItemsFits(s, choice);
  if (s.type === 'memorySequence' && choice.type === 'emojiSequence') return memorySequenceFits(s, choice);
  if (s.type === 'memoryPairs' && choice.type === 'emoji') return memoryPairsFits(s, choice);
  if (s.type === 'gridSequence' && choice.type === 'grid') return gridSequenceFits(s, choice);
  if (s.type === 'gridAnalogy' && choice.type === 'grid') return gridAnalogyFits(s, choice);
  if (s.type === 'countObjects' && choice.type === 'number') return countObjectsFits(s, choice.value);
  if (s.type === 'shape' && choice.type === 'grid') {
    const option = normalize(cellsOf(choice.grid));
    if (q.skill === 'mirror') return option === normalize(flip(cellsOf(s.grid), s.grid.size));
    return rotationsOf(s.grid).includes(option); // döndürme: herhangi bir açı doğru sayılır
  }
  if (s.type === 'mirrorGrid' && choice.type === 'grid') {
    const n = s.grid.size;
    const base = cellsOf(s.grid);
    const expected =
      s.axis === 'water'
        ? base.map(([r, c]) => [n - 1 - r, c])
        : s.axis === 'double'
          ? base.map(([r, c]) => [n - 1 - r, n - 1 - c])
          : s.axis === 'diagMain'
            ? base.map(([r, c]) => [c, r])
            : base.map(([r, c]) => [n - 1 - c, n - 1 - r]);
    return normalize(cellsOf(choice.grid)) === normalize(expected);
  }
  if (s.type === 'mirrorClock' && choice.type === 'text') {
    const total = (s.hour % 12) * 60 + s.minute;
    const m = (720 - total) % 720;
    const mh = Math.floor(m / 60) || 12;
    const mm = m % 60;
    return choice.value === `${String(mh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
  }
  if (s.type === 'mirrorText' && choice.type === 'text') return choice.value === s.text;
  if (s.type === 'mirrorSymmetric' && choice.type === 'grid') {
    const n = choice.grid.size;
    const cells = cellsOf(choice.grid);
    const ref =
      s.axis === 'vertical' ? cells.map(([r, c]) => [r, n - 1 - c]) : cells.map(([r, c]) => [n - 1 - r, c]);
    return normalize(cells) === normalize(ref);
  }
  if (s.type === 'compoundShape' && choice.type === 'compoundShape')
    return compoundMirrorFits(s.shape, choice.shape);
  if (s.type === 'analogy' && choice.type === 'figure') return analogyFits(s.a, s.b, s.c, choice.figure);
  if (s.type === 'overlapAnalogy' && choice.type === 'overlapFigure')
    return overlapAnalogyFits(s.a, s.b, s.c, choice.figure);
  if (s.type === 'countAnalogy' && choice.type === 'figures')
    return countAnalogyFits(s.a, s.b, s.c, choice.figures);
  if (s.type === 'fillAnalogy' && choice.type === 'oddItem')
    return fillAnalogyFits(s.a, s.b, s.c, choice.item);
  if (s.type === 'sliceMatrix' && choice.type === 'sliceCircle')
    return sliceMatrixFits(s.cells.map((c) => c ?? choice.circle));
  if (s.type === 'cipher') return cipherFits(s.key, s.matchColor, s.query, choice);
  if (s.type === 'cipherTable' && choice.type === 'number')
    return cipherTableFits(s.size, s.cells, s.example, s.query, choice.value);
  if (s.type === 'subgrid' && choice.type === 'subgridPatch') return subgridFits(s, choice.cells);
  if (s.type === 'subgridCountSeq' && choice.type === 'number') return subgridCountSeqFits(s, choice.value);
  if (s.type === 'subgridSameSeq' && choice.type === 'figures') return subgridSameSeqFits(s, choice.figures);
  if (s.type === 'complete' && choice.type === 'completePiece') return completeFits(s, choice.piece);
  if (s.type === 'jigsawSquare' && choice.type === 'puzzlePiece') return jigsawSquareFits(s, choice.piece);
  if (s.type === 'patternedSquare' && choice.type === 'subgridPatch') return patternedSquareFits(s, choice.cells);
  if (s.type === 'twoPiecesSquare' && choice.type === 'completePiece') return twoPiecesSquareFits(s, choice.piece);
  if (s.type === 'odd') {
    if (choice.type === 'grid') return rotationOddMirrorFits(q, choice);
    if (choice.type === 'rotatedLetter') return rotationMirrorLetterFits(q, choice);
    if (choice.type === 'ornament') return oddOrnamentFits(q, choice);
    return oddFits(q, choice);
  }
  if (s.type === 'shadow' && choice.type === 'shadowFigure') return shadowFits(s, choice);
  if (s.type === 'assemble' && choice.type === 'assembleGrid')
    return assembleFits(s.pieces, s.allowRotation, choice.grid);
  if (s.type === 'cubes' && choice.type === 'number') return cubesFits(s.heights, choice.value);
  if (s.type === 'cubes' && choice.type === 'grid') return topsVisible(s.heights) && topviewFits(s, choice.grid);
  if (s.type === 'span' && choice.type === 'spanGrid') return spanFits(s, choice);
  if (s.type === 'spanMarked' && choice.type === 'grid') return spanMarkedFits(s, choice);
  if (s.type === 'spanShapes' && choice.type === 'grid') return spanShapesFits(s, choice);
  if (s.type === 'spanSingle' && choice.type === 'pathCell') return spanSingleFits(s, choice);
  if (s.type === 'difference' && choice.type === 'number') return differenceCount(s) === choice.value;
  if (s.type === 'constancy' && choice.type === 'scaledShape') return constancyFits(s.cells, choice.cells);
  if (s.type === 'constancyEmbedded' && choice.type === 'grid') return constancyEmbeddedFits(s.cells, choice.grid);
  if (s.type === 'negative' && choice.type === 'grid') return negativeFits(s.grid, choice.grid);
  if (s.type === 'negativeCutout' && choice.type === 'completePiece') return negativeCutoutFits(s, choice.piece);
  if (s.type === 'negativeHalf' && choice.type === 'grid') return negativeHalfFits(s, choice.grid);
  if (s.type === 'emojiAnalogy' || s.type === 'emojiSequence' || s.type === 'figurePairs')
    return relationFits(q, choice);
  if (s.type === 'balance' && choice.type === 'balancePan') return balanceFits(s, choice.items);
  if (s.type === 'balanceEquation' && choice.type === 'number') return balanceEquationFits(s, choice.value);
  if (s.type === 'fold' && choice.type === 'foldPaper') return foldFits(s, choice.paper);
  if (s.type === 'fold' && choice.type === 'number') return foldHoleCountFits(s, choice.value);
  if (s.type === 'foldCut' && choice.type === 'foldPaper') return foldCutFits(s, choice.paper);
  if (s.type === 'foldTransparent' && choice.type === 'foldPaper') return foldTransparentFits(s, choice.paper);
  if (s.type === 'closure' && choice.type === 'closureFigure') return closureFits(s, choice.figure);
  if (s.type === 'puzzle' && choice.type === 'puzzlePiece') return puzzleFits(s, choice.piece);
  if (s.type === 'hidden' && choice.type === 'text') return hiddenFits(s, choice.value);
  if (s.type === 'hiddenPaint' && choice.type === 'text') return hiddenPaintFits(s, choice.value);
  if (s.type === 'hiddenLetterFilter' && choice.type === 'text') return hiddenLetterFilterFits(s, choice.value);
  if (s.type === 'hiddenPictureKey' && choice.type === 'text') return hiddenPictureKeyFits(s, choice.value);
  if (s.type === 'hiddenArrowWalk' && choice.type === 'text') return hiddenArrowWalkFits(s, choice.value);
  if (s.type === 'differenceWhere' && choice.type === 'number') return differenceWhereFits(s, choice.value);
  if (s.type === 'ornament' && choice.type === 'ornament') return ornamentIdenticalFits(s, choice);
  if (s.type === 'rotationWheel' && choice.type === 'emoji') return rotationWheelFits(s, choice);
  if (s.type === 'rotationTray' && choice.type === 'tray') return rotationTrayFits(s, choice);
  if (s.type === 'objectTransform' && choice.type === 'transformedEmoji') return objectTransformFits(s, choice);
  if (s.type === 'scrambledPicture' && choice.type === 'vectorPicture') return scrambledPictureFits(q, choice);
  if (s.type === 'missingPart' && choice.type === 'pictureCrop') return missingPartFits(q, choice);
  if (s.type === 'pictureJigsaw' && choice.type === 'jigsawPiece') return pictureJigsawFits(q, choice);
  if (s.type === 'piecePlace' && choice.type === 'number') return piecePlaceFits(s, choice.value);
  if (s.type === 'vectorShadow' && choice.type === 'vectorPicture') return vectorShadowFits(q, choice);
  if (s.type === 'vectorShadowGroup' && choice.type === 'vectorShadowGroup')
    return vectorShadowGroupFits(q, choice);
  if (s.type === 'pictureShapes' && choice.type === 'number') return pictureShapesFits(s, choice.value);
  if (s.type === 'count' && choice.type === 'number') return countFits(s, choice.value);
  if (s.type === 'cubeNet') return cubenetFits(s, choice);
  if (s.type === 'path' && choice.type === 'pathCell') return pathFits(s, choice);
  if (s.type === 'pathRoute' && choice.type === 'figures') return pathRouteFits(s, choice.figures);
  if (s.type === 'pathTurns' && choice.type === 'pathCell') return pathTurnsFits(s, choice);
  if (s.type === 'rotationSlide' && choice.type === 'colorGrid') return rotationSlideFits(s, choice);
  if (s.type === 'cipherSwap' && choice.type === 'figures') return cipherSwapFits(s, choice);
  if (s.type === 'cipherMultiStep') return cipherMultiStepFits(s, choice);
  throw new Error(`Uyumsuz seçenek: ${s.type}/${choice.type}`);
}

describe.each(PROCEDURAL_SKILLS)('%s üreteci', (skill) => {
  test.each([1, 2, 3, 4, 5])('zorluk %i: 200 tohumda tek doğru cevap', (d) => {
    for (let seed = 1; seed <= 200; seed++) {
      const q = generateQuestion(mulberry32(seed), skill, d);
      const expectedCount =
        q.stimulus.type === 'dotMatrix' || q.stimulus.type === 'sliceMatrix'
          ? 6
          : q.skill === 'odd' && q.stimulus.type === 'odd' && d >= 5
            ? 5
            : 4;
      expect(q.options).toHaveLength(expectedCount);
      const expectedUnique = q.variant === 'odd-ornament' ? 2 : expectedCount;
      expect(new Set(q.options.map((o) => JSON.stringify(o))).size).toBe(expectedUnique);
      expect(new Set(q.options.map(choiceVisualKey)).size).toBe(expectedUnique);
      const fitting = q.options.map((o, i) => (fits(q, o) ? i : -1)).filter((i) => i >= 0);
      if (fitting.length !== 1 || fitting[0] !== q.answerIndex) {
        throw new Error(`tohum ${seed}: uyan seçenekler ${fitting}, cevap ${q.answerIndex}\n${JSON.stringify(q)}`);
      }
    }
  });
});

test('aynı tohum aynı soruyu üretir', () => {
  expect(generateQuestion(mulberry32(7), 'matrix', 3)).toEqual(generateQuestion(mulberry32(7), 'matrix', 3));
});

test('sayı sorularında seçenekler pozitif', () => {
  for (let seed = 1; seed <= 200; seed++)
    for (const d of [1, 2, 3, 4, 5]) {
      const q = generateQuestion(mulberry32(seed), 'number', d);
      q.options.forEach((o) => o.type === 'number' && expect(o.value).toBeGreaterThan(0));
    }
});

test('görsel bellek: ezber süresi tam saniye (geri sayım yanıltmasın)', () => {
  for (let seed = 1; seed <= 50; seed++) {
    for (const d of [1, 2, 3, 4, 5]) {
      const q = generateQuestion(mulberry32(seed), 'memory', d);
      expect(['memory', 'memoryItems', 'memorySequence', 'memoryPairs']).toContain(q.stimulus.type);
      if ('memorizeMs' in q.stimulus && q.stimulus.memorizeMs !== undefined) {
        expect(q.stimulus.memorizeMs).toBeGreaterThan(0);
        expect(q.stimulus.memorizeMs % 1000).toBe(0);
      } else {
        throw new Error(`memory sorusunda memorizeMs eksik: ${q.variant}`);
      }
    }
  }
});

test('görsel benzeşim: görsel ayrım, dönmeyen şekil koruması ve yatay/dikey tutarlılık', () => {
  for (let seed = 1; seed <= 200; seed++) {
    for (const d of [1, 2, 3, 4, 5]) {
      const q = generateQuestion(mulberry32(seed), 'analogy', d);
      expect(['analogy', 'overlapAnalogy', 'countAnalogy', 'fillAnalogy']).toContain(q.stimulus.type);
      if (q.stimulus.type !== 'analogy') continue;

      const { a, b, c } = q.stimulus;
      const optionFigures = q.options.map((o) => {
        if (o.type !== 'figure') throw new Error('Analogy seçeneği figure olmalı');
        return o.figure;
      });
      const correct = optionFigures[q.answerIndex];

      for (const f of [a, b, c, ...optionFigures]) {
        if (!ROTATABLE.includes(f.shape)) expect(f.rotation).toBe(0);
      }
      expect(new Set(optionFigures.map(figureVisualKey)).size).toBe(4);
      expect(new Set([a, b, c, correct].map(figureVisualKey)).size).toBe(4);
      expect(analogyStepFits(a, b, c, correct)).toBe(true);
      if (a.strokeColor === undefined) {
        expect(analogyStepFits(a, c, b, correct)).toBe(true);
      }
    }
  }
});

test('şifreleme: anahtar 1-9 tekrarsız, zorluk kuralları ve görsel ayrım', () => {
  let sawMatchColorTrue = false;
  let sawMatchColorFalse = false;

  for (let seed = 1; seed <= 200; seed++) {
    for (const d of [1, 2, 3, 4, 5]) {
      const q = generateQuestion(mulberry32(seed), 'cipher', d);
      expect(['cipher', 'cipherTable', 'cipherSwap', 'cipherMultiStep']).toContain(q.stimulus.type);
      if (q.stimulus.type !== 'cipher') continue;

      const { key, matchColor, query } = q.stimulus;
      const digits = key.map((e) => e.digit);
      expect(new Set(digits).size).toBe(key.length);
      digits.forEach((digit) => {
        expect(Number.isInteger(digit)).toBe(true);
        expect(digit).toBeGreaterThanOrEqual(1);
        expect(digit).toBeLessThanOrEqual(9);
      });

      const keyIds = key.map((e) => (matchColor ? `${e.figure.shape}:${e.figure.color}` : e.figure.shape));
      expect(new Set(keyIds).size).toBe(key.length);

      if (d === 1) {
        expect(key).toHaveLength(3);
        expect(matchColor).toBe(false);
        expect(query.kind).toBe('figures');
        if (query.kind === 'figures') expect(query.figures).toHaveLength(2);
      } else if (d === 2) {
        expect([3, 4]).toContain(key.length);
        expect(matchColor).toBe(false);
        expect(query.kind).toBe('figures');
        if (query.kind === 'figures') expect(query.figures).toHaveLength(3);
      } else if (d === 3) {
        expect(key).toHaveLength(4);
        expect(matchColor).toBe(false);
        expect(query.kind).toBe('figures');
        if (query.kind === 'figures') {
          expect([3, 4]).toContain(query.figures.length);
          for (const f of query.figures) {
            const match = key.find((e) => e.figure.shape === f.shape)!;
            expect(f.color).not.toBe(match.figure.color);
          }
        }
      } else if (d === 4) {
        expect(key).toHaveLength(4);
        expect(matchColor).toBe(false);
        expect(query.kind).toBe('number');
        const decoded = q.options.map((o) => {
          if (o.type !== 'figures') throw new Error('Zorluk 4 seçeneği figures olmalı');
          expect(o.figures).toHaveLength(3);
          return cipherDecode(key, false, o.figures);
        });
        expect(new Set(decoded).size).toBe(4);
      } else {
        expect(key).toHaveLength(5);
        expect(query.kind).toBe('figures');
        if (query.kind === 'figures') expect(query.figures).toHaveLength(4);
        if (matchColor) {
          sawMatchColorTrue = true;
          const shapeCounts = new Map<string, number>();
          key.forEach((e) => shapeCounts.set(e.figure.shape, (shapeCounts.get(e.figure.shape) ?? 0) + 1));
          expect([...shapeCounts.values()].some((count) => count >= 2)).toBe(true);
          if (query.kind === 'figures') {
            expect(query.figures.some((f) => (shapeCounts.get(f.shape) ?? 0) >= 2)).toBe(true);
          }
        } else {
          sawMatchColorFalse = true;
        }
      }
    }
  }

  expect(sawMatchColorTrue).toBe(true);
  expect(sawMatchColorFalse).toBe(true);
});

test('matris ızgara birleşim (OR/XOR): kural çıkarımı, zorluk dağılımı ve belirsizlik koruması', () => {
  const counts: Record<number, { matrix: number; gridMatrix: number; dotMatrix: number; sliceMatrix: number }> = {
    3: { matrix: 0, gridMatrix: 0, dotMatrix: 0, sliceMatrix: 0 },
    4: { matrix: 0, gridMatrix: 0, dotMatrix: 0, sliceMatrix: 0 },
    5: { matrix: 0, gridMatrix: 0, dotMatrix: 0, sliceMatrix: 0 },
  };

  for (let seed = 1; seed <= 200; seed++) {
    for (const d of [1, 2, 3, 4, 5]) {
      const q = generateQuestion(mulberry32(seed), 'matrix', d);
      if (d <= 2) {
        expect(q.stimulus.type).toBe('matrix');
        continue;
      }

      if (q.stimulus.type === 'matrix') {
        counts[d].matrix++;
        continue;
      }
      if (q.stimulus.type === 'dotMatrix') {
        counts[d].dotMatrix++;
        continue;
      }
      if (q.stimulus.type === 'sliceMatrix') {
        counts[d].sliceMatrix++;
        continue;
      }

      expect(q.stimulus.type).toBe('gridMatrix');
      if (q.stimulus.type !== 'gridMatrix') continue;
      counts[d].gridMatrix++;

      const { cells } = q.stimulus;
      expect(cells).toHaveLength(9);
      expect(cells[8]).toBeNull();
      for (let i = 0; i < 8; i++) {
        expect(cells[i]).not.toBeNull();
        expect(cells[i]!.size).toBe(3);
      }

      // Yalnızca tam satırlardan (0 ve 1. satır) tek kural çıkarılabilmeli (belirsiz olmamalı).
      const deduced = deduceGridMatrixOps(cells);
      expect(deduced).toEqual([d === 5 ? 'xor' : 'or']);
      const op = deduced[0];

      // En az bir tam satırda ve ayrıca 3. satırda ortak boyalı kutu olmalı (OR ve XOR ayrışsın).
      const hasOverlap = (a: Grid, b: Grid) => {
        const setB = new Set(b.lit);
        return a.lit.some((idx) => setB.has(idx));
      };
      const completeRowHasOverlap = [0, 1].some((r) => hasOverlap(cells[r * 3]!, cells[r * 3 + 1]!));
      expect(completeRowHasOverlap).toBe(true);
      expect(hasOverlap(cells[6]!, cells[7]!)).toBe(true);

      const expected = combineGrid(cells[6]!, cells[7]!, op);
      const optionGrids = q.options.map((o) => {
        if (o.type !== 'grid') throw new Error('gridMatrix seçeneği grid olmalı');
        expect(o.grid.size).toBe(3);
        expect(o.grid.lit.length).toBeGreaterThan(0);
        const sorted = [...o.grid.lit].sort((x, y) => x - y);
        expect(o.grid.lit).toEqual(sorted);
        expect(new Set(o.grid.lit).size).toBe(o.grid.lit.length);
        o.grid.lit.forEach((idx) => {
          expect(idx).toBeGreaterThanOrEqual(0);
          expect(idx).toBeLessThan(9);
        });
        return o.grid;
      });

      // 4 seçenek birbirinden farklı olmalı ve yalnızca answerIndex doğruyu göstermeli.
      for (let i = 0; i < optionGrids.length; i++) {
        for (let j = i + 1; j < optionGrids.length; j++) {
          expect(gridEq(optionGrids[i], optionGrids[j])).toBe(false);
        }
      }
      const matchingIndices = optionGrids.map((g, i) => (gridEq(g, expected) ? i : -1)).filter((i) => i >= 0);
      expect(matchingIndices).toEqual([q.answerIndex]);

      // Karşıt kural sonucu (OR vs XOR) doğru cevaptan farklı olmalı ve çeldiriciler arasında yer almalı.
      const opposite = combineGrid(cells[6]!, cells[7]!, op === 'or' ? 'xor' : 'or');
      expect(gridEq(opposite, expected)).toBe(false);
      expect(optionGrids.some((g) => gridEq(g, opposite))).toBe(true);

      if (d === 5) {
        expect(q.prompt).not.toMatch(/silin/i);
      }
    }
  }

  for (const d of [3, 4, 5]) {
    expect(counts[d].matrix).toBeGreaterThan(0);
    expect(counts[d].gridMatrix).toBeGreaterThan(0);
    expect(counts[d].sliceMatrix).toBeGreaterThan(0);
    if (d >= 4) expect(counts[d].dotMatrix).toBeGreaterThan(0);
  }
});

test('matris üreteci kötü RNG ile de sonlanır (ızgara matrisi bulunamazsa klasik matrise döner)', () => {
  // Hep 0.1: ızgara matrisi seçilir ama her satır aynı çıkar → sınırsız döngü olmamalı.
  const stuck = () => 0.1;
  for (const d of [3, 4, 5]) expect(generateQuestion(stuck, 'matrix', d).skill).toBe('matrix');
});

test('analoji varyantları: renk takası ve 2x2 faktöriyel bileşik kurallar üretilir', () => {
  let colorSwap = 0;
  let sidesPlusColor = 0;
  let rotPlusColor = 0;

  for (let seed = 1; seed <= 200; seed++) {
    for (const d of [1, 2, 3, 4, 5]) {
      const q = generateQuestion(mulberry32(seed), 'analogy', d);
      if (q.stimulus.type !== 'analogy') continue;
      const { a, b, c } = q.stimulus;
      const figs = q.options.map((o) => {
        if (o.type !== 'figure') throw new Error('Analogy seçeneği figure olmalı');
        return o.figure;
      });
      const correct = figs[q.answerIndex];
      const distractors = figs.filter((_, i) => i !== q.answerIndex);

      if (d <= 2 && a.strokeColor !== undefined) {
        colorSwap++;
        expect(b.color).toBe(a.strokeColor);
        expect(b.strokeColor).toBe(a.color);
        expect(correct.color).toBe(c.strokeColor);
        expect(correct.strokeColor).toBe(c.color);
      }

      const sA = POLYGON_SIDES[a.shape];
      const sB = POLYGON_SIDES[b.shape];
      if (d >= 3 && sA !== undefined && sB !== undefined && sB - sA === 1 && a.color !== b.color) {
        sidesPlusColor++;
        expect(distractors.some((f) => f.shape === correct.shape && f.color === c.color)).toBe(true);
        expect(distractors.some((f) => f.shape === c.shape && f.color === correct.color)).toBe(true);
      }

      if (
        d >= 3 &&
        a.shape === b.shape &&
        ROTATABLE.includes(a.shape) &&
        a.rotation !== b.rotation &&
        a.color !== b.color
      ) {
        rotPlusColor++;
        expect(distractors.some((f) => f.rotation === correct.rotation && f.color === c.color)).toBe(true);
        expect(distractors.some((f) => f.rotation === c.rotation && f.color === correct.color)).toBe(true);
      }
    }
  }

  expect(colorSwap).toBeGreaterThan(0);
  expect(sidesPlusColor).toBeGreaterThan(0);
  expect(rotPlusColor).toBeGreaterThan(0);
});

test('matris dotMatrix varyantı: 6 seçenek, köşe/sayı çeldiricileri ve tablo tekrarı', () => {
  const counts: Record<number, number> = { 4: 0, 5: 0 };
  for (let seed = 1; seed <= 200; seed++) {
    for (const d of [4, 5]) {
      const q = generateQuestion(mulberry32(seed), 'matrix', d);
      if (q.stimulus.type !== 'dotMatrix') continue;
      counts[d]++;
      expect(q.stimulus.cells).toHaveLength(9);
      expect(q.stimulus.cells[8]).toBeNull();
      expect(q.options).toHaveLength(6);

      const clusters = q.options.map((o) => {
        if (o.type !== 'dotCluster') throw new Error('dotMatrix seçeneği dotCluster olmalı');
        return o.cluster;
      });
      const correct = clusters[q.answerIndex];
      const distractors = clusters.filter((_, i) => i !== q.answerIndex);
      const shown = q.stimulus.cells.filter((c): c is DotCluster => c !== null);

      expect(distractors.some((x) => x.count === correct.count && x.corner !== correct.corner)).toBe(true);
      expect(distractors.some((x) => x.corner === correct.corner && x.count !== correct.count)).toBe(true);
      expect(
        distractors.some((x) => shown.some((cell) => cell.count === x.count && cell.corner === x.corner)),
      ).toBe(true);
    }
  }
  expect(counts[4]).toBeGreaterThan(0);
  expect(counts[5]).toBeGreaterThan(0);
});

test('örüntü varyantları: blok şablonları, 90° saat yönü asimetrik dönüş ve sıralı parça eksiltme üretilir', () => {
  const seen = {
    AB: 0,
    ABC: 0,
    AABB: 0,
    AAABBB: 0,
    AABBCC: 0,
    stepArrow90: 0,
    partRemoval: 0,
  };

  for (let seed = 1; seed <= 200; seed++) {
    for (const d of [1, 2, 3, 4, 5]) {
      const q = generateQuestion(mulberry32(seed), 'pattern', d);
      if (q.stimulus.type === 'partSequence') {
        if (q.variant === 'part-removal') seen.partRemoval++;
        continue;
      }
      if (q.stimulus.type !== 'sequence') continue;
      const opt = q.options[q.answerIndex];
      if (opt.type !== 'figure') continue;
      const full = q.stimulus.items.map((f) => f ?? opt.figure);
      if (
        full[0].shape === 'stepArrow' &&
        full.every((f, i) => i === 0 || (f.rotation - full[i - 1].rotation + 360) % 360 === 90)
      ) {
        seen.stepArrow90++;
      }

      const keys = full.map(figureVisualKey);
      const matchesBlock = (k: number, m: number) => {
        const period = k * m;
        if (keys.length < period) return false;
        const reps: string[] = [];
        for (let b = 0; b < m; b++) {
          const rep = keys[b * k];
          for (let j = 1; j < k; j++) if (keys[b * k + j] !== rep) return false;
          reps.push(rep);
        }
        return new Set(reps).size === m && keys.every((v, i) => v === keys[i % period]);
      };
      if (matchesBlock(1, 2)) seen.AB++;
      if (matchesBlock(1, 3)) seen.ABC++;
      if (matchesBlock(2, 2)) seen.AABB++;
      if (matchesBlock(3, 2)) seen.AAABBB++;
      if (matchesBlock(2, 3)) seen.AABBCC++;
    }
  }

  expect(seen.AB).toBeGreaterThan(0);
  expect(seen.ABC).toBeGreaterThan(0);
  expect(seen.AABB).toBeGreaterThan(0);
  expect(seen.AAABBB).toBeGreaterThan(0);
  expect(seen.AABBCC).toBeGreaterThan(0);
  expect(seen.stepArrow90).toBeGreaterThan(0);
  expect(seen.partRemoval).toBeGreaterThan(0);
});

test('ayna bileşik şekil varyantı: yüksek zorlukta kısmi yansıma ve dikey çevirme çeldiricileri', () => {
  const counts: Record<number, number> = { 4: 0, 5: 0 };
  for (let seed = 1; seed <= 200; seed++) {
    for (const d of [4, 5]) {
      const q = generateQuestion(mulberry32(seed), 'mirror', d);
      if (q.stimulus.type !== 'compoundShape') continue;
      counts[d]++;
      const base = q.stimulus.shape;
      expect(base.layers).toHaveLength(d === 4 ? 2 : 3);

      const shapes = q.options.map((o) => {
        if (o.type !== 'compoundShape') throw new Error('compoundShape seçeneği bekleniyordu');
        return o.shape;
      });
      const distractors = shapes.filter((_, i) => i !== q.answerIndex);

      const isPartial = (s: CompoundShape) => {
        const sameOrder = s.layers.every((l, i) => l.piece === base.layers[i].piece && l.color === base.layers[i].color);
        if (!sameOrder) return false;
        const flippedCount = s.layers.filter((l, i) => l.flipX !== base.layers[i].flipX).length;
        return flippedCount > 0 && flippedCount < base.layers.length;
      };
      const isVerticalFlip = (s: CompoundShape) => {
        const rev = [...base.layers].reverse();
        return s.layers.every(
          (l, i) => l.piece === rev[i].piece && l.color === rev[i].color && l.flipY === !rev[i].flipY,
        );
      };

      expect(distractors.some(isPartial)).toBe(true);
      expect(distractors.some(isVerticalFlip)).toBe(true);
    }
  }
  expect(counts[4]).toBeGreaterThan(0);
  expect(counts[5]).toBeGreaterThan(0);
});

test('analoji kesişim/dolgu terslemesi varyantı: d>=2 üretilir, 4 çokgen ve çeldiriciler', () => {
  const counts: Record<number, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  const seenPolygons = new Set<string>();

  for (let seed = 1; seed <= 200; seed++) {
    for (const d of [1, 2, 3, 4, 5]) {
      const q = generateQuestion(mulberry32(seed), 'analogy', d);
      if (q.stimulus.type !== 'overlapAnalogy') continue;
      counts[d]++;
      const { a, b, c } = q.stimulus;
      seenPolygons.add(a.shape);
      seenPolygons.add(c.shape);
      expect(a.fill).toBe('diff');
      expect(b.fill).toBe('intersect');
      expect(b.shape).toBe(a.shape);
      expect(c.fill).toBe('diff');
      expect(c.shape).not.toBe(a.shape);

      const figs = q.options.map((o) => {
        if (o.type !== 'overlapFigure') throw new Error('overlapAnalogy seçeneği overlapFigure olmalı');
        return o.figure;
      });
      const correct = figs[q.answerIndex];
      const distractors = figs.filter((_, i) => i !== q.answerIndex);

      if (d >= 5) {
        expect(b.color).not.toBe(a.color);
        expect(c.color).toBe(a.color);
        expect(correct).toEqual({ shape: c.shape, color: b.color, fill: 'intersect' });
        expect(distractors.some((f) => f.shape === c.shape && f.color === b.color && f.fill === 'diff')).toBe(true);
        expect(distractors.some((f) => f.shape === c.shape && f.color === c.color && f.fill === 'intersect')).toBe(true);
        expect(distractors.some((f) => f.shape === a.shape && f.color === b.color && f.fill === 'intersect')).toBe(true);
      } else {
        expect(b.color).toBe(a.color);
        expect(c.color).not.toBe(a.color);
        expect(correct).toEqual({ shape: c.shape, color: c.color, fill: 'intersect' });
        expect(distractors.some((f) => f.shape === c.shape && f.color === c.color && f.fill === 'diff')).toBe(true);
        expect(distractors.some((f) => f.shape === c.shape && f.color !== c.color && f.fill === 'intersect')).toBe(true);
        expect(distractors.some((f) => f.shape === a.shape && f.color === c.color && f.fill === 'intersect')).toBe(true);
      }
    }
  }

  expect(counts[1]).toBe(0);
  for (const d of [2, 3, 4, 5]) expect(counts[d]).toBeGreaterThan(0);
  expect(seenPolygons).toEqual(new Set(['diamond', 'rect', 'hexagon', 'pentagon']));
});

test('matris dilimli daire OR varyantı: dilim sayısı, satır rengi, OR kuralı ve 6 seçenek', () => {
  const counts: Record<number, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  const popcount = (m: number) => m.toString(2).replace(/0/g, '').length;

  for (let seed = 1; seed <= 200; seed++) {
    for (const d of [1, 2, 3, 4, 5]) {
      const q = generateQuestion(mulberry32(seed), 'matrix', d);
      if (q.stimulus.type !== 'sliceMatrix' || q.variant !== 'slice') continue;
      counts[d]++;
      const { cells } = q.stimulus;
      expect(cells).toHaveLength(9);
      expect(cells[8]).toBeNull();
      expect(q.options).toHaveLength(6);

      const expectedSlices = d === 3 ? 4 : 6;
      for (let r = 0; r < 3; r++) {
        const rowColor = cells[r * 3]!.color;
        for (let col = 0; col < 3; col++) {
          const cell = cells[r * 3 + col];
          if (cell) {
            expect(cell.slices).toBe(expectedSlices);
            expect(cell.color).toBe(rowColor);
          }
        }
      }
      expect(new Set([cells[0]!.color, cells[3]!.color, cells[6]!.color]).size).toBe(3);

      expect(deduceSliceMatrixOps(cells)).toEqual(['or']);

      const a = cells[6]!;
      const b = cells[7]!;
      const expectedMask = a.mask | b.mask;
      const circles = q.options.map((o) => {
        if (o.type !== 'sliceCircle') throw new Error('sliceMatrix seçeneği sliceCircle olmalı');
        expect(o.circle.slices).toBe(expectedSlices);
        expect(o.circle.color).toBe(a.color);
        return o.circle;
      });
      expect(new Set(circles.map((x) => `${x.slices}:${x.mask}:${x.color}`)).size).toBe(6);

      const correct = circles[q.answerIndex];
      expect(correct.mask).toBe(expectedMask);

      const distractors = circles.filter((_, i) => i !== q.answerIndex);
      const masks = distractors.map((x) => x.mask);
      const xorMask = a.mask ^ b.mask;
      const andMask = a.mask & b.mask;
      expect(masks).toContain(a.mask);
      expect(masks.some((m) => m === 0 || m === andMask)).toBe(true);
      expect(masks).toContain(xorMask);

      const special = new Set([a.mask, 0, andMask, xorMask]);
      const oneMissing = masks.filter(
        (m) => !special.has(m) && (m & expectedMask) === m && popcount(expectedMask ^ m) === 1,
      );
      expect(new Set(oneMissing).size).toBe(2);
    }
  }

  expect(counts[1]).toBe(0);
  expect(counts[2]).toBe(0);
  for (const d of [3, 4, 5]) expect(counts[d]).toBeGreaterThan(0);
});

test('yeni ve güncellenen üreteçler sabit RNG ile de sonlanır', () => {
  const stuckValues = [0, 0.1, 0.5, 0.99];
  const skills = ['analogy', 'matrix', 'pattern', 'mirror', 'number', 'odd'] as const;
  for (const val of stuckValues) {
    const stuck = () => val;
    for (const skill of skills) {
      for (const d of [1, 2, 3, 4, 5]) {
        const q = generateQuestion(stuck, skill, d);
        expect(q.skill).toBe(skill);
        expect(q.options.length).toBeGreaterThanOrEqual(4);
        expect(new Set(q.options.map(choiceVisualKey)).size).toBe(q.options.length);
      }
    }
  }
});

test('yeni grup-1 tipleri: number (two-op, interleaved), pattern (count-step), matrix (count-step), odd (direction)', () => {
  const counts = {
    twoOp: 0,
    interleaved: 0,
    patternCountStep: 0,
    matrixCountStep: 0,
    oddDirection: 0,
  };
  for (let seed = 1; seed <= 200; seed++) {
    for (const d of [1, 2, 3, 4, 5]) {
      const qNum = generateQuestion(mulberry32(seed), 'number', d);
      if (qNum.variant === 'two-op') counts.twoOp++;
      if (qNum.variant === 'interleaved') counts.interleaved++;

      const qPat = generateQuestion(mulberry32(seed), 'pattern', d);
      if (qPat.variant === 'count-step') counts.patternCountStep++;

      const qMat = generateQuestion(mulberry32(seed), 'matrix', d);
      if (qMat.variant === 'count-step') counts.matrixCountStep++;

      const qOdd = generateQuestion(mulberry32(seed), 'odd', d);
      if (qOdd.variant === 'direction') counts.oddDirection++;
    }
  }
  expect(counts.twoOp).toBeGreaterThan(0);
  expect(counts.interleaved).toBeGreaterThan(0);
  expect(counts.patternCountStep).toBeGreaterThan(0);
  expect(counts.matrixCountStep).toBeGreaterThan(0);
  expect(counts.oddDirection).toBeGreaterThan(0);
});

test('yeni grup-2 tipleri tüm hedeflenen becerilerde üretilir', () => {
  const seen = new Set<string>();
  const targets = [
    ['analogy', 'count'],
    ['analogy', 'fill'],
    ['odd', 'fill'],
    ['odd', 'pair-rule'],
    ['number', 'table-rule'],
    ['number', 'number-machine'],
    ['number', 'shape-number'],
    ['matrix', 'rotate-step'],
    ['relation', 'figure-pair'],
    ['balance', 'equation'],
    ['cipher', 'table'],
    ['span', 'marked-cells'],
    ['span', 'shape-places'],
    ['span', 'single-place'],
    ['span', 'lost-place'],
    ['path', 'route-arrows'],
    ['path', 'reverse-route'],
    ['path', 'turns'],
  ] as const;

  const skills = [...new Set(targets.map(([s]) => s))];
  for (const skill of skills) {
    for (const d of [1, 2, 3, 4, 5]) {
      for (let seed = 1; seed <= 200; seed++) {
        const q = generateQuestion(mulberry32(seed), skill, d);
        seen.add(`${skill}:${q.variant}`);
      }
    }
  }
  for (const [skill, variant] of targets) {
    expect(seen.has(`${skill}:${variant}`)).toBe(true);
  }
});

test('yeni grup-4 (bellek, döndürme, nesne sayma) tipleri üretilir ve sabit RNG ile sonlanır', () => {
  const seen = new Set<string>();
  const targets = [
    ['memory', 'recognize'],
    ['memory', 'missing-item'],
    ['memory', 'sequence-recall'],
    ['memory', 'pair-recall'],
    ['rotation', 'odd-mirror'],
    ['rotation', 'rotate-sequence'],
    ['rotation', 'same-turn'],
    ['rotation', 'mirror-letter'],
    ['count', 'objects'],
  ] as const;

  const skills = [...new Set(targets.map(([s]) => s))];
  for (const skill of skills) {
    for (const d of [1, 2, 3, 4, 5]) {
      for (let seed = 1; seed <= 200; seed++) {
        const q = generateQuestion(mulberry32(seed), skill, d);
        seen.add(`${skill}:${q.variant}`);
      }
      for (const val of [0, 0.1, 0.5, 0.99]) {
        const q = generateQuestion(() => val, skill, d);
        expect(q.options).toHaveLength(4);
        expect(new Set(q.options.map(choiceVisualKey)).size).toBe(4);
      }
    }
  }
  for (const [skill, variant] of targets) {
    expect(seen.has(`${skill}:${variant}`)).toBe(true);
  }
});

test('yeni grup-3 (geometrik) tipleri tüm hedeflenen becerilerde üretilir ve sabit RNG ile sonlanır', () => {
  const seen = new Set<string>();
  const targets = [
    ['mirror', 'diagonal'],
    ['mirror', 'double'],
    ['mirror', 'clock'],
    ['mirror', 'text'],
    ['mirror', 'water'],
    ['mirror', 'symmetric'],
    ['fold', 'holes'],
    ['fold', 'edge-cut'],
    ['fold', 'transparent'],
    ['complete', 'jigsaw-square'],
    ['complete', 'patterned'],
    ['complete', 'two-pieces'],
    ['subgrid', 'count-sequence'],
    ['subgrid', 'same-sequence'],
    ['negative', 'cutout'],
    ['negative', 'invert-half'],
    ['constancy', 'embedded'],
  ] as const;

  const skills = [...new Set(targets.map(([s]) => s))];
  for (const skill of skills) {
    for (const d of [1, 2, 3, 4, 5]) {
      for (let seed = 1; seed <= 200; seed++) {
        const q = generateQuestion(mulberry32(seed), skill, d);
        seen.add(`${skill}:${q.variant}`);
      }
      for (const val of [0, 0.1, 0.5, 0.99]) {
        const q = generateQuestion(() => val, skill, d);
        expect(q.options).toHaveLength(4);
        expect(new Set(q.options.map(choiceVisualKey)).size).toBe(4);
      }
    }
  }
  for (const [skill, variant] of targets) {
    expect(seen.has(`${skill}:${variant}`)).toBe(true);
  }
});

test('3B küp tipleri: üretilir, sabit RNG ile sonlanır ve tek doğrulu', () => {
  for (const [skill, variant, from] of [['cubenet', 'net-to-cube', 3], ['cubenet', 'rolling', 2], ['rotation', 'cube-block', 3]] as const)
    for (const d of [1, 2, 3, 4, 5]) {
      const found = Array.from({ length: 100 }, (_, i) => generateQuestion(mulberry32(i + 1), skill, d)).some((q) => q.variant === variant);
      expect(found).toBe(d >= from);
      for (let val = 0; val < 1; val += 0.07) {
        const q = generateQuestion(() => val, skill, d);
        expect(new Set(q.options.map(choiceVisualKey)).size).toBe(4);
        expect(q.options.filter((o) => fits(q, o))).toHaveLength(1);
      }
    }
});

test('parça tipleri: üretilir, sabit RNG ile sonlanır ve tek doğrulu', () => {
  for (const [skill, variant] of [['closure', 'wallpaper'], ['puzzle', 'jigsaw'], ['assemble', 'which-pieces'], ['shadow', 'stacked']] as const)
    for (const d of [1, 2, 3, 4, 5]) {
      const found = Array.from({ length: 100 }, (_, i) => generateQuestion(mulberry32(i + 1), skill, d)).some((q) => q.variant === variant);
      expect(found).toBe(true);
      for (const val of [0, 0.05, 0.1, 0.19]) {
        const q = generateQuestion(() => val, skill, d);
        expect(q.variant).toBe(variant);
        expect(new Set(q.options.map(choiceVisualKey)).size).toBe(4);
        expect(q.options.filter((o) => fits(q, o))).toHaveLength(1);
      }
    }
});

test('küp ailesi: 7 yeni tip üretilir, sabit RNG ile sonlanır', () => {
  const kinds = { cubes: ['hidden-cubes', 'fill-box', 'color-count', 'neighbors', 'compare'], topview: ['plan-to-model', 'height-map', 'objects-top', 'map'] } as const;
  for (const skill of ['cubes', 'topview'] as const)
    for (const d of [1, 2, 3, 4, 5]) {
      const seen = new Set<string | undefined>();
      for (let seed = 1; seed <= 100; seed++) seen.add(generateQuestion(mulberry32(seed), skill, d).variant);
      for (const v of kinds[skill]) expect(seen).toContain(v);
      for (let val = 0; val < 1; val += 0.09) {
        const q = generateQuestion(() => val, skill, d);
        expect(new Set(q.options.map(choiceVisualKey)).size).toBe(4);
        expect(q.options.filter((o) => fits(q, o))).toHaveLength(1);
      }
    }
});

test('yeni grup-4 (bellek, döndürme, nesne sayma) tipleri üretilir ve sabit RNG ile sonlanır', () => {
  const seen = new Set<string>();
  const targets = [
    ['memory', 'recognize'],
    ['memory', 'missing-item'],
    ['memory', 'sequence-recall'],
    ['memory', 'pair-recall'],
    ['rotation', 'odd-mirror'],
    ['rotation', 'rotate-sequence'],
    ['rotation', 'same-turn'],
    ['rotation', 'mirror-letter'],
    ['count', 'objects'],
  ] as const;

  const skills = [...new Set(targets.map(([s]) => s))];
  for (const skill of skills) {
    for (const d of [1, 2, 3, 4, 5]) {
      for (let seed = 1; seed <= 200; seed++) {
        const q = generateQuestion(mulberry32(seed), skill, d);
        seen.add(`${skill}:${q.variant}`);
      }
      for (const val of [0, 0.1, 0.5, 0.99]) {
        const q = generateQuestion(() => val, skill, d);
        expect(q.options).toHaveLength(4);
        expect(new Set(q.options.map(choiceVisualKey)).size).toBe(4);
      }
    }
  }
  for (const [skill, variant] of targets) {
    expect(seen.has(`${skill}:${variant}`)).toBe(true);
  }
});

test('yeni grup-5 (gizli şifre, fark bulma, döndürme, resim aynası) tipleri üretilir ve sabit RNG ile sonlanır', () => {
  const seen = new Set<string>();
  const targets = [
    ['hidden', 'paint-letter'],
    ['hidden', 'letter-filter'],
    ['hidden', 'picture-key'],
    ['hidden', 'arrow-walk'],
    ['difference', 'where-changed'],
    ['difference', 'identical'],
    ['difference', 'odd-ornament'],
    ['rotation', 'wheel'],
    ['rotation', 'tray'],
    ['rotation', 'object'],
    ['mirror', 'object'],
  ] as const;

  const skills = [...new Set(targets.map(([s]) => s))];
  for (const skill of skills) {
    for (const d of [1, 2, 3, 4, 5]) {
      for (let seed = 1; seed <= 200; seed++) {
        const q = generateQuestion(mulberry32(seed), skill, d);
        seen.add(`${skill}:${q.variant}`);
      }
      for (const val of [0, 0.1, 0.5, 0.99]) {
        const q = generateQuestion(() => val, skill, d);
        expect(q.options).toHaveLength(4);
        const expectedUnique = q.variant === 'odd-ornament' ? 2 : 4;
        expect(new Set(q.options.map(choiceVisualKey)).size).toBe(expectedUnique);
        const fitting = q.options.map((o, i) => (fits(q, o) ? i : -1)).filter((i) => i >= 0);
        expect(fitting).toEqual([q.answerIndex]);
      }
    }
  }
  for (const [skill, variant] of targets) {
    expect(seen.has(`${skill}:${variant}`)).toBe(true);
  }
});

test('yeni grup-6 (parçalı resim, yapboz, gölge, resimdeki şekiller) tipleri üretilir ve sabit RNG ile sonlanır', () => {
  const seen = new Set<string>();
  const pictureShapeCounts = new Map<number, number>();
  const targets = [
    ['assemble', 'scrambled-picture'],
    ['closure', 'missing-part'],
    ['puzzle', 'picture-jigsaw'],
    ['puzzle', 'piece-place'],
    ['shadow', 'whose-shadow'],
    ['shadow', 'group'],
    ['count', 'picture-shapes'],
  ] as const;

  const skills = [...new Set(targets.map(([s]) => s))];
  for (const skill of skills) {
    for (const d of [1, 2, 3, 4, 5]) {
      for (let seed = 1; seed <= 200; seed++) {
        const q = generateQuestion(mulberry32(seed), skill, d);
        seen.add(`${skill}:${q.variant}`);
        if (q.variant === 'picture-shapes') {
          const ans = q.options[q.answerIndex];
          if (ans.type === 'number') {
            pictureShapeCounts.set(ans.value, (pictureShapeCounts.get(ans.value) ?? 0) + 1);
          }
        }
      }
      for (const val of [0, 0.1, 0.5, 0.99]) {
        const q = generateQuestion(() => val, skill, d);
        expect(q.options).toHaveLength(4);
        expect(new Set(q.options.map(choiceVisualKey)).size).toBe(4);
        const fitting = q.options.map((o, i) => (fits(q, o) ? i : -1)).filter((i) => i >= 0);
        expect(fitting).toEqual([q.answerIndex]);
      }
    }
  }
  for (const [skill, variant] of targets) {
    expect(seen.has(`${skill}:${variant}`)).toBe(true);
  }
  // picture-shapes cevapları 2..7 arasında dengeli dağılmalı
  for (const n of [2, 3, 4, 5, 6, 7]) {
    expect(pictureShapeCounts.get(n) ?? 0).toBeGreaterThan(15);
  }
});

test('yeni grup-7 (öteleme, yer değiştirme kodu, çok aşamalı şifre) tipleri üretilir ve sabit RNG ile sonlanır', () => {
  const seen = new Set<string>();
  const targets = [
    ['rotation', 'slide'],
    ['cipher', 'swap'],
    ['cipher', 'multi-step'],
  ] as const;

  const skills = [...new Set(targets.map(([s]) => s))];
  for (const skill of skills) {
    for (const d of [1, 2, 3, 4, 5]) {
      for (let seed = 1; seed <= 200; seed++) {
        const q = generateQuestion(mulberry32(seed), skill, d);
        seen.add(`${skill}:${q.variant}`);
      }
      for (const val of [0, 0.1, 0.25, 0.5, 0.99]) {
        const q = generateQuestion(() => val, skill, d);
        expect(q.options).toHaveLength(4);
        expect(new Set(q.options.map(choiceVisualKey)).size).toBe(4);
        const fitting = q.options.map((o, i) => (fits(q, o) ? i : -1)).filter((i) => i >= 0);
        expect(fitting).toEqual([q.answerIndex]);
      }
    }
  }
  for (const [skill, variant] of targets) {
    expect(seen.has(`${skill}:${variant}`)).toBe(true);
  }
});
