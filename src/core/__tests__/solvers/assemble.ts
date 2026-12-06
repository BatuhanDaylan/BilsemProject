import type { AssembleGrid, ColorKey } from '../../types';

export function assembleChoiceKey(grid: AssembleGrid): string {
  return `assembleGrid:${grid.size}:${grid.cells.map((c) => c ?? '_').join(',')}`;
}

export function splitQuadrants(grid: AssembleGrid): AssembleGrid[] {
  if (grid.size < 2 || grid.size % 2 !== 0) {
    throw new Error(`Geçersiz assemble seçeneği boyutu: ${grid.size}`);
  }
  const half = grid.size / 2;
  const quadrants: AssembleGrid[] = [];
  for (let qr = 0; qr < 2; qr++) {
    for (let qc = 0; qc < 2; qc++) {
      const cells: (ColorKey | null)[] = [];
      for (let r = 0; r < half; r++) {
        for (let c = 0; c < half; c++) {
          cells.push(grid.cells[(qr * half + r) * grid.size + (qc * half + c)]);
        }
      }
      quadrants.push({ size: half, cells });
    }
  }
  return quadrants;
}

function rotate90CW(grid: AssembleGrid): AssembleGrid {
  const n = grid.size;
  const cells: (ColorKey | null)[] = new Array(n * n);
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      cells[r * n + c] = grid.cells[(n - 1 - c) * n + r];
    }
  }
  return { size: n, cells };
}

function pieceCanonicalKey(piece: AssembleGrid, allowRotation: boolean): string {
  const serialize = (g: AssembleGrid) => g.cells.map((c) => c ?? '_').join(',');
  let cur = piece;
  let best = serialize(cur);
  if (!allowRotation) return best;
  for (let i = 1; i < 4; i++) {
    cur = rotate90CW(cur);
    const k = serialize(cur);
    if (k < best) best = k;
  }
  return best;
}

/** Seçeneği 4 çeyreğe böler ve verilen parçalarla (gerekirse döndürerek) çoklu küme eşleşmesi yapar. */
export function assembleFits(pieces: AssembleGrid[], allowRotation: boolean, option: AssembleGrid): boolean {
  if (pieces.length !== 4 || option.size < 2 || option.size % 2 !== 0) return false;
  const half = option.size / 2;
  if (!pieces.every((p) => p.size === half && p.cells.length === half * half)) return false;

  const optionQuads = splitQuadrants(option);
  const left = pieces.map((p) => pieceCanonicalKey(p, allowRotation)).sort();
  const right = optionQuads.map((q) => pieceCanonicalKey(q, allowRotation)).sort();
  return left.every((k, i) => k === right[i]);
}

test('assembleFits çözücüsü permütasyon ve döndürmeyi doğrular', () => {
  const q0: AssembleGrid = { size: 2, cells: ['red', 'blue', null, 'green'] };
  const q1: AssembleGrid = { size: 2, cells: ['orange', null, 'purple', 'red'] };
  const q2: AssembleGrid = { size: 2, cells: ['blue', 'green', 'red', null] };
  const q3: AssembleGrid = { size: 2, cells: ['purple', 'orange', null, 'blue'] };
  const full: AssembleGrid = {
    size: 4,
    cells: [
      'red', 'blue', 'orange', null,
      null, 'green', 'purple', 'red',
      'blue', 'green', 'purple', 'orange',
      'red', null, null, 'blue',
    ],
  };
  expect(assembleFits([q2, q0, q3, q1], false, full)).toBe(true);
  const rotatedQ0 = rotate90CW(q0);
  expect(assembleFits([q2, rotatedQ0, q3, q1], false, full)).toBe(false);
  expect(assembleFits([q2, rotatedQ0, q3, q1], true, full)).toBe(true);
});
