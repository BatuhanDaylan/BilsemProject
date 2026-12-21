import { assemble } from '../generators';
import { pick, randInt, sample, shuffle } from '../random';
import type {
  ColorKey,
  CompletePiece,
  PuzzlePiece,
  PuzzlePoint,
  Question,
  Rng,
  SubgridCell,
  SubgridColor,
  SubgridPatch,
  SubgridSymbol,
} from '../types';

const PROMPT = 'Hangi parça şekli tam kareye tamamlar?';
const COLORS: readonly ColorKey[] = ['red', 'blue', 'green', 'orange', 'purple'];

type Coord = readonly [number, number];

type DifficultyConfig = {
  size: number;
  minEmpty: number;
  maxEmpty: number;
  branchBias: number; // -1: kompakt, 0: dengeli, >0: dallı
  requireNonRect: boolean;
  preferShift: boolean;
};

const DIFFICULTY_CONFIG: Record<number, DifficultyConfig> = {
  1: { size: 4, minEmpty: 4, maxEmpty: 5, branchBias: -1, requireNonRect: false, preferShift: false },
  2: { size: 5, minEmpty: 5, maxEmpty: 7, branchBias: 0, requireNonRect: false, preferShift: false },
  3: { size: 5, minEmpty: 7, maxEmpty: 9, branchBias: 0.55, requireNonRect: true, preferShift: false },
  4: { size: 6, minEmpty: 9, maxEmpty: 12, branchBias: 0.65, requireNonRect: true, preferShift: true },
  5: { size: 7, minEmpty: 12, maxEmpty: 16, branchBias: 0.7, requireNonRect: true, preferShift: true },
};

const FALLBACK_CUTOUTS: Record<number, readonly Coord[]> = {
  1: [
    [0, 1],
    [0, 2],
    [1, 1],
    [1, 2],
    [2, 2],
  ],
  2: [
    [0, 1],
    [0, 2],
    [1, 1],
    [1, 2],
    [1, 3],
    [2, 2],
  ],
  3: [
    [0, 1],
    [0, 2],
    [1, 1],
    [1, 2],
    [1, 3],
    [2, 1],
    [2, 3],
    [3, 1],
  ],
  4: [
    [0, 1],
    [0, 2],
    [0, 3],
    [1, 2],
    [1, 3],
    [2, 1],
    [2, 2],
    [2, 3],
    [2, 4],
    [3, 2],
    [3, 4],
  ],
  5: [
    [0, 1],
    [0, 2],
    [0, 3],
    [1, 2],
    [1, 3],
    [1, 4],
    [2, 1],
    [2, 2],
    [2, 3],
    [3, 2],
    [3, 3],
    [3, 4],
    [3, 5],
    [4, 2],
    [4, 4],
  ],
};

const keyOf = (r: number, c: number) => (r + 16) * 64 + (c + 16);

function isConnectedCoords(coords: readonly Coord[]): boolean {
  if (coords.length <= 1) return coords.length === 1;
  const set = new Set(coords.map(([r, c]) => keyOf(r, c)));
  const visited = new Set<number>([keyOf(coords[0][0], coords[0][1])]);
  const queue: Coord[] = [coords[0]];

  for (let head = 0; head < queue.length; head++) {
    const [r, c] = queue[head];
    for (const [nr, nc] of [
      [r - 1, c],
      [r + 1, c],
      [r, c - 1],
      [r, c + 1],
    ] as const) {
      const k = keyOf(nr, nc);
      if (set.has(k) && !visited.has(k)) {
        visited.add(k);
        queue.push([nr, nc]);
      }
    }
  }
  return visited.size === set.size;
}

