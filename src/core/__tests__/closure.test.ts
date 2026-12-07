import { generateClosure } from '../gen/closure';
import { mulberry32 } from '../random';
import {
  CLOSURE_ATTRS,
  closureChoiceVisualKey,
  closureFits,
  closureOcclusionRatio,
  regionForAttr,
  visibleRatio,
} from './solvers/closure';

describe('closure (Görsel Tamamlama) üreteci', () => {
  test.each([1, 2, 3, 4, 5])('zorluk %i: 200 tohumda tek doğru cevap ve örtülü bölgede fark yok', (d) => {
    for (let seed = 1; seed <= 200; seed++) {
      const q = generateClosure(mulberry32(seed), d);
      expect(q.skill).toBe('closure');
      expect(q.difficulty).toBe(d);
      expect(q.prompt).toBe('Üstü örtülen resim hangisi?');
      expect(q.stimulus.type).toBe('closure');
      if (q.stimulus.type !== 'closure') continue;

      expect(q.options).toHaveLength(4);
      const figures = q.options.map((o) => {
        if (o.type !== 'closureFigure') throw new Error('closure seçeneği closureFigure olmalı');
        return o.figure;
      });
      expect(new Set(figures.map(closureChoiceVisualKey)).size).toBe(4);

      const stim = q.stimulus;
      const fitting = figures.map((f, i) => (closureFits(stim, f) ? i : -1)).filter((i) => i >= 0);
      expect(fitting).toEqual([q.answerIndex]);

      // Örtme oranı %25..%55 aralığında ve tüm öznitelikler ya tam gizli ya açıkça görünür olmalı.
      const ratio = closureOcclusionRatio(stim.masks);
      expect(ratio).toBeGreaterThanOrEqual(0.245);
      expect(ratio).toBeLessThanOrEqual(0.555);

      const hiddenAttrs = CLOSURE_ATTRS.filter((attr) => {
        const vr = visibleRatio(regionForAttr(stim.figure.theme, attr), stim.masks);
        if (attr === 'color') {
          expect(vr).toBeGreaterThanOrEqual(0.35);
          return false;
        }
        expect(vr === 0 || vr >= 0.75).toBe(true);
        return vr === 0;
      });

      // Her çeldirici: görünür bölgede en az 1 öznitelikte çelişir, örtülü bölgede hedefle birebir aynıdır.
      figures.forEach((fig, idx) => {
        if (idx === q.answerIndex) return;
        expect(fig.theme).toBe(stim.figure.theme);
        for (const hAttr of hiddenAttrs) {
          expect(fig[hAttr]).toBe(stim.figure[hAttr]);
        }
      });
    }
  });

  test('zorlukla örtme oranı, paylaşılan öznitelik sayısı ve temalar artar/çeşitlenir', () => {
    const meanOcc: Record<number, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    const meanShared: Record<number, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    const themes = new Set<string>();
    const N = 200;

    for (let seed = 1; seed <= N; seed++) {
      for (const d of [1, 2, 3, 4, 5]) {
        const q = generateClosure(mulberry32(seed), d);
        if (q.stimulus.type !== 'closure') continue;
        const stim = q.stimulus;
        themes.add(stim.figure.theme);
        meanOcc[d] += closureOcclusionRatio(stim.masks);

        const visibleAttrs = CLOSURE_ATTRS.filter(
          (a) => visibleRatio(regionForAttr(stim.figure.theme, a), stim.masks) > 0.05,
        );
        const distractors = q.options
          .filter((_, i) => i !== q.answerIndex)
          .map((o) => (o.type === 'closureFigure' ? o.figure : null)!);

        if (d === 5) {
          for (const dist of distractors) expect(dist.color).toBe(stim.figure.color);
        }

        const sharedRatio =
          distractors.reduce(
            (acc, dist) =>
              acc + visibleAttrs.filter((a) => dist[a] === stim.figure[a]).length / visibleAttrs.length,
            0,
          ) / distractors.length;
        meanShared[d] += sharedRatio;
      }
    }

    expect(themes).toEqual(new Set(['owl', 'robot', 'fish']));
    expect(meanOcc[1] / N).toBeLessThan(meanOcc[3] / N);
    expect(meanOcc[3] / N).toBeLessThan(meanOcc[5] / N);
    expect(meanShared[1] / N).toBeLessThan(meanShared[4] / N);
  });

  test('aynı tohum aynı soruyu üretir ve sabit RNG ile sonlanır', () => {
    expect(generateClosure(mulberry32(19), 4)).toEqual(generateClosure(mulberry32(19), 4));
    for (const val of [0, 0.1, 0.5, 0.99]) {
      const stuck = () => val;
      for (const d of [1, 2, 3, 4, 5]) {
        const q = generateClosure(stuck, d);
        expect(q.options).toHaveLength(4);
        if (q.stimulus.type !== 'closure') throw new Error('closure bekleniyordu');
        const stim = q.stimulus;
        const fitting = q.options
          .map((o, i) => (o.type === 'closureFigure' && closureFits(stim, o.figure) ? i : -1))
          .filter((i) => i >= 0);
        expect(fitting).toEqual([q.answerIndex]);
      }
    }
  });
});
