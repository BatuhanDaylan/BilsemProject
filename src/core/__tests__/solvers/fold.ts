import type { FoldPaper, FoldStep, Stimulus } from '../../types';

export function foldChoiceVisualKey(paper: FoldPaper): string {
  return `foldPaper:${paper.size}:${[...paper.holes].sort((a, b) => a - b).join(',')}`;
}

function insideFoldKeepHalf(size: number, step: FoldStep, r: number, c: number): boolean {
  const half = size / 2;
  switch (step) {
    case 'leftToRight':
      return c >= half;
    case 'rightToLeft':
      return c < half;
    case 'topToBottom':
      return r >= half;
    case 'bottomToTop':
      return r < half;
    case 'diagMainToBL':
      return r > c;
    case 'diagMainToTR':
      return r < c;
    case 'diagAntiToBR':
      return r + c > size - 1;
    case 'diagAntiToTL':
      return r + c < size - 1;
  }
}

function reflectOverFold(size: number, step: FoldStep, r: number, c: number): readonly [number, number] {
  switch (step) {
    case 'leftToRight':
    case 'rightToLeft':
      return [r, size - 1 - c];
    case 'topToBottom':
    case 'bottomToTop':
      return [size - 1 - r, c];
    case 'diagMainToBL':
    case 'diagMainToTR':
      return [c, r];
    case 'diagAntiToBR':
    case 'diagAntiToTL':
      return [size - 1 - c, size - 1 - r];
  }
}

export function unfoldPaperHoles(size: number, folds: readonly FoldStep[], punches: readonly number[]): number[] | null {
  if (punches.length === 0) return null;
  let coords: [number, number][] = [];
  for (const idx of punches) {
    const r = Math.floor(idx / size);
    const c = idx % size;
    if (r < 0 || r >= size || c < 0 || c >= size) return null;
    if (!folds.every((step) => insideFoldKeepHalf(size, step, r, c))) return null;
    coords.push([r, c]);
  }

  for (let i = folds.length - 1; i >= 0; i--) {
    const step = folds[i];
    const next: [number, number][] = [...coords];
    for (const [r, c] of coords) {
      const [nr, nc] = reflectOverFold(size, step, r, c);
      next.push([nr, nc]);
    }
    coords = next;
  }

  return [...new Set(coords.map(([r, c]) => r * size + c))].sort((a, b) => a - b);
}

/** Bağımsız geometri çözücüsü: delikler katlama eksenlerinin tüm yansımalarını içermeli. */
export function foldFits(stimulus: Extract<Stimulus, { type: 'fold' }>, paper: FoldPaper): boolean {
  if (paper.size !== stimulus.size) return false;
  const expected = unfoldPaperHoles(stimulus.size, stimulus.folds, stimulus.punches);
  if (!expected) return false;
  const actual = [...new Set(paper.holes)].sort((a, b) => a - b);
  return actual.length === expected.length && actual.every((v, i) => v === expected[i]);
}

if (typeof test === 'function') {
  test('foldFits çözücüsü tek, çift dik ve çift çapraz katlamaları doğrular', () => {
    const singleV: Extract<Stimulus, { type: 'fold' }> = {
      type: 'fold',
      size: 4,
      folds: ['leftToRight'],
      punches: [2],
    };
    expect(foldFits(singleV, { size: 4, holes: [1, 2] })).toBe(true);
    expect(foldFits(singleV, { size: 4, holes: [2] })).toBe(false);

    const doubleOrtho: Extract<Stimulus, { type: 'fold' }> = {
      type: 'fold',
      size: 4,
      folds: ['leftToRight', 'topToBottom'],
      punches: [14],
    };
    expect(foldFits(doubleOrtho, { size: 4, holes: [1, 2, 13, 14] })).toBe(true);
    expect(foldFits(doubleOrtho, { size: 4, holes: [1, 14] })).toBe(false);

    const doubleDiag: Extract<Stimulus, { type: 'fold' }> = {
      type: 'fold',
      size: 4,
      folds: ['diagMainToBL', 'diagAntiToBR'],
      punches: [13],
    };
    expect(foldFits(doubleDiag, { size: 4, holes: [2, 7, 8, 13] })).toBe(true);
  });
}