function filledValidWithout(size: number, emptyGrid: Uint8Array, emptyCount: number, candIdx: number): boolean {
  const total = size * size;
  const targetFilled = total - emptyCount - 1;
  if (targetFilled <= 0) return false;

  let start = -1;
  let top = false;
  let bottom = false;
  let left = false;
  let right = false;

  for (let i = 0; i < total; i++) {
    if (i === candIdx || emptyGrid[i] === 1) continue;
    if (start === -1) start = i;
    const r = Math.floor(i / size);
    const c = i % size;
    if (r === 0) top = true;
    if (r === size - 1) bottom = true;
    if (c === 0) left = true;
    if (c === size - 1) right = true;
  }
  if (!top || !bottom || !left || !right || start === -1) return false;

  const visited = new Uint8Array(total);
  const queue = new Int16Array(total);
  let head = 0;
  let tail = 0;
  visited[start] = 1;
  queue[tail++] = start;

  while (head < tail) {
    const idx = queue[head++];
    const r = Math.floor(idx / size);
    const c = idx % size;
    if (r > 0) {
      const n = idx - size;
      if (n !== candIdx && emptyGrid[n] === 0 && visited[n] === 0) {
        visited[n] = 1;
        queue[tail++] = n;
      }
    }
    if (r + 1 < size) {
      const n = idx + size;
      if (n !== candIdx && emptyGrid[n] === 0 && visited[n] === 0) {
        visited[n] = 1;
        queue[tail++] = n;
      }
    }
    if (c > 0) {
      const n = idx - 1;
      if (n !== candIdx && emptyGrid[n] === 0 && visited[n] === 0) {
        visited[n] = 1;
        queue[tail++] = n;
      }
    }
    if (c + 1 < size) {
      const n = idx + 1;
      if (n !== candIdx && emptyGrid[n] === 0 && visited[n] === 0) {
        visited[n] = 1;
        queue[tail++] = n;
      }
    }
  }

  return tail === targetFilled;
}

function normalizePiece(coords: readonly Coord[], color: ColorKey): CompletePiece {
  const minR = Math.min(...coords.map(([r]) => r));
  const maxR = Math.max(...coords.map(([r]) => r));
  const minC = Math.min(...coords.map(([, c]) => c));
  const maxC = Math.max(...coords.map(([, c]) => c));
  const rows = maxR - minR + 1;
  const cols = maxC - minC + 1;
  const cells = coords.map(([r, c]) => (r - minR) * cols + (c - minC)).sort((a, b) => a - b);
  return { rows, cols, cells, color };
}

function pieceShapeKey(coords: readonly Coord[]): string {
  const minR = Math.min(...coords.map(([r]) => r));
  const minC = Math.min(...coords.map(([, c]) => c));
  return coords
    .map(([r, c]) => `${r - minR},${c - minC}`)
    .sort()
    .join(';');
}

function pieceRotationKeys(coords: readonly Coord[]): Set<string> {
  const keys = new Set<string>();
  let cur: Coord[] = [...coords];
  for (let k = 0; k < 4; k++) {
    keys.add(pieceShapeKey(cur));
    cur = cur.map(([r, c]) => [c, -r] as const);
  }
  return keys;
}

function carveCutout(rng: Rng, size: number, targetCount: number, cfg: DifficultyConfig): Coord[] | null {
  const edgeIndices: number[] = [];
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (r === 0 || r === size - 1 || c === 0 || c === size - 1) edgeIndices.push(r * size + c);
    }
  }

  const total = size * size;
  const emptyGrid = new Uint8Array(total);
  const emptyList: number[] = [pick(rng, edgeIndices)];
  emptyGrid[emptyList[0]] = 1;

  while (emptyList.length < targetCount) {
    const adjCounts = new Uint8Array(total);
    const frontier: number[] = [];

    for (const idx of emptyList) {
      const r = Math.floor(idx / size);
      const c = idx % size;
      const tryMark = (nIdx: number) => {
        if (emptyGrid[nIdx] === 1) return;
        if (adjCounts[nIdx] === 0) frontier.push(nIdx);
        adjCounts[nIdx]++;
      };
      if (r > 0) tryMark(idx - size);
      if (r + 1 < size) tryMark(idx + size);
      if (c > 0) tryMark(idx - 1);
      if (c + 1 < size) tryMark(idx + 1);
    }

    const valid: number[] = [];
    for (const candIdx of frontier) {
      if (filledValidWithout(size, emptyGrid, emptyList.length, candIdx)) {
        valid.push(candIdx);
      }
    }

    if (valid.length === 0) return null;

    let pool = valid;
    if (cfg.branchBias < 0 && rng() < 0.7) {
      const compact = valid.filter((v) => adjCounts[v] >= 2);
      if (compact.length > 0) pool = compact;
    } else if (cfg.branchBias > 0 && rng() < cfg.branchBias) {
      const branch = valid.filter((v) => adjCounts[v] === 1);
      if (branch.length > 0) pool = branch;
    }

    const chosen = pick(rng, pool);
    emptyGrid[chosen] = 1;
    emptyList.push(chosen);
  }

  const emptyCoords: Coord[] = emptyList.map((i) => [Math.floor(i / size), i % size]);
  if (cfg.requireNonRect) {
    const norm = normalizePiece(emptyCoords, 'blue');
    if (emptyCoords.length >= norm.rows * norm.cols) return null;
  }
  return emptyCoords;
}

