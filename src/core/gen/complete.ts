import { assemble } from '../generators';
import { pick, randInt, shuffle } from '../random';
import type { ColorKey, CompletePiece, Question, Rng } from '../types';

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
