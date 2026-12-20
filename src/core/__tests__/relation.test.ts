import { generateRelation } from '../gen/relation';
import {
  EMOJI_ODD_ITEMS,
  EVENT_SEQUENCES,
  RELATION_GROUPS,
  SEQUENCE_UNRELATED_POOL,
} from '../gen/relationData';
import { mulberry32 } from '../random';
import { relationChoiceVisualKey, relationFits } from './solvers/relation';

describe('relation veri tablosu bütünlüğü', () => {
  test('ilişki grupları benzersiz çiftler içerir ve çapraz grup çakışması yoktur', () => {
    const directedPairs = new Set<string>();
    for (const group of RELATION_GROUPS) {
      const lefts = group.pairs.map((p) => p.left.emoji);
      const rights = group.pairs.map((p) => p.right.emoji);
      expect(new Set(lefts).size).toBe(group.pairs.length);
      expect(new Set(rights).size).toBe(group.pairs.length);

      for (const pair of group.pairs) {
        expect(pair.left.emoji).not.toBe(pair.right.emoji);
        const fwd = `${pair.left.emoji}->${pair.right.emoji}`;
        const rev = `${pair.right.emoji}->${pair.left.emoji}`;
        expect(directedPairs.has(fwd)).toBe(false);
        expect(directedPairs.has(rev)).toBe(false);
        directedPairs.add(fwd);
        directedPairs.add(rev);
      }
    }
  });

  test('olay sıralama dizileri en az 8 adet, benzersiz önekli ve ilgisiz havuzdan ayrık', () => {
    expect(EVENT_SEQUENCES.length).toBeGreaterThanOrEqual(8);
    const prefixes = new Set<string>();
    const stepEmojis = new Set<string>();

    for (const seq of EVENT_SEQUENCES) {
      expect(new Set(seq.steps.map((s) => s.emoji)).size).toBe(3);
      const prefix = `${seq.steps[0].emoji}->${seq.steps[1].emoji}`;
      expect(prefixes.has(prefix)).toBe(false);
      prefixes.add(prefix);
      seq.steps.forEach((s) => stepEmojis.add(s.emoji));
    }

    for (const item of SEQUENCE_UNRELATED_POOL) {
      expect(stepEmojis.has(item.emoji)).toBe(false);
    }
  });

  test('resimli farklı olanı bul tablosu benzersiz öğe ve renk/kategori etiketleri içerir', () => {
    const emojis = EMOJI_ODD_ITEMS.map((e) => e.item.emoji);
    expect(new Set(emojis).size).toBe(EMOJI_ODD_ITEMS.length);
    for (const entry of EMOJI_ODD_ITEMS) {
      expect(entry.tags.some((t) => !t.startsWith('color_') && t !== 'round')).toBe(true);
      expect(entry.tags.some((t) => t.startsWith('color_'))).toBe(true);
    }
  });
});

