import { generateQuestion } from '../generators';
import { mulberry32 } from '../random';
import { pathChoiceVisualKey, pathFits, pathRouteFits, pathTurnsFits, tracePathEnd } from './solvers/path';

const EXPECTED_GRID_SIZE: Record<number, number> = { 1: 3, 2: 3, 3: 4, 4: 5, 5: 5 };

describe('path (Yön Takibi) üreteci', () => {
  test('200 tohum × zorluk 1-5: bağımsız çözücüyle tek doğru cevap, benzersiz seçenekler ve artan zorluk', () => {
    const modeCounts: Record<number, { arrows: number; repeat: number; reverse: number; route: number; turns: number }> = {
      1: { arrows: 0, repeat: 0, reverse: 0, route: 0, turns: 0 },
      2: { arrows: 0, repeat: 0, reverse: 0, route: 0, turns: 0 },
      3: { arrows: 0, repeat: 0, reverse: 0, route: 0, turns: 0 },
      4: { arrows: 0, repeat: 0, reverse: 0, route: 0, turns: 0 },
      5: { arrows: 0, repeat: 0, reverse: 0, route: 0, turns: 0 },
    };
    const avgRepeatTotal: Record<number, number> = { 3: 0, 4: 0, 5: 0 };
    const markersSeen = new Set<string>();

    for (let seed = 1; seed <= 200; seed++) {
      for (const d of [1, 2, 3, 4, 5]) {
        const q = generateQuestion(mulberry32(seed), 'path', d);
        expect(q.skill).toBe('path');
        expect(q.difficulty).toBe(d);
        expect(['path', 'pathRoute', 'pathTurns']).toContain(q.stimulus.type);
        expect(q.options).toHaveLength(4);

        if (q.stimulus.type === 'pathRoute') {
          modeCounts[d].route++;
          const stim = q.stimulus;
          const fitting = q.options
            .map((o, i) => (o.type === 'figures' && pathRouteFits(stim, o.figures) ? i : -1))
            .filter((i) => i >= 0);
          expect(fitting).toEqual([q.answerIndex]);
          continue;
        }
        if (q.stimulus.type === 'pathTurns') {
          modeCounts[d].turns++;
          const stim = q.stimulus;
          const fitting = q.options
            .map((o, i) => (o.type === 'pathCell' && pathTurnsFits(stim, o) ? i : -1))
            .filter((i) => i >= 0);
          expect(fitting).toEqual([q.answerIndex]);
          continue;
        }

        if (q.stimulus.type !== 'path') continue;
        const stim = q.stimulus;
        markersSeen.add(stim.marker);
        modeCounts[d][stim.mode]++;

        if (stim.mode === 'reverse') {
          expect(q.variant).toBe('reverse-route');
        } else {
          expect(stim.size).toBe(EXPECTED_GRID_SIZE[d]);
          expect(q.variant).toBe(stim.mode);
          const end = tracePathEnd(stim.size, stim.start, stim.steps);
          expect(end).not.toBeNull();
          expect(end).not.toBe(stim.start);

          if (stim.mode === 'arrows') {
            expect(stim.steps).toHaveLength(d + 1);
            expect(stim.steps.every((s) => s.count === 1)).toBe(true);
          } else {
            expect(d).toBeGreaterThanOrEqual(3);
            expect(stim.steps.some((s) => s.count >= 2)).toBe(true);
            avgRepeatTotal[d] += stim.steps.reduce((sum, s) => sum + s.count, 0);
          }
        }

        const visualKeys = q.options.map((o) => {
          if (o.type !== 'pathCell') throw new Error('path seçeneği pathCell olmalı');
          expect(o.size).toBe(stim.size);
          expect(o.cell).toBeGreaterThanOrEqual(0);
          expect(o.cell).toBeLessThan(stim.size * stim.size);
          return pathChoiceVisualKey(o);
        });
        expect(new Set(visualKeys).size).toBe(4);

        const fitting = q.options
          .map((o, i) => (o.type === 'pathCell' && pathFits(stim, o) ? i : -1))
          .filter((i) => i >= 0);
        expect(fitting).toEqual([q.answerIndex]);
      }
    }

    expect(markersSeen.has('circle')).toBe(true);
    expect(markersSeen.has('star')).toBe(true);

    expect(modeCounts[1].repeat).toBe(0);
    expect(modeCounts[2].repeat).toBe(0);
    for (const d of [3, 4, 5]) {
      expect(modeCounts[d].arrows).toBeGreaterThan(0);
      expect(modeCounts[d].repeat).toBeGreaterThan(0);
      expect(modeCounts[d].reverse).toBeGreaterThan(0);
      expect(modeCounts[d].route).toBeGreaterThan(0);
      expect(modeCounts[d].turns).toBeGreaterThan(0);
      avgRepeatTotal[d] /= modeCounts[d].repeat;
    }
    expect(avgRepeatTotal[4]).toBeGreaterThan(avgRepeatTotal[3]);
    expect(avgRepeatTotal[5]).toBeGreaterThan(avgRepeatTotal[4]);
  });

  test('sabit RNG ile de sonlanır ve geçerli soru üretir', () => {
    for (const val of [0, 0.1, 0.5, 0.99]) {
      const stuck = () => val;
      for (const d of [1, 2, 3, 4, 5]) {
        const q = generateQuestion(stuck, 'path', d);
        expect(q.skill).toBe('path');
        expect(['path', 'pathRoute', 'pathTurns']).toContain(q.stimulus.type);
        expect(q.options).toHaveLength(4);
        if (q.stimulus.type === 'path') {
          if (q.stimulus.type !== 'path') continue;
        const stim = q.stimulus;
          const visualKeys = q.options.map((o) => {
            if (o.type !== 'pathCell') throw new Error('path seçeneği pathCell olmalı');
            return pathChoiceVisualKey(o);
          });
          expect(new Set(visualKeys).size).toBe(4);
          const fitting = q.options
            .map((o, i) => (o.type === 'pathCell' && pathFits(stim, o) ? i : -1))
            .filter((i) => i >= 0);
          expect(fitting).toEqual([q.answerIndex]);
        }
      }
    }
  });
});