function validPieceSize(coords: readonly Coord[], maxSize: number): boolean {
  if (coords.length < 2) return false;
  const minR = Math.min(...coords.map(([r]) => r));
  const maxR = Math.max(...coords.map(([r]) => r));
  const minC = Math.min(...coords.map(([, c]) => c));
  const maxC = Math.max(...coords.map(([, c]) => c));
  return maxR - minR + 1 <= maxSize && maxC - minC + 1 <= maxSize;
}

function oneCellAdds(coords: readonly Coord[], maxSize: number): Coord[][] {
  const occupied = new Set(coords.map(([r, c]) => keyOf(r, c)));
  const neighbors = new Set<number>();
  const out: Coord[][] = [];
  for (const [r, c] of coords) {
    for (const [nr, nc] of [
      [r - 1, c],
      [r + 1, c],
      [r, c - 1],
      [r, c + 1],
    ] as const) {
      const k = keyOf(nr, nc);
      if (occupied.has(k) || neighbors.has(k)) continue;
      neighbors.add(k);
      const next: Coord[] = [...coords, [nr, nc]];
      if (validPieceSize(next, maxSize)) out.push(next);
    }
  }
  return out;
}

function oneCellRemoves(coords: readonly Coord[]): Coord[][] {
  if (coords.length <= 2) return [];
  const out: Coord[][] = [];
  for (let i = 0; i < coords.length; i++) {
    const rest = coords.filter((_, idx) => idx !== i);
    if (isConnectedCoords(rest)) out.push(rest);
  }
  return out;
}

function oneCellShifts(coords: readonly Coord[], maxSize: number): Coord[][] {
  const original = new Set(coords.map(([r, c]) => keyOf(r, c)));
  const out: Coord[][] = [];
  for (let i = 0; i < coords.length; i++) {
    const rest = coords.filter((_, idx) => idx !== i);
    if (!isConnectedCoords(rest)) continue;
    const restSet = new Set(rest.map(([r, c]) => keyOf(r, c)));
    const tried = new Set<number>();
    for (const [r, c] of rest) {
      for (const [nr, nc] of [
        [r - 1, c],
        [r + 1, c],
        [r, c - 1],
        [r, c + 1],
      ] as const) {
        const k = keyOf(nr, nc);
        if (original.has(k) || restSet.has(k) || tried.has(k)) continue;
        tried.add(k);
        const next: Coord[] = [...rest, [nr, nc]];
        if (validPieceSize(next, maxSize)) out.push(next);
      }
    }
  }
  return out;
}

function buildDistractors(
  rng: Rng,
  emptyCoords: readonly Coord[],
  size: number,
  color: ColorKey,
  d: number,
  preferShift: boolean,
): CompletePiece[] {
  const correctKey = pieceShapeKey(emptyCoords);
  const rotForbidden = pieceRotationKeys(emptyCoords);

  const shifts = oneCellShifts(emptyCoords, size);
  const adds = oneCellAdds(emptyCoords, size);
  const removes = oneCellRemoves(emptyCoords);

  const getTwoCell = () => {
    const twoCell: Coord[][] = [];
    for (const seed of shuffle(rng, [...shifts, ...adds, ...removes]).slice(0, 4)) {
      twoCell.push(...oneCellAdds(seed, size), ...oneCellRemoves(seed));
    }
    return twoCell;
  };

  const orderedPools: (() => Coord[][])[] = preferShift
    ? [() => shifts, () => [...adds, ...removes], getTwoCell]
    : d === 3
      ? [() => [...shifts, ...adds, ...removes], getTwoCell]
      : [() => [...adds, ...removes, ...getTwoCell(), ...shifts]];

  const out: CompletePiece[] = [];
  const strictSeen = new Set<string>([correctKey, ...rotForbidden]);
  const outKeys = new Set<string>([correctKey]);

  const tryAdd = (coords: readonly Coord[], seen: Set<string>) => {
    if (out.length >= 3) return;
    const k = pieceShapeKey(coords);
    if (seen.has(k) || outKeys.has(k)) return;
    seen.add(k);
    outKeys.add(k);
    out.push(normalizePiece(coords, color));
  };

  const materialized: Coord[][][] = [];
  for (const getPool of orderedPools) {
    const pool = getPool();
    materialized.push(pool);
    for (const cand of shuffle(rng, pool)) {
      tryAdd(cand, strictSeen);
      if (out.length >= 3) break;
    }
    if (out.length >= 3) break;
  }

  if (out.length < 3) {
    const relaxedSeen = new Set<string>([correctKey, ...outKeys]);
    for (const pool of materialized) {
      for (const cand of shuffle(rng, pool)) {
        tryAdd(cand, relaxedSeen);
        if (out.length >= 3) break;
      }
      if (out.length >= 3) break;
    }
  }

  return out;
}

