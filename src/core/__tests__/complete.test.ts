import { generateComplete } from '../gen/complete';
import { mulberry32 } from '../random';
import { completeChoiceVisualKey, completeFits } from './solvers/complete';

function isConnected(cells: readonly [number, number][]): boolean {
  if (cells.length === 0) return false;
  const set = new Set(cells.map(([r, c]) => `${r},${c}`));
  const visited = new Set<string>([`${cells[0][0]},${cells[0][1]}`]);
  const queue = [cells[0]];
  for (let i = 0; i < queue.length; i++) {
    const [r, c] = queue[i];
    for (const [nr, nc] of [
      [r - 1, c],
      [r + 1, c],
      [r, c - 1],
      [r, c + 1],
    ] as const) {
      const k = `${nr},${nc}`;
      if (set.has(k) && !visited.has(k)) {
        visited.add(k);
        queue.push([nr, nc]);
      }
    }
  }
  return visited.size === set.size;
}

describe('complete (Kareyi Tamamla) üreteci', () => {
  test.each([1, 2, 3, 4, 5])('zorluk %i: 200 tohumda tek doğru cevap ve topolojik kurallar', (d) => {
    const expectedSize = [4, 5, 5, 6, 7][d - 1];
    let classic = 0;

    for (let seed = 1; seed <= 200; seed++) {
      const q = generateComplete(mulberry32(seed), d);
      expect(q.skill).toBe('complete');
      expect(q.difficulty).toBe(d);
      // Bu dosya klasik tipi denetler; yeni tipler generators.test.ts'teki bağımsız çözücüyle denetlenir.
      if (q.variant !== 'missing-piece') continue;
      classic++;
      if (q.stimulus.type !== 'complete') throw new Error('complete bekleniyordu');
      const stim = q.stimulus;

      const { size, filled, color } = stim;
      expect(size).toBe(expectedSize);
      expect(q.options).toHaveLength(4);

      const filledSet = new Set(filled);
      const filledCoords: [number, number][] = [];
      const emptyCoords: [number, number][] = [];
      for (let i = 0; i < size * size; i++) {
        const coord: [number, number] = [Math.floor(i / size), i % size];
        if (filledSet.has(i)) filledCoords.push(coord);
        else emptyCoords.push(coord);
      }

      // Boşluk bağlantılı ve en az 1 kenara değer; dolu bölge bağlantılı ve 4 kenara değer.
      expect(isConnected(emptyCoords)).toBe(true);
      expect(emptyCoords.some(([r, c]) => r === 0 || r === size - 1 || c === 0 || c === size - 1)).toBe(true);
      expect(isConnected(filledCoords)).toBe(true);
      expect(filledCoords.some(([r]) => r === 0)).toBe(true);
      expect(filledCoords.some(([r]) => r === size - 1)).toBe(true);
      expect(filledCoords.some(([, c]) => c === 0)).toBe(true);
      expect(filledCoords.some(([, c]) => c === size - 1)).toBe(true);

      const pieces = q.options.map((o) => {
        if (o.type !== 'completePiece') throw new Error('completePiece seçeneği bekleniyordu');
        expect(o.piece.color).toBe(color);
        const coords = o.piece.cells.map((idx) => [Math.floor(idx / o.piece.cols), idx % o.piece.cols] as [number, number]);
        expect(isConnected(coords)).toBe(true);
        return o.piece;
      });

      expect(new Set(pieces.map(completeChoiceVisualKey)).size).toBe(4);
      const fitting = pieces.map((p, i) => (completeFits(stim, p) ? i : -1)).filter((i) => i >= 0);
      expect(fitting).toEqual([q.answerIndex]);
    }
    expect(classic).toBeGreaterThan(30);
  });

  test('sabit RNG ile sonlanır ve geçerli soru üretir', () => {
    for (const val of [0.75, 0.9, 0.99]) {
      const stuck = () => val;
      for (const d of [1, 2, 3, 4, 5]) {
        const q = generateComplete(stuck, d);
        expect(q.skill).toBe('complete');
        expect(q.options).toHaveLength(4);
        if (q.stimulus.type !== 'complete') throw new Error('complete bekleniyordu');
        const stim = q.stimulus;
        const pieces = q.options.map((o) => {
          if (o.type !== 'completePiece') throw new Error('completePiece bekleniyordu');
          return o.piece;
        });
        expect(new Set(pieces.map(completeChoiceVisualKey)).size).toBe(4);
        const fitting = pieces.map((p, i) => (completeFits(stim, p) ? i : -1)).filter((i) => i >= 0);
        expect(fitting).toEqual([q.answerIndex]);
      }
    }
  });
});
