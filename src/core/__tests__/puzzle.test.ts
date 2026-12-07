import { generatePuzzle } from '../gen/puzzle';
import { mulberry32 } from '../random';
import { hasDiagonalEdge, puzzleChoiceVisualKey, puzzleFits, puzzlePolygonKey } from './solvers/puzzle';

describe('puzzle (Yapboz) üreteci', () => {
  test.each([1, 2, 3, 4, 5])('zorluk %i: 200 tohumda tek doğru cevap ve eş parçasız 4 seçenek', (d) => {
    for (let seed = 1; seed <= 200; seed++) {
      const q = generatePuzzle(mulberry32(seed), d);
      expect(q.skill).toBe('puzzle');
      expect(q.difficulty).toBe(d);
      expect(q.prompt).toBe('İşaretli yere hangi parça gelir?');
      expect(q.stimulus.type).toBe('puzzle');
      if (q.stimulus.type !== 'puzzle') continue;

      const { regions, targetIndex } = q.stimulus;
      expect(regions.length).toBeGreaterThanOrEqual(3);
      expect(regions.length).toBeLessThanOrEqual(6);
      expect(targetIndex).toBeGreaterThanOrEqual(0);
      expect(targetIndex).toBeLessThan(regions.length);

      expect(q.options).toHaveLength(4);
      const pieces = q.options.map((o) => {
        if (o.type !== 'puzzlePiece') throw new Error('puzzle seçeneği puzzlePiece olmalı');
        return o.piece;
      });
      // Renkten bağımsız olarak 4 seçeneğin de normalize poligonu benzersiz olmalı.
      expect(new Set(pieces.map(puzzleChoiceVisualKey)).size).toBe(4);

      const stim = q.stimulus;
      const fitting = pieces.map((p, i) => (puzzleFits(stim, p) ? i : -1)).filter((i) => i >= 0);
      expect(fitting).toEqual([q.answerIndex]);

      // Çeldiriciler hem diğer bölgelerden parça hem de hedefle aynı değil ama benzer köşe oynatılmış parça içerir.
      const regionKeys = new Set(regions.map(puzzlePolygonKey));
      const distractorKeys = pieces
        .filter((_, i) => i !== q.answerIndex)
        .map((p) => puzzlePolygonKey(p.points));
      expect(distractorKeys.some((k) => regionKeys.has(k))).toBe(true);
      expect(distractorKeys.some((k) => !regionKeys.has(k))).toBe(true);
    }
  });

  test('zorlukla parça sayısı ve kesim açısı karmaşıklığı artar', () => {
    for (let seed = 1; seed <= 80; seed++) {
      const q1 = generatePuzzle(mulberry32(seed), 1);
      const q2 = generatePuzzle(mulberry32(seed), 2);
      const q4 = generatePuzzle(mulberry32(seed), 4);
      const q5 = generatePuzzle(mulberry32(seed), 5);
      if (
        q1.stimulus.type !== 'puzzle' ||
        q2.stimulus.type !== 'puzzle' ||
        q4.stimulus.type !== 'puzzle' ||
        q5.stimulus.type !== 'puzzle'
      ) {
        continue;
      }
      expect(q1.stimulus.regions).toHaveLength(3);
      expect(q2.stimulus.regions).toHaveLength(4);
      expect(q4.stimulus.regions).toHaveLength(5);
      expect(q5.stimulus.regions).toHaveLength(6);

      expect(hasDiagonalEdge(q1.stimulus.regions)).toBe(false);
      expect(hasDiagonalEdge(q2.stimulus.regions)).toBe(false);
      expect(hasDiagonalEdge(q4.stimulus.regions)).toBe(true);
      expect(hasDiagonalEdge(q5.stimulus.regions)).toBe(true);
    }
  });

  test('aynı tohum aynı soruyu üretir ve sabit RNG ile sonlanır', () => {
    expect(generatePuzzle(mulberry32(31), 5)).toEqual(generatePuzzle(mulberry32(31), 5));
    for (const val of [0, 0.1, 0.5, 0.99]) {
      const stuck = () => val;
      for (const d of [1, 2, 3, 4, 5]) {
        const q = generatePuzzle(stuck, d);
        expect(q.options).toHaveLength(4);
        if (q.stimulus.type !== 'puzzle') throw new Error('puzzle bekleniyordu');
        const stim = q.stimulus;
        const fitting = q.options
          .map((o, i) => (o.type === 'puzzlePiece' && puzzleFits(stim, o.piece) ? i : -1))
          .filter((i) => i >= 0);
        expect(fitting).toEqual([q.answerIndex]);
      }
    }
  });
});
