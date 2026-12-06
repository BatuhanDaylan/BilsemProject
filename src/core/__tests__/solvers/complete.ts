import type { CompletePiece, Stimulus } from '../../types';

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
