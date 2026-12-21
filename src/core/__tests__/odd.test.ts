import { ODD_CHIRAL_SHAPES, ODD_POLYGON_SIDES, generateOdd } from '../gen/odd';
import { EMOJI_ODD_ITEMS, type EmojiOddTag } from '../gen/relationData';
import { mulberry32 } from '../random';
import type { Choice, OddItem } from '../types';
import { oddChoiceVisualKey, oddFits } from './solvers/odd';
import { relationChoiceVisualKey } from './solvers/relation';

const EMOJI_TAG_MAP = new Map<string, readonly EmojiOddTag[]>(
  EMOJI_ODD_ITEMS.map((entry) => [entry.item.emoji, entry.tags]),
);
const SUPER_TAGS: readonly EmojiOddTag[] = ['bird', 'vehicle', 'stationery', 'clothing', 'animal', 'food'];

function choiceKey(choice: Choice): string {
  if (choice.type === 'oddItem') return oddChoiceVisualKey(choice.item);
  if (choice.type === 'emoji') return relationChoiceVisualKey(choice.item);
  if (choice.type === 'figures')
    return `figures:${choice.figures.map((f) => `${f.shape}:${f.color}:${f.rotation}`).join('|')}`;
  throw new Error(`Beklenmeyen odd seçeneği: ${choice.type}`);
}

