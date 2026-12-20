import type { FoldPaper, FoldStep, Stimulus } from '../../types';

export function foldChoiceVisualKey(paper: FoldPaper): string {
  const holes = [...paper.holes].sort((a, b) => a - b).join(',');
  const cuts = paper.cuts ? [...paper.cuts].sort((a, b) => a - b).join(',') : '';
  return `foldPaper:${paper.size}:${holes}:${cuts}:${paper.activeFold ?? ''}`;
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
  if (paper.size !== stimulus.size || paper.cuts || paper.activeFold) return false;
  const expected = unfoldPaperHoles(stimulus.size, stimulus.folds, stimulus.punches);
  if (!expected) return false;
  const actual = [...new Set(paper.holes)].sort((a, b) => a - b);
  return actual.length === expected.length && actual.every((v, i) => v === expected[i]);
}

export function foldHoleCountFits(stimulus: Extract<Stimulus, { type: 'fold' }>, count: number): boolean {
  const expected = unfoldPaperHoles(stimulus.size, stimulus.folds, stimulus.punches);
  return expected !== null && expected.length === count;
}

export function foldCutFits(stimulus: Extract<Stimulus, { type: 'foldCut' }>, paper: FoldPaper): boolean {
  if (paper.size !== stimulus.size || !paper.cuts || paper.holes.length > 0 || paper.activeFold) return false;
  const expected = unfoldPaperHoles(stimulus.size, stimulus.folds, stimulus.cuts);
  if (!expected) return false;
  const actual = [...new Set(paper.cuts)].sort((a, b) => a - b);
  return actual.length === expected.length && actual.every((v, i) => v === expected[i]);
}

export function foldTransparentFits(
  stimulus: Extract<Stimulus, { type: 'foldTransparent' }>,
  paper: FoldPaper,
): boolean {
  if (paper.size !== stimulus.size || paper.activeFold !== stimulus.fold || paper.cuts) return false;
  const expected = new Set<number>();
  for (const idx of stimulus.lit) {
    const r = Math.floor(idx / stimulus.size);
    const c = idx % stimulus.size;
    if (insideFoldKeepHalf(stimulus.size, stimulus.fold, r, c)) {
      expected.add(idx);
    } else {
      const [nr, nc] = reflectOverFold(stimulus.size, stimulus.fold, r, c);
      expected.add(nr * stimulus.size + nc);
    }
  }
  const expArr = [...expected].sort((a, b) => a - b);
  const actual = [...new Set(paper.holes)].sort((a, b) => a - b);
  return actual.length === expArr.length && actual.every((v, i) => v === expArr[i]);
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
