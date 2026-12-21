import { generateQuestion } from '../generators';
import { SEQUENCE_UNRELATED_POOL } from '../gen/relationData';
import { mulberry32 } from '../random';
import type { Grid, ShadowFigure, ShadowSilhouettePart } from '../types';
import { topviewFits } from './solvers/newTypes';
import { relationFits } from './solvers/relation';
import { shadowFits, shadowSilhouetteKey } from './solvers/shadow';

const SEEDS = 200;

/** Bir emojinin diğer nesneyi görsel olarak zaten gösterdiği yasak çiftler. */
const FORBIDDEN_SELF_DEPICTING_PAIRS: readonly (readonly [string, string])[] = [
  ['🕵️', '🔍'],
  ['🕵️', '🔎'],
  ['🧑‍🍳', '🍳'],
  ['🧑‍🎨', '🎨'],
  ['🧑‍⚕️', '🩺'],
  ['🥄', '🥣'],
  ['🧑‍🚒', '🚒'],
  ['🧑‍✈️', '✈️'],
];

const UNRELATED_EMOJIS = new Set(SEQUENCE_UNRELATED_POOL.map((item) => item.emoji));

function d4GridKey(g: Grid): string {
  const n = g.size;
  const keys: string[] = [];
  let cells = g.lit.map((i) => [Math.floor(i / n), i % n] as [number, number]);
  for (let k = 0; k < 4; k++) {
    cells = cells.map(([r, c]) => [c, n - 1 - r]);
    keys.push(
      cells
        .map(([r, c]) => r * n + c)
        .sort((a, b) => a - b)
        .join(','),
    );
    keys.push(
      cells
        .map(([r, c]) => r * n + (n - 1 - c))
        .sort((a, b) => a - b)
        .join(','),
    );
  }
  return `${n}:${keys.sort()[0]}`;
}

function partBounds(part: ShadowSilhouettePart): [number, number, number, number] {
  if (part.kind === 'rect') return [part.x, part.y, part.x + part.w, part.y + part.h];
  if (part.kind === 'circle') return [part.cx - part.r, part.cy - part.r, part.cx + part.r, part.cy + part.r];
  const xs = part.points.map(([x]) => x);
  const ys = part.points.map(([, y]) => y);
  return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
}

function geomKey(part: ShadowSilhouettePart): string {
  if (part.kind === 'rect') return `rect:${part.x},${part.y},${part.w},${part.h},${part.rx ?? 0}`;
  if (part.kind === 'circle') return `circle:${part.cx},${part.cy},${part.r}`;
  return `polygon:${part.points.map(([x, y]) => `${x},${y}`).join(';')}`;
}

/**
 * Ev silüetinde "ana parça" ölçütü (renkten bağımsız geometri):
 * 1) Ana gövde (duvar): genişliği >= 40 ve yüksekliği >= 30 olan dikdörtgen.
 * 2) Ana çatı: yatay açıklığı >= 50 ve alt sınırı <= 47 olan parça.
 * 3) Sol/sağ yan eklentiler (çitler, garaj, ağaç, çam): duvar dikey bandında (y ∈ [46, 86])
 *    duvarın soluna (minX < 24) veya sağına (maxX > 76) taşan tüm parçalar.
 * Baca, basamak (y >= 86) ve çatı penceresi/bayrak çıkıntısı bu ana parça kümesinin dışındadır.
 */
function houseMainPartsKey(fig: ShadowFigure): string {
  const mainParts = fig.parts.filter((part) => {
    const [minX, minY, maxX, maxY] = partBounds(part);
    const width = maxX - minX;
    const height = maxY - minY;
    const isWall = part.kind === 'rect' && width >= 40 && height >= 30;
    const isRoof = width >= 50 && maxY <= 47;
    const isSideWing = minY >= 46 && maxY <= 86 && (minX < 24 || maxX > 76);
    return isWall || isRoof || isSideWing;
  });
  return mainParts.map(geomKey).sort().join('|');
}

function popcount32(x: number): number {
  x = x - ((x >>> 1) & 0x55555555);
  x = (x & 0x33333333) + ((x >>> 2) & 0x33333333);
  return (((x + (x >>> 4)) & 0x0f0f0f0f) * 0x01010101) >>> 24;
}

function rasterDiffCells(keyA: string, keyB: string): number {
  const rowsA = keyA.split(':').map(Number);
  const rowsB = keyB.split(':').map(Number);
  let diff = 0;
  for (let i = 0; i < rowsA.length; i++) diff += popcount32((rowsA[i] ^ rowsB[i]) >>> 0);
  return diff;
}

