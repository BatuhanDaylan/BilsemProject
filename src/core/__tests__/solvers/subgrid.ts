import type { Stimulus, SubgridCell, SubgridPatch } from '../../types';

const cellKey = (c: SubgridCell) => `${c.color}:${c.symbol ?? ''}`;

export function subgridChoiceVisualKey(cells: SubgridPatch): string {
  return `subgridPatch:${cells.map(cellKey).join('|')}`;
}

/** Bağımsız çözücü: parça, büyük ızgaradaki hiçbir örtüşen 2×2 pencereyle eşleşmiyorsa doğrudur. */
export function subgridFits(stimulus: Extract<Stimulus, { type: 'subgrid' }>, patch: SubgridPatch): boolean {
  const { size, cells } = stimulus;
  if (size < 2 || cells.length !== size * size) return false;
  const target = patch.map(cellKey).join('|');
  for (let r = 0; r <= size - 2; r++) {
    for (let c = 0; c <= size - 2; c++) {
      const w = [
        cells[r * size + c],
        cells[r * size + c + 1],
        cells[(r + 1) * size + c],
        cells[(r + 1) * size + c + 1],
      ];
      if (w.map(cellKey).join('|') === target) return false;
    }
  }
  return true;
}

if (typeof test === 'function') {
  test('subgridFits: mevcut pencereyi reddeder, olmayan parçayı kabul eder', () => {
    const stim: Extract<Stimulus, { type: 'subgrid' }> = {
      type: 'subgrid',
      size: 2,
      cells: [{ color: 'red' }, { color: 'blue' }, { color: 'green' }, { color: 'orange' }],
    };
    expect(subgridFits(stim, [{ color: 'red' }, { color: 'blue' }, { color: 'green' }, { color: 'orange' }])).toBe(
      false,
    );
    expect(subgridFits(stim, [{ color: 'red' }, { color: 'blue' }, { color: 'green' }, { color: 'purple' }])).toBe(
      true,
    );
  });
}
