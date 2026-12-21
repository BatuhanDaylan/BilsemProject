import { EVENT_SEQUENCES, RELATION_GROUPS } from '../../gen/relationData';
import type { Choice, EmojiItem, Figure, Question, ShapeKind } from '../../types';

const PAIR_ROTATABLE: readonly ShapeKind[] = ['arrow', 'triangle', 'stepArrow'];
const PAIR_SIDES: Partial<Record<ShapeKind, number>> = {
  triangle: 3,
  square: 4,
  pentagon: 5,
  hexagon: 6,
};

function figurePairsFit(examples: [Figure, Figure][], cand: Figure[]): boolean {
  if (cand.length !== 2 || examples.length === 0) return false;
  const rules: ((p: readonly [Figure, Figure]) => boolean)[] = [
    ([a, b]) => a.shape === b.shape && a.color !== b.color,
    ([a, b]) => a.shape !== b.shape && a.color === b.color,
    ([a, b]) =>
      a.shape === b.shape &&
      PAIR_ROTATABLE.includes(a.shape) &&
      (b.rotation - a.rotation + 360) % 360 === 180,
    ([a, b]) => {
      const sa = PAIR_SIDES[a.shape];
      const sb = PAIR_SIDES[b.shape];
      return sa !== undefined && sb !== undefined && sb === sa + 1;
    },
  ];
  const matched = rules.map((r, i) => (examples.every(r) ? i : -1)).filter((i) => i >= 0);
  if (matched.length === 0) return false;
  // Şıkta gevşek kural: birebir aynı ikili de "aynı şekil"/"aynı renk" sayılır → çeldirici olarak kabul edilmez.
  const loose = [
    ([a, b]: Figure[]) => a.shape === b.shape,
    ([a, b]: Figure[]) => a.color === b.color,
  ];
  return matched.every((i) => (loose[i] ?? rules[i])([cand[0], cand[1]]));
}

export function relationChoiceVisualKey(item: EmojiItem): string {
  return `emoji:${item.emoji}`;
}

export function relationFits(q: Question, choice: Choice): boolean {
  if (q.stimulus.type === 'figurePairs' && choice.type === 'figures') {
    return figurePairsFit(q.stimulus.examples, choice.figures);
  }
  if (choice.type !== 'emoji') return false;

  if (q.stimulus.type === 'emojiAnalogy') {
    const { a, b, c } = q.stimulus;
    for (const group of RELATION_GROUPS) {
      const abForward = group.pairs.some((p) => p.left.emoji === a.emoji && p.right.emoji === b.emoji);
      if (abForward) {
        const cdForward = group.pairs.some((p) => p.left.emoji === c.emoji && p.right.emoji === choice.item.emoji);
        if (cdForward) return true;
      }
      const abReverse = group.pairs.some((p) => p.right.emoji === a.emoji && p.left.emoji === b.emoji);
      if (abReverse) {
        const cdReverse = group.pairs.some((p) => p.right.emoji === c.emoji && p.left.emoji === choice.item.emoji);
        if (cdReverse) return true;
      }
    }
    return false;
  }

  if (q.stimulus.type === 'emojiSequence') {
    const { items } = q.stimulus;
    if (items.length !== 3) return false;
    return EVENT_SEQUENCES.some((seq) =>
      items.every((it, idx) =>
        it === null ? seq.steps[idx].emoji === choice.item.emoji : seq.steps[idx].emoji === it.emoji,
      ),
    );
  }

  return false;
}

test('relation çözücüsü analoji ve olay sıralamayı bağımsız doğrular', () => {
  const qAnalogy: Question = {
    id: 'smoke-rel-analogy',
    skill: 'relation',
    difficulty: 1,
    prompt: 'Üstteki iki resim arasındaki ilişkiyi bul. Alttaki resim için aynısını seç.',
    stimulus: {
      type: 'emojiAnalogy',
      a: { emoji: '🐒', label: 'Maymun' },
      b: { emoji: '🍌', label: 'Muz' },
      c: { emoji: '🐇', label: 'Tavşan' },
    },
    options: [
      { type: 'emoji', item: { emoji: '🥕', label: 'Havuç' } },
      { type: 'emoji', item: { emoji: '🍌', label: 'Muz' } },
      { type: 'emoji', item: { emoji: '🧀', label: 'Peynir' } },
      { type: 'emoji', item: { emoji: '🐒', label: 'Maymun' } },
    ],
    answerIndex: 0,
    variant: 'analogy',
  };
  expect(qAnalogy.options.map((o) => relationFits(qAnalogy, o))).toEqual([true, false, false, false]);

  const qSeq: Question = {
    id: 'smoke-rel-seq',
    skill: 'relation',
    difficulty: 2,
    prompt: 'Sırada hangisi var?',
    stimulus: {
      type: 'emojiSequence',
      items: [{ emoji: '🥚', label: 'Yumurta' }, { emoji: '🐣', label: 'Çatlayan yumurta' }, null],
    },
    options: [
      { type: 'emoji', item: { emoji: '🥚', label: 'Yumurta' } },
      { type: 'emoji', item: { emoji: '🐣', label: 'Çatlayan yumurta' } },
      { type: 'emoji', item: { emoji: '🐔', label: 'Tavuk' } },
      { type: 'emoji', item: { emoji: '⚽', label: 'Futbol topu' } },
    ],
    answerIndex: 2,
    variant: 'sequence',
  };
  expect(qSeq.options.map((o) => relationFits(qSeq, o))).toEqual([false, false, true, false]);
});