describe('çeldirici kalitesi (relation, topview, shadow)', () => {
  test('relation sequence (d2-5): çeldiriciler uyarandaki öğe değil, ilgisiz havuzdan en fazla 1', () => {
    const seqCounts: Record<number, number> = { 2: 0, 3: 0, 4: 0, 5: 0 };
    let d5MiddleBlank = 0;

    for (const d of [2, 3, 4, 5]) {
      for (let seed = 1; seed <= SEEDS; seed++) {
        const q = generateQuestion(mulberry32(seed), 'relation', d);
        if (q.variant !== 'sequence' || q.stimulus.type !== 'emojiSequence') continue;
        seqCounts[d]++;

        const shownEmojis = new Set(
          q.stimulus.items.filter((it): it is NonNullable<typeof it> => it !== null).map((it) => it.emoji),
        );
        if (d === 5 && q.stimulus.items[1] === null) d5MiddleBlank++;

        const distractors = q.options
          .filter((_, idx) => idx !== q.answerIndex)
          .map((opt) => {
            if (opt.type !== 'emoji') throw new Error('sequence seçeneği emoji olmalı');
            return opt.item.emoji;
          });

        // Hiçbir çeldirici uyarandaki bir öğenin kopyası olmamalı.
        for (const emoji of distractors) {
          expect(shownEmojis.has(emoji)).toBe(false);
        }

        // İlgisiz havuzdan en fazla 1 çeldirici alınabilir.
        const unrelatedCount = distractors.filter((emoji) => UNRELATED_EMOJIS.has(emoji)).length;
        expect(unrelatedCount).toBeLessThanOrEqual(1);

        // Tek doğru cevap korunur.
        const fitting = q.options.map((o, i) => (relationFits(q, o) ? i : -1)).filter((i) => i >= 0);
        expect(fitting).toEqual([q.answerIndex]);
      }
    }

    for (const d of [2, 3, 4, 5]) expect(seqCounts[d]).toBeGreaterThan(0);
    expect(d5MiddleBlank).toBe(seqCounts[5]);
  });

  test('relation analogy & reverse-analogy (d1-5): görsel örtüşen yasak çiftler hiçbir soruda gelmez', () => {
    const forbidden = new Set(FORBIDDEN_SELF_DEPICTING_PAIRS.flatMap(([x, y]) => [`${x}|${y}`, `${y}|${x}`]));
    let reverseCount = 0;

    for (const d of [1, 2, 3, 4, 5]) {
      for (let seed = 1; seed <= SEEDS; seed++) {
        const q = generateQuestion(mulberry32(seed), 'relation', d);
        if (q.stimulus.type !== 'emojiAnalogy') continue;
        if (q.variant === 'reverse-analogy') reverseCount++;

        const correctOpt = q.options[q.answerIndex];
        if (correctOpt.type !== 'emoji') throw new Error('analogy seçeneği emoji olmalı');

        const { a, b, c } = q.stimulus;
        const correct = correctOpt.item;
        expect(forbidden.has(`${a.emoji}|${b.emoji}`)).toBe(false);
        expect(forbidden.has(`${c.emoji}|${correct.emoji}`)).toBe(false);
      }
    }

    expect(reverseCount).toBeGreaterThan(0);
  });

  test('topview top (d1-3): tüm seçenekler aynı dolu kare sayısında ve D4 eşdeğeri yok', () => {
    for (const d of [1, 2, 3]) {
      for (let seed = 1; seed <= SEEDS; seed++) {
        const q = generateQuestion(mulberry32(seed), 'topview', d);
        if (['plan-to-model', 'height-map', 'objects-top', 'map'].includes(q.variant)) continue;
        expect(q.variant).toBe('top');
        if (q.stimulus.type !== 'cubes') continue;

        const grids = q.options.map((o) => {
          if (o.type !== 'grid') throw new Error('topview seçeneği grid olmalı');
          return o.grid;
        });

        const correctCount = grids[q.answerIndex].lit.length;
        for (const grid of grids) {
          expect(grid.lit.length).toBe(correctCount);
        }

        // Tüm seçenekler döndürme/yansıma altında benzersiz olmalı.
        expect(new Set(grids.map(d4GridKey)).size).toBe(4);

        const stim = q.stimulus;
        const fitting = grids.map((g, i) => (topviewFits(stim, g) ? i : -1)).filter((i) => i >= 0);
        expect(fitting).toEqual([q.answerIndex]);
      }
    }
  });

  test('shadow d5 ev (direct dahil): ana parça kümesi tüm seçeneklerde aynı ve her çeldiricide tarama farkı > 0', () => {
    let houseDirectCount = 0;
    let houseTotalCount = 0;

    for (let seed = 1; seed <= SEEDS; seed++) {
      const q = generateQuestion(mulberry32(seed), 'shadow', 5);
      if (['stacked', 'whose-shadow', 'group'].includes(q.variant)) continue;
      expect(q.stimulus.type).toBe('shadow');
      if (q.stimulus.type !== 'shadow') continue;

      const figures = q.options.map((o) => {
        if (o.type !== 'shadowFigure') throw new Error('shadow seçeneği shadowFigure olmalı');
        return o.figure;
      });
      const correct = figures[q.answerIndex];
      if (correct.theme !== 'house') continue;

      houseTotalCount++;
      if (q.variant === 'direct') houseDirectCount++;

      const correctMain = houseMainPartsKey(correct);
      const correctMask = shadowSilhouetteKey(correct.parts, false);

      figures.forEach((fig, idx) => {
        if (idx === q.answerIndex) return;
        expect(houseMainPartsKey(fig)).toBe(correctMain);
        const diff = rasterDiffCells(correctMask, shadowSilhouetteKey(fig.parts, false));
        expect(diff).toBeGreaterThanOrEqual(4);
      });

      const stim = q.stimulus;
      const fitting = q.options
        .map((o, i) => (o.type === 'shadowFigure' && shadowFits(stim, o) ? i : -1))
        .filter((i) => i >= 0);
      expect(fitting).toEqual([q.answerIndex]);
    }

    expect(houseTotalCount).toBeGreaterThan(0);
    expect(houseDirectCount).toBeGreaterThan(0);
  });
});
