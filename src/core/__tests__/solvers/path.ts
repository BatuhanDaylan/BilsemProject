import type { Choice, PathDir, PathStep, Stimulus } from '../../types';

const DELTA: Record<PathDir, readonly [number, number]> = {
  up: [-1, 0],
  right: [0, 1],
  down: [1, 0],
  left: [0, -1],
};

/** Bağımsız çözücü: kodu başlangıçtan adım adım uygular; ızgara dışına çıkarsa null döner. */
export function tracePathEnd(size: number, start: number, steps: readonly PathStep[]): number | null {
  if (!Number.isInteger(size) || size < 2) return null;
  if (!Number.isInteger(start) || start < 0 || start >= size * size) return null;
  if (steps.length === 0) return null;

  let r = Math.floor(start / size);
  let c = start % size;
  for (const step of steps) {
    if (!Number.isInteger(step.count) || step.count < 1) return null;
    const [dr, dc] = DELTA[step.dir];
    for (let k = 0; k < step.count; k++) {
      r += dr;
      c += dc;
      if (r < 0 || r >= size || c < 0 || c >= size) return null;
    }
  }
  return r * size + c;
}

export function pathFits(
  stimulus: Extract<Stimulus, { type: 'path' }>,
  choice: Extract<Choice, { type: 'pathCell' }>,
): boolean {
  if (
    choice.size !== stimulus.size ||
    choice.marker !== stimulus.marker ||
    choice.color !== stimulus.color
  ) {
    return false;
  }
  const end = tracePathEnd(stimulus.size, stimulus.start, stimulus.steps);
  return end !== null && choice.cell === end;
}

export function pathChoiceVisualKey(choice: Extract<Choice, { type: 'pathCell' }>): string {
  return `pathCell:${choice.size}:${choice.cell}:${choice.marker}:${choice.color}`;
}

if (typeof test === 'function') {
  test('pathFits: adım adım izler ve ızgara dışına çıkan yolu reddeder', () => {
    const stim: Extract<Stimulus, { type: 'path' }> = {
      type: 'path',
      size: 4,
      start: 5, // (1, 1)
      steps: [
        { dir: 'right', count: 2 }, // (1, 3)
        { dir: 'down', count: 2 }, // (3, 3)
        { dir: 'left', count: 1 }, // (3, 2) = 14
      ],
      mode: 'repeat',
      marker: 'star',
      color: 'blue',
    };
    expect(tracePathEnd(stim.size, stim.start, stim.steps)).toBe(14);
    expect(pathFits(stim, { type: 'pathCell', size: 4, cell: 14, marker: 'star', color: 'blue' })).toBe(true);
    expect(pathFits(stim, { type: 'pathCell', size: 4, cell: 15, marker: 'star', color: 'blue' })).toBe(false);

    // Ara adımda dışarı çıkıp geri dönen yol da reddedilmeli.
    const oob: Extract<Stimulus, { type: 'path' }> = {
      ...stim,
      start: 0,
      steps: [
        { dir: 'left', count: 1 },
        { dir: 'right', count: 1 },
      ],
    };
    expect(tracePathEnd(oob.size, oob.start, oob.steps)).toBeNull();
    expect(pathFits(oob, { type: 'pathCell', size: 4, cell: 0, marker: 'star', color: 'blue' })).toBe(false);
  });
}