describe('odd (Farklı Olanı Bul) üreteci', () => {
  test.each([1, 2, 3, 4, 5])('zorluk %i: 200 tohumda tek doğru cevap ve görsel benzersizlik', (d) => {
    const expectedCount = d >= 5 ? 5 : 4;
    for (let seed = 1; seed <= 200; seed++) {
      const q = generateOdd(mulberry32(seed), d);
      expect(q.skill).toBe('odd');
      expect(q.difficulty).toBe(d);
      expect(q.prompt).toBe('Hangisi diğerlerinden farklı?');
      expect(q.stimulus).toEqual({ type: 'odd' });
      expect(q.options).toHaveLength(expectedCount);
      expect(new Set(q.options.map(choiceKey)).size).toBe(expectedCount);

      const fitting = q.options.map((o, i) => (oddFits(q, o) ? i : -1)).filter((i) => i >= 0);
      expect(fitting).toEqual([q.answerIndex]);
    }
  });

  test('zorluk kuralları çeşitliliği: geometrik kurallar ve resimli varyant üretilir', () => {
    let d1Shape = 0;
    let d1Color = 0;
    let d2Dots = 0;
    let d2Sides = 0;
    let d2Direction = 0;
    let d3Mirror = 0;
    let d3Direction = 0;
    let d4DotsSides = 0;
    let d4Inner = 0;
    let d5DotsSides = 0;
    let d5Inner = 0;
    let d5Mirror = 0;
    let d5Direction = 0;
    const emojiCounts: Record<number, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };

    const oddItemsOf = (q: ReturnType<typeof generateOdd>): OddItem[] | null => {
      if (q.options.some((o) => o.type === 'emoji' || o.type === 'figures')) return null;
      return q.options.map((o) => {
        if (o.type !== 'oddItem') throw new Error('oddItem bekleniyordu');
        return o.item;
      });
    };

    for (let seed = 1; seed <= 200; seed++) {
      for (const d of [1, 2, 3, 4, 5]) {
        const q = generateOdd(mulberry32(seed), d);
        if (q.options.every((o) => o.type === 'emoji')) {
          emojiCounts[d]++;
          const emojis = q.options.map((o) => (o.type === 'emoji' ? o.item.emoji : ''));
          const tagsList = emojis.map((e) => EMOJI_TAG_MAP.get(e)!);
          if (d >= 4) {
            // d4-5: tüm seçenekler aynı üst sınıf içinde alt özellikle ayrılır
            const hasCommonSuper = SUPER_TAGS.some((sup) => tagsList.every((tags) => tags.includes(sup)));
            expect(hasCommonSuper).toBe(true);
          } else if (d <= 2) {
            // d1-2: farklı üst kategoriler (ortak üst sınıf etiketi paylaşmazlar)
            const hasCommonSuper = SUPER_TAGS.some((sup) => tagsList.every((tags) => tags.includes(sup)));
            expect(hasCommonSuper).toBe(false);
          }
          continue;
        }

        const items = oddItemsOf(q);
        if (!items || q.variant === 'fill') continue;

        if (d === 1) {
          if (new Set(items.map((x) => x.shape)).size === 2) d1Shape++;
          if (new Set(items.map((x) => x.color)).size === 2) d1Color++;
        } else if (d === 2) {
          if (q.variant === 'direction') {
            expect(new Set(items.map((x) => x.rotation)).size).toBe(2);
            d2Direction++;
          } else if (items.some((x) => x.dots > 0)) d2Dots++;
          else d2Sides++;
        } else if (d === 3) {
          if (q.variant === 'direction') {
            expect(new Set(items.map((x) => x.rotation)).size).toBe(2);
            d3Direction++;
          } else {
            expect(ODD_CHIRAL_SHAPES).toContain(items[0].shape);
            expect(items.filter((x) => x.mirrored).length === 1 || items.filter((x) => !x.mirrored).length === 1).toBe(
              true,
            );
            d3Mirror++;
          }
        } else if (d === 4) {
          if (items.some((x) => x.dots > 0)) {
            d4DotsSides++;
            expect(items.filter((x) => ODD_POLYGON_SIDES[x.shape] === x.dots)).toHaveLength(3);
          } else {
            d4Inner++;
            expect(items.filter((x) => x.innerShape === x.shape)).toHaveLength(3);
          }
        } else {
          if (q.variant === 'direction') {
            expect(new Set(items.map((x) => x.rotation)).size).toBe(2);
            d5Direction++;
          } else if (items.some((x) => x.dots > 0)) {
            d5DotsSides++;
            expect(items.filter((x) => ODD_POLYGON_SIDES[x.shape] === x.dots)).toHaveLength(4);
          } else if (items.some((x) => x.innerShape !== undefined)) {
            d5Inner++;
            expect(items.filter((x) => x.innerShape === x.shape)).toHaveLength(4);
          } else {
            d5Mirror++;
            expect(ODD_CHIRAL_SHAPES).toContain(items[0].shape);
          }
        }
      }
    }

    expect(d1Shape).toBeGreaterThan(0);
    expect(d1Color).toBeGreaterThan(0);
    expect(d2Dots).toBeGreaterThan(0);
    expect(d2Sides).toBeGreaterThan(0);
    expect(d2Direction).toBeGreaterThan(0);
    expect(d3Mirror).toBeGreaterThan(0);
    expect(d3Direction).toBeGreaterThan(0);
    expect(d4DotsSides).toBeGreaterThan(0);
    expect(d4Inner).toBeGreaterThan(0);
    expect(d5DotsSides).toBeGreaterThan(0);
    expect(d5Inner).toBeGreaterThan(0);
    expect(d5Mirror).toBeGreaterThan(0);
    expect(d5Direction).toBeGreaterThan(0);
    for (const d of [1, 2, 3, 4, 5]) expect(emojiCounts[d]).toBeGreaterThan(0);
  });

  test('aynı tohum aynı soruyu üretir', () => {
    expect(generateOdd(mulberry32(19), 4)).toEqual(generateOdd(mulberry32(19), 4));
  });

  test('sabit RNG ile de sonlanır ve geçerli tek cevap üretir', () => {
    for (const val of [0, 0.1, 0.5, 0.99]) {
      const stuck = () => val;
      for (const d of [1, 2, 3, 4, 5]) {
        const q = generateOdd(stuck, d);
        expect(q.options).toHaveLength(d >= 5 ? 5 : 4);
        const fitting = q.options.map((o, i) => (oddFits(q, o) ? i : -1)).filter((i) => i >= 0);
        expect(fitting).toEqual([q.answerIndex]);
      }
    }
  });
});