function buildQuestionFromCutout(
  rng: Rng,
  d: number,
  size: number,
  emptyCoords: readonly Coord[],
  preferShift: boolean,
): Question {
  const color = pick(rng, COLORS);
  const emptySet = new Set(emptyCoords.map(([r, c]) => r * size + c));
  const filled: number[] = [];
  for (let i = 0; i < size * size; i++) {
    if (!emptySet.has(i)) filled.push(i);
  }
  const correct = normalizePiece(emptyCoords, color);
  const distractors = buildDistractors(rng, emptyCoords, size, color, d, preferShift);
  return assemble(
    rng,
    'complete',
    d,
    PROMPT,
    { type: 'complete', size, filled, color },
    correct,
    distractors,
    (piece) => ({ type: 'completePiece', piece }),
    'missing-piece',
  );
}

/** Kareyi Tamamla: N×N ızgaradan çıkarılan kenara bitişik parçayı bul. */
export function generateComplete(rng: Rng, d: number): Question {
  const level = Math.max(1, Math.min(5, Math.round(d)));

  const roll = rng();
  if (roll < 0.24) return generateJigsawSquare(rng, level);
  if (roll < 0.48) return generatePatternedSquare(rng, level);
  if (roll < 0.72) return generateTwoPiecesSquare(rng, level);

  const cfg = DIFFICULTY_CONFIG[level];

  for (let tries = 0; tries < 200; tries++) {
    const targetCount = randInt(rng, cfg.minEmpty, cfg.maxEmpty);
    const cutout = carveCutout(rng, cfg.size, targetCount, cfg);
    if (!cutout) continue;
    const q = buildQuestionFromCutout(rng, level, cfg.size, cutout, cfg.preferShift);
    if (q.options.length === 4) return q;
  }

  return buildQuestionFromCutout(rng, level, cfg.size, FALLBACK_CUTOUTS[level], cfg.preferShift);
}

// --- Kesik kare (jigsaw-square) -------------------------------------------
const CUT_STOPS = [26, 38, 50, 62, 74] as const;

function polyKey(pts: readonly PuzzlePoint[]): string {
  const minX = Math.min(...pts.map(([x]) => x));
  const minY = Math.min(...pts.map(([, y]) => y));
  return pts.map(([x, y]) => `${Math.round(x - minX)},${Math.round(y - minY)}`).join(';');
}

function buildCutPolygons(
  cut: readonly PuzzlePoint[],
  side: 'left' | 'top',
): { shown: PuzzlePoint[]; missing: PuzzlePoint[] } {
  if (side === 'left') {
    const shown: PuzzlePoint[] = [[10, 10], ...cut, [10, 90]];
    const missing: PuzzlePoint[] = [[90, 10], [90, 90], ...[...cut].reverse()];
    return { shown, missing };
  }
  const shown: PuzzlePoint[] = [[10, 10], [90, 10], ...[...cut].reverse()];
  const missing: PuzzlePoint[] = [...cut, [90, 90], [10, 90]];
  return { shown, missing };
}

