import type { CompletePiece, PuzzlePiece, PuzzlePoint, Stimulus, SubgridCell, SubgridPatch } from '../../types';

function normalizedCoordsKey(rows: number, cols: number, cells: readonly number[]): string {
  if (cells.length === 0) return '';
  const coords = cells.map((idx) => [Math.floor(idx / cols), idx % cols] as const);
  const minR = Math.min(...coords.map(([r]) => r));
  const minC = Math.min(...coords.map(([, c]) => c));
  return coords
    .map(([r, c]) => `${r - minR},${c - minC}`)
    .sort()
    .join(';');
}

export function completeChoiceVisualKey(piece: CompletePiece): string {
  return `completePiece:${piece.color}:${normalizedCoordsKey(piece.rows, piece.cols, piece.cells)}`;
}

/** Bağımsız çözücü: parça aynı renkte ve ızgaradaki boş hücrelerin konum-normalize haline eşitse doğrudur. */
export function completeFits(stimulus: Extract<Stimulus, { type: 'complete' }>, piece: CompletePiece): boolean {
  if (piece.color !== stimulus.color) return false;
  const filledSet = new Set(stimulus.filled);
  const emptyIndices: number[] = [];
  for (let i = 0; i < stimulus.size * stimulus.size; i++) {
    if (!filledSet.has(i)) emptyIndices.push(i);
  }
  if (emptyIndices.length !== piece.cells.length) return false;
  return (
    normalizedCoordsKey(stimulus.size, stimulus.size, emptyIndices) ===
    normalizedCoordsKey(piece.rows, piece.cols, piece.cells)
  );
}

function normPolyKey(pts: readonly PuzzlePoint[]): string {
  const minX = Math.min(...pts.map(([x]) => x));
  const minY = Math.min(...pts.map(([, y]) => y));
  return pts.map(([x, y]) => `${Math.round(x - minX)},${Math.round(y - minY)}`).join(';');
}

export function jigsawSquareFits(
  stimulus: Extract<Stimulus, { type: 'jigsawSquare' }>,
  piece: PuzzlePiece,
): boolean {
  if (piece.color !== stimulus.color) return false;
  const expected: PuzzlePoint[] =
    stimulus.side === 'left'
      ? [[90, 10], [90, 90], ...[...stimulus.cut].reverse()]
      : [...stimulus.cut, [90, 90], [10, 90]];
  return normPolyKey(expected) === normPolyKey(piece.points);
}

export function patternedSquareFits(
  stimulus: Extract<Stimulus, { type: 'patternedSquare' }>,
  patch: SubgridPatch,
): boolean {
  const { size, cells, missingTop, missingLeft } = stimulus;
  const full: SubgridCell[] = cells.map((cell, idx) => {
    if (cell !== null) return cell;
    const r = Math.floor(idx / size) - missingTop;
    const c = (idx % size) - missingLeft;
    return patch[r * 2 + c];
  });
  const keys = full.map((c) => `${c.color}:${c.symbol ?? ''}`);
  const at = (r: number, c: number) => keys[r * size + c];

  let sym4 = true;
  for (let r = 0; r < size && sym4; r++) {
    for (let c = 0; c < size && sym4; c++) {
      if (at(r, c) !== at(r, size - 1 - c) || at(r, c) !== at(size - 1 - r, c)) sym4 = false;
    }
  }
  if (sym4) return true;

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
    if (check((r, c) => r + c) || check((r, c) => r - c) || check((r) => r) || check((_, c) => c)) return true;
  }
  return false;
}

export function twoPiecesSquareFits(
  stimulus: Extract<Stimulus, { type: 'twoPiecesSquare' }>,
  piece: CompletePiece,
): boolean {
  const { piece: a, targetSize: n } = stimulus;
  if (a.cells.length + piece.cells.length !== n * n) return false;
  if (a.rows > n || a.cols > n || piece.rows > n || piece.cols > n) return false;
  const aCoords = a.cells.map((idx) => [Math.floor(idx / a.cols), idx % a.cols] as const);
  const bCoords = piece.cells.map((idx) => [Math.floor(idx / piece.cols), idx % piece.cols] as const);

  for (let ar = 0; ar <= n - a.rows; ar++) {
    for (let ac = 0; ac <= n - a.cols; ac++) {
      const used = new Uint8Array(n * n);
      for (const [r, c] of aCoords) used[(r + ar) * n + (c + ac)] = 1;
      for (let br = 0; br <= n - piece.rows; br++) {
        for (let bc = 0; bc <= n - piece.cols; bc++) {
          let ok = true;
          for (const [r, c] of bCoords) {
            if (used[(r + br) * n + (c + bc)] === 1) {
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

if (typeof test === 'function') {
  test('completeFits: kaydırılmış boşluk eşleşir, farklı renk veya şekil reddedilir', () => {
    const stim: Extract<Stimulus, { type: 'complete' }> = {
      type: 'complete',
      size: 3,
      filled: [0, 2, 3, 4, 5, 6, 7, 8],
      color: 'blue',
    };
    expect(completeFits(stim, { rows: 1, cols: 1, cells: [0], color: 'blue' })).toBe(true);
    expect(completeFits(stim, { rows: 1, cols: 1, cells: [0], color: 'red' })).toBe(false);
    expect(completeFits(stim, { rows: 1, cols: 2, cells: [0, 1], color: 'blue' })).toBe(false);
  });
}
