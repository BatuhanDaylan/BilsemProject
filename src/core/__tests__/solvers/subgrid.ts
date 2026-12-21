import type { Figure, Stimulus, SubgridCell, SubgridPatch } from '../../types';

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

const figKey = (f: Figure) => `${f.shape}:${f.color}:${f.rotation}`;

export function subgridCountSeqFits(
  stimulus: Extract<Stimulus, { type: 'subgridCountSeq' }>,
  value: number,
): boolean {
  const { target, items, perRow } = stimulus;
  const tKeys = target.map(figKey);
  const rows = Math.floor(items.length / perRow);
  let rowCount = 0;
  for (let r = 0; r < rows; r++) {
    const start = r * perRow;
    for (let c = 0; c <= perRow - target.length; c++) {
      if (tKeys.every((tk, k) => figKey(items[start + c + k]) === tk)) rowCount++;
    }
  }
  let flatCount = 0;
  for (let i = 0; i <= items.length - target.length; i++) {
    if (tKeys.every((tk, k) => figKey(items[i + k]) === tk)) flatCount++;
  }
  return rowCount === flatCount && rowCount === value;
}

export function subgridSameSeqFits(
  stimulus: Extract<Stimulus, { type: 'subgridSameSeq' }>,
  figures: Figure[],
): boolean {
  if (figures.length !== stimulus.items.length) return false;
  return stimulus.items.every((f, i) => figKey(f) === figKey(figures[i]));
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