function makeCutCoords(rng: Rng, k: number, side: 'left' | 'top'): PuzzlePoint[] {
  const axisVals = Array.from({ length: k }, (_, i) => Math.round(10 + (80 * i) / (k - 1)));
  let cross: number[] = Array.from({ length: k }, (_, i) => CUT_STOPS[(i * 2) % CUT_STOPS.length]);
  for (let t = 0; t < 80; t++) {
    const cand = Array.from({ length: k }, () => pick(rng, CUT_STOPS));
    const hasStep = cand.some((v, i) => i > 0 && v !== cand[i - 1]);
    const notFlat = new Set(cand).size >= 2;
    if (hasStep && notFlat) {
      cross = cand;
      break;
    }
  }
  return axisVals.map((a, i) => (side === 'left' ? ([cross[i], a] as PuzzlePoint) : ([a, cross[i]] as PuzzlePoint)));
}

function generateJigsawSquare(rng: Rng, level: number): Question {
  const color = pick(rng, COLORS);
  const side: 'left' | 'top' = level <= 2 ? 'left' : rng() < 0.5 ? 'left' : 'top';
  const k = level <= 1 ? 3 : level <= 3 ? 4 : 5;
  const cut = makeCutCoords(rng, k, side);
  const { shown, missing } = buildCutPolygons(cut, side);

  const correct: PuzzlePiece = { points: missing, color };
  const correctKey = polyKey(missing);
  const distractors: PuzzlePiece[] = [];
  const seen = new Set<string>([correctKey]);

  const tryCut = (altCut: PuzzlePoint[]) => {
    if (distractors.length >= 3) return;
    const altMissing = buildCutPolygons(altCut, side).missing;
    const key = polyKey(altMissing);
    if (seen.has(key)) return;
    seen.add(key);
    distractors.push({ points: altMissing, color });
  };

  // Ters kesim çeldiricisi
  const reversedCut: PuzzlePoint[] = cut.map((pt, i) => {
    const rev = cut[cut.length - 1 - i];
    return side === 'left' ? [rev[0], pt[1]] : [pt[0], rev[1]];
  });
  tryCut(reversedCut);

  // Tek köşe kaydırmaları
  const mutations: PuzzlePoint[][] = [];
  for (let i = 0; i < k; i++) {
    for (const stop of CUT_STOPS) {
      const curVal = side === 'left' ? cut[i][0] : cut[i][1];
      if (stop === curVal) continue;
      const alt = cut.map((pt, idx): PuzzlePoint =>
        idx !== i ? pt : side === 'left' ? [stop, pt[1]] : [pt[0], stop],
      );
      mutations.push(alt);
    }
  }
  shuffle(rng, mutations).forEach(tryCut);
  // Deterministik yedek
  for (let i = 0; distractors.length < 3 && i < mutations.length; i++) tryCut(mutations[i]);

  return assemble(
    rng,
    'complete',
    level,
    'Hangi parça kesik kareyi tam kareye tamamlar?',
    { type: 'jigsawSquare', piece: shown, cut, side, color },
    correct,
    distractors,
    (piece) => ({ type: 'puzzlePiece', piece }),
    'jigsaw-square',
  );
}

// --- Desenli kare (patterned) ---------------------------------------------
const PATTERN_COLORS: readonly SubgridColor[] = ['red', 'blue', 'green', 'orange', 'purple', 'pink'];
const PATTERN_SYMBOLS: readonly SubgridSymbol[] = ['dot', 'triangle', 'diamond', 'star4'];

const subCellKey = (c: SubgridCell) => `${c.color}:${c.symbol ?? ''}`;
const subPatchKey = (p: SubgridPatch) => p.map(subCellKey).join('|');

function matchesPatternRule(size: number, grid: SubgridCell[]): boolean {
  const keys = grid.map(subCellKey);
  const at = (r: number, c: number) => keys[r * size + c];

  // 1. 4-yönlü ayna simetrisi
  let sym4 = true;
  for (let r = 0; r < size && sym4; r++) {
    for (let c = 0; c < size && sym4; c++) {
      if (at(r, c) !== at(r, size - 1 - c) || at(r, c) !== at(size - 1 - r, c)) sym4 = false;
    }
  }
  if (sym4) return true;

  // 2. Periyodik satır/sütun/çapraz şeritler (k=2 veya 3)
  for (const k of [2, 3]) {
    const check = (idxFn: (r: number, c: number) => number) => {
      const map = new Map<number, string>();
      for (let r = 0; r < size; r++) {
        for (let c = 0; c < size; c++) {
          const b = ((idxFn(r, c) % k) + k) % k;
          const val = at(r, c);
          if (map.has(b) && map.get(b) !== val) return false;
          map.set(b, val);
        }
      }
      return map.size >= 2;
    };
    if (
      check((r, c) => r + c) ||
      check((r, c) => r - c) ||
      check((r) => r) ||
      check((_, c) => c)
    ) {
      return true;
    }
  }
  return false;
}