describe('relation (İlişkilendirme ve Olay Sıralama) üreteci', () => {
  const adjacency = (() => {
    const map = new Map<string, Set<string>>();
    const link = (x: string, y: string) => {
      let set = map.get(x);
      if (!set) {
        set = new Set<string>();
        map.set(x, set);
      }
      set.add(y);
    };
    for (const group of RELATION_GROUPS) {
      for (const pair of group.pairs) {
        link(pair.left.emoji, pair.right.emoji);
        link(pair.right.emoji, pair.left.emoji);
      }
    }
    return map;
  })();

  test.each([1, 2, 3, 4, 5])('zorluk %i: 200 tohumda tek doğru cevap, görsel benzersizlik ve çapraz kontrol', (d) => {
    for (let seed = 1; seed <= 200; seed++) {
      const q = generateRelation(mulberry32(seed), d);
      expect(q.skill).toBe('relation');
      expect(q.difficulty).toBe(d);
      expect(q.options).toHaveLength(4);

      if (q.stimulus.type === 'figurePairs') {
        const figKeys = q.options.map((o) => {
          if (o.type !== 'figures') throw new Error('figurePairs seçeneği figures olmalı');
          return o.figures.map((f) => `${f.shape}:${f.color}:${f.rotation}`).join('|');
        });
        expect(new Set(figKeys).size).toBe(4);
        const fitting = q.options.map((o, i) => (relationFits(q, o) ? i : -1)).filter((i) => i >= 0);
        expect(fitting).toEqual([q.answerIndex]);
        continue;
      }

      const items = q.options.map((o) => {
        if (o.type !== 'emoji') throw new Error('relation seçeneği emoji olmalı');
        return o.item;
      });
      expect(new Set(items.map(relationChoiceVisualKey)).size).toBe(4);

      const fitting = q.options.map((o, i) => (relationFits(q, o) ? i : -1)).filter((i) => i >= 0);
      expect(fitting).toEqual([q.answerIndex]);

      if (q.stimulus.type === 'emojiAnalogy') {
        const { a, b, c } = q.stimulus;
        const correct = items[q.answerIndex];
        expect(new Set([a.emoji, b.emoji, c.emoji, correct.emoji]).size).toBe(4);
        // Kesin kural: hiçbir çeldirici C ile herhangi bir ilişkide eşleşmemeli.
        items.forEach((opt, i) => {
          if (i !== q.answerIndex) {
            expect(adjacency.get(c.emoji)?.has(opt.emoji) ?? false).toBe(false);
          }
        });
      }
    }
  });

  test('zorluk kapsamı: d1 somut analoji, d2-5 olay sıralama, d3-4 meslek/alet, d5 bütün-parça ve ters yön', () => {
    const seqCounts: Record<number, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    let d34ProfOrTool = 0;
    let d5WholePart = 0;
    let d5ReverseHome = 0;

    const profOrToolGroups = new Set(['profession_tool', 'tool_target']);
    const groupOfPair = (x: string, y: string): { id: string; reverse: boolean } | null => {
      for (const g of RELATION_GROUPS) {
        if (g.pairs.some((p) => p.left.emoji === x && p.right.emoji === y)) return { id: g.id, reverse: false };
        if (g.pairs.some((p) => p.right.emoji === x && p.left.emoji === y)) return { id: g.id, reverse: true };
      }
      return null;
    };

    for (let seed = 1; seed <= 200; seed++) {
      for (const d of [1, 2, 3, 4, 5]) {
        const q = generateRelation(mulberry32(seed), d);
        if (q.stimulus.type === 'emojiSequence') {
          seqCounts[d]++;
          continue;
        }
        if (q.stimulus.type !== 'emojiAnalogy') continue;
        const match = groupOfPair(q.stimulus.a.emoji, q.stimulus.b.emoji);
        expect(match).not.toBeNull();
        if (!match) continue;
        if ((d === 3 || d === 4) && profOrToolGroups.has(match.id)) d34ProfOrTool++;
        if (d === 5 && match.id === 'whole_part') d5WholePart++;
        if (d === 5 && match.id === 'living_home' && match.reverse) d5ReverseHome++;
      }
    }

    expect(seqCounts[1]).toBe(0);
    expect(seqCounts[2]).toBeGreaterThan(0);
    expect(seqCounts[3]).toBeGreaterThan(0);
    expect(seqCounts[4]).toBeGreaterThan(0);
    expect(seqCounts[5]).toBeGreaterThan(0);
    expect(d34ProfOrTool).toBeGreaterThan(0);
    expect(d5WholePart).toBeGreaterThan(0);
    expect(d5ReverseHome).toBeGreaterThan(0);
  });

  test('aynı tohum aynı soruyu üretir', () => {
    expect(generateRelation(mulberry32(42), 3)).toEqual(generateRelation(mulberry32(42), 3));
  });

  test('sabit RNG ile de sonlanır ve tek doğru cevap üretir', () => {
    for (const val of [0, 0.1, 0.5, 0.99]) {
      const stuck = () => val;
      for (const d of [1, 2, 3, 4, 5]) {
        const q = generateRelation(stuck, d);
        expect(q.options).toHaveLength(4);
        const fitting = q.options.map((o, i) => (relationFits(q, o) ? i : -1)).filter((i) => i >= 0);
        expect(fitting).toEqual([q.answerIndex]);
      }
    }
  });
});