function generatePatternedSquare(rng: Rng, level: number): Question {
  const size = 4;
  const cols = sample(rng, PATTERN_COLORS, 4);
  const syms = sample(rng, PATTERN_SYMBOLS, 3);
  const grid: SubgridCell[] = [];

  if (level <= 1) {
    // 2 renkli dama tahtası
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) grid.push({ color: cols[(r + c) % 2] });
    }
  } else if (level === 2) {
    // 3 renkli çapraz şerit
    const anti = rng() < 0.5;
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        const idx = anti ? (r - c + 6) % 3 : (r + c) % 3;
        grid.push({ color: cols[idx] });
      }
    }
  } else {
    // 4-yönlü simetrik desen (d4-5'te beyaz sembollü)
    const withSym = level >= 4;
    const base: SubgridCell[][] = [
      [
        { color: cols[0], ...(withSym ? { symbol: syms[0] } : {}) },
        { color: cols[1] },
      ],
      [
        { color: cols[2] },
        { color: cols[3], ...(withSym ? { symbol: syms[1] } : {}) },
      ],
    ];
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        const sr = Math.min(r, size - 1 - r);
        const sc = Math.min(c, size - 1 - c);
        grid.push({ ...base[sr][sc] });
      }
    }
  }

  const corners: readonly [number, number][] = [
    [0, 0],
    [0, 2],
    [2, 0],
    [2, 2],
  ];
  const [missingTop, missingLeft] = pick(rng, corners);

  const patchAt = (top: number, left: number): SubgridPatch => [
    grid[top * size + left],
    grid[top * size + left + 1],
    grid[(top + 1) * size + left],
    grid[(top + 1) * size + left + 1],
  ];

  const correct = patchAt(missingTop, missingLeft);
  const shown: (SubgridCell | null)[] = grid.map((cell, idx) => {
    const r = Math.floor(idx / size);
    const c = idx % size;
    if (r >= missingTop && r < missingTop + 2 && c >= missingLeft && c < missingLeft + 2) return null;
    return cell;
  });

  const placePatch = (p: SubgridPatch): SubgridCell[] =>
    shown.map((cell, idx) => {
      if (cell !== null) return cell;
      const r = Math.floor(idx / size) - missingTop;
      const c = (idx % size) - missingLeft;
      return p[r * 2 + c];
    });

  const cands: SubgridPatch[] = [
    [correct[1], correct[0], correct[3], correct[2]], // yatay ayna
    [correct[2], correct[3], correct[0], correct[1]], // dikey ayna
    [correct[2], correct[0], correct[3], correct[1]], // 90° döndürme
    [correct[1], correct[3], correct[0], correct[2]], // 270° döndürme
    [correct[3], correct[2], correct[1], correct[0]], // 180° döndürme
  ];

  for (let i = 0; i < 4; i++) {
    for (const color of cols) {
      if (color === correct[i].color) continue;
      const copy: SubgridPatch = [
        { ...correct[0] },
        { ...correct[1] },
        { ...correct[2] },
        { ...correct[3] },
      ];
      copy[i] = { ...copy[i], color };
      cands.push(copy);
    }
  }

  const distractors: SubgridPatch[] = [];
  const seen = new Set<string>([subPatchKey(correct)]);
  const tryAdd = (p: SubgridPatch) => {
    if (distractors.length >= 3) return;
    const k = subPatchKey(p);
    if (seen.has(k)) return;
    if (matchesPatternRule(size, placePatch(p))) return;
    seen.add(k);
    distractors.push(p);
  };
  shuffle(rng, cands).forEach(tryAdd);
  for (const c of cands) tryAdd(c);

  return assemble(
    rng,
    'complete',
    level,
    'Hangi parça desenli kareyi tamamlar?',
    { type: 'patternedSquare', size, cells: shown, missingTop, missingLeft },
    correct,
    distractors,
    (cells) => ({ type: 'subgridPatch', cells }),
    'patterned',
  );
}

// --- İki parçalı kare (two-pieces) ----------------------------------------
function canTileSquare(a: CompletePiece, b: CompletePiece, targetSize: number): boolean {
  if (a.cells.length + b.cells.length !== targetSize * targetSize) return false;
  if (a.rows > targetSize || a.cols > targetSize || b.rows > targetSize || b.cols > targetSize) return false;

  const aCoords = a.cells.map((idx) => [Math.floor(idx / a.cols), idx % a.cols] as const);
  const bCoords = b.cells.map((idx) => [Math.floor(idx / b.cols), idx % b.cols] as const);

  for (let ar = 0; ar <= targetSize - a.rows; ar++) {
    for (let ac = 0; ac <= targetSize - a.cols; ac++) {
      const used = new Uint8Array(targetSize * targetSize);
      for (const [r, c] of aCoords) used[(r + ar) * targetSize + (c + ac)] = 1;
      for (let br = 0; br <= targetSize - b.rows; br++) {
        for (let bc = 0; bc <= targetSize - b.cols; bc++) {
          let ok = true;
          for (const [r, c] of bCoords) {
            if (used[(r + br) * targetSize + (c + bc)] === 1) {
              ok = false;
              break;
            }
          }
          if (ok) return true;
        }
      }
    }
  }
  return false;
}

function generateTwoPiecesSquare(rng: Rng, level: number): Question {
  const targetSize = level <= 2 ? 3 : level <= 4 ? 4 : 5;
  const [c1, c2] = sample(rng, COLORS, 2);
  const minEmpty = targetSize === 3 ? 3 : targetSize === 4 ? 5 : 8;
  const maxEmpty = targetSize === 3 ? 4 : targetSize === 4 ? 7 : 11;
  const cfg: DifficultyConfig = {
    size: targetSize,
    minEmpty,
    maxEmpty,
    branchBias: level >= 3 ? 0.5 : 0,
    requireNonRect: level >= 2,
    preferShift: level >= 4,
  };

  let emptyCoords: Coord[] = [
    [0, 1],
    [0, 2],
    [1, 2],
  ];
  for (let tries = 0; tries < 150; tries++) {
    const cutout = carveCutout(rng, targetSize, randInt(rng, minEmpty, maxEmpty), cfg);
    if (cutout) {
      emptyCoords = cutout;
      break;
    }
  }

  const emptySet = new Set(emptyCoords.map(([r, c]) => r * targetSize + c));
  const filledCoords: Coord[] = [];
  for (let r = 0; r < targetSize; r++) {
    for (let c = 0; c < targetSize; c++) {
      if (!emptySet.has(r * targetSize + c)) filledCoords.push([r, c]);
    }
  }

  const stimPiece = normalizePiece(filledCoords, c1);
  const correct = normalizePiece(emptyCoords, c2);
  const rawDists = buildDistractors(rng, emptyCoords, targetSize, c2, level, cfg.preferShift);
  const distractors = rawDists.filter((d) => !canTileSquare(stimPiece, d, targetSize));

  // Yedek çeldirici (nadir durum / sabit RNG için)
  const seen = new Set<string>([
    `${correct.rows}x${correct.cols}:${correct.cells.join(',')}`,
    ...distractors.map((d) => `${d.rows}x${d.cols}:${d.cells.join(',')}`),
  ]);
  for (const extra of [...oneCellAdds(emptyCoords, targetSize), ...oneCellRemoves(emptyCoords)]) {
    if (distractors.length >= 3) break;
    const p = normalizePiece(extra, c2);
    const k = `${p.rows}x${p.cols}:${p.cells.join(',')}`;
    if (!seen.has(k) && !canTileSquare(stimPiece, p, targetSize)) {
      seen.add(k);
      distractors.push(p);
    }
  }

  return assemble(
    rng,
    'complete',
    level,
    'Bu parça hangi parçayla birleşince tam kare olur?',
    { type: 'twoPiecesSquare', piece: stimPiece, targetSize },
    correct,
    distractors,
    (piece) => ({ type: 'completePiece', piece }),
    'two-pieces',
  );
}
