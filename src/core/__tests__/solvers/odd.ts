import { EMOJI_ODD_ITEMS, type EmojiOddTag } from '../../gen/relationData';
import type { Choice, OddItem, OddShapeKind, Question } from '../../types';

const CHIRAL_SHAPES: readonly OddShapeKind[] = ['stepArrow', 'flag', 'fBlock', 'lBlock'];
const ROTATABLE_SHAPES: readonly OddShapeKind[] = ['arrow', 'triangle', 'stepArrow', 'flag', 'fBlock', 'lBlock'];
const POLYGON_SIDES: Partial<Record<OddShapeKind, number>> = {
  triangle: 3,
  square: 4,
  pentagon: 5,
  hexagon: 6,
};

export function oddChoiceVisualKey(item: OddItem): string {
  const rot = ROTATABLE_SHAPES.includes(item.shape) ? item.rotation : 0;
  const mir = CHIRAL_SHAPES.includes(item.shape) && item.mirrored ? 1 : 0;
  return `oddItem:${item.shape}:${item.color}:${rot}:${mir}:${item.dots}:${item.innerShape ?? ''}:${item.hollow ? 1 : 0}`;
}

function violatesCommonRule(rest: OddItem[], odd: OddItem): boolean {
  // 1. Aynı şekil
  if (rest.every((x) => x.shape === rest[0].shape) && odd.shape !== rest[0].shape) return true;

  // 2. Aynı renk
  if (rest.every((x) => x.color === rest[0].color) && odd.color !== rest[0].color) return true;

  // 3. Aynı iç nokta sayısı (noktalı sorularda)
  if (
    [...rest, odd].some((x) => x.dots > 0) &&
    rest.every((x) => x.dots === rest[0].dots) &&
    odd.dots !== rest[0].dots
  ) {
    return true;
  }

  // 4. Aynı çokgen kenar sayısı
  const s0 = POLYGON_SIDES[rest[0].shape];
  if (s0 !== undefined && rest.every((x) => POLYGON_SIDES[x.shape] === s0) && POLYGON_SIDES[odd.shape] !== s0) {
    return true;
  }

  // 5. Aynı kiral yönelim (ayna görüntüsü olmayanlar vs ayna görüntüsü)
  if (
    CHIRAL_SHAPES.includes(rest[0].shape) &&
    rest.every((x) => x.shape === rest[0].shape && x.mirrored === rest[0].mirrored) &&
    (odd.shape !== rest[0].shape || odd.mirrored !== rest[0].mirrored)
  ) {
    return true;
  }

  // 6. Bileşik kural: iç nokta sayısı = kenar sayısı
  const matchesSides = (x: OddItem) => {
    const sides = POLYGON_SIDES[x.shape];
    return sides !== undefined && x.dots === sides;
  };
  if ([...rest, odd].some((x) => x.dots > 0) && rest.every(matchesSides) && !matchesSides(odd)) {
    return true;
  }

  // 7. Bileşik kural: iç şekil = dış şekil
  if (
    [...rest, odd].some((x) => x.innerShape !== undefined) &&
    rest.every((x) => x.innerShape === x.shape) &&
    odd.innerShape !== odd.shape
  ) {
    return true;
  }

  // 8. Aynı iç şekil
  if (
    rest[0].innerShape !== undefined &&
    rest.every((x) => x.innerShape === rest[0].innerShape) &&
    odd.innerShape !== rest[0].innerShape
  ) {
    return true;
  }

  // 9. Döndürülebilir şekillerde aynı yön
  if (
    ROTATABLE_SHAPES.includes(rest[0].shape) &&
    rest.every((x) => ROTATABLE_SHAPES.includes(x.shape) && x.rotation === rest[0].rotation) &&
    (!ROTATABLE_SHAPES.includes(odd.shape) || odd.rotation !== rest[0].rotation)
  ) {
    return true;
  }

  // 10. Yuvarlak (eğri) vs düz kenarlı
  const isCurved = (x: OddItem) => x.shape === 'circle';
  if (rest.every((x) => isCurved(x) === isCurved(rest[0])) && isCurved(odd) !== isCurved(rest[0])) {
    return true;
  }

  // 11. Aynı doluluk (içi dolu vs içi boş)
  const isHollow = (x: OddItem) => !!x.hollow;
  if (rest.every((x) => isHollow(x) === isHollow(rest[0])) && isHollow(odd) !== isHollow(rest[0])) {
    return true;
  }

  return false;
}

const EMOJI_TAG_MAP = new Map<string, ReadonlySet<EmojiOddTag>>(
  EMOJI_ODD_ITEMS.map((entry) => [entry.item.emoji, new Set(entry.tags)]),
);
const ALL_EMOJI_ODD_TAGS: readonly EmojiOddTag[] = [...new Set(EMOJI_ODD_ITEMS.flatMap((entry) => entry.tags))];

function emojiOddFits(q: Question, idx: number): boolean {
  const tagSets = q.options.map((o) => (o.type === 'emoji' ? EMOJI_TAG_MAP.get(o.item.emoji) : undefined));
  if (tagSets.some((s) => s === undefined)) return false;
  const typed = tagSets as ReadonlySet<EmojiOddTag>[];
  const oddTags = typed[idx];
  const restSets = typed.filter((_, i) => i !== idx);
  return ALL_EMOJI_ODD_TAGS.some((tag) => !oddTags.has(tag) && restSets.every((s) => s.has(tag)));
}

function pairRuleOddFits(q: Question, idx: number): boolean {
  const pairs = q.options.map((o) => (o.type === 'figures' && o.figures.length === 2 ? o.figures : null));
  if (pairs.some((p) => p === null)) return false;
  const typed = pairs as [typeof q.options[0] extends never ? never : NonNullable<typeof pairs[0]>][0][];
  const odd = typed[idx];
  const rest = typed.filter((_, i) => i !== idx);

  const sameShape = (p: typeof odd) => p[0].shape === p[1].shape;
  const sameColor = (p: typeof odd) => p[0].color === p[1].color;
  const bothRot = (p: typeof odd) =>
    ROTATABLE_SHAPES.includes(p[0].shape) && ROTATABLE_SHAPES.includes(p[1].shape);
  const sameDir = (p: typeof odd) => bothRot(p) && p[0].rotation === p[1].rotation;

  if (rest.every((p) => sameShape(p) === sameShape(rest[0])) && sameShape(odd) !== sameShape(rest[0])) return true;
  if (rest.every((p) => sameColor(p) === sameColor(rest[0])) && sameColor(odd) !== sameColor(rest[0])) return true;
  if (
    typed.every(bothRot) &&
    rest.every((p) => sameDir(p) === sameDir(rest[0])) &&
    sameDir(odd) !== sameDir(rest[0])
  ) {
    return true;
  }
  return false;
}

export function oddFits(q: Question, choice: Choice): boolean {
  if (q.stimulus.type !== 'odd') return false;
  const idx = q.options.indexOf(choice);
  if (idx < 0) return false;
  if (choice.type === 'emoji') return emojiOddFits(q, idx);
  if (choice.type === 'figures') return pairRuleOddFits(q, idx);
  if (choice.type !== 'oddItem') return false;
  const items = q.options.map((o) => (o.type === 'oddItem' ? o.item : null));
  if (items.some((x) => x === null)) return false;
  const typed = items as OddItem[];
  const odd = typed[idx];
  const rest = typed.filter((_, i) => i !== idx);
  return violatesCommonRule(rest, odd);
}

test('odd çözücüsü temel kural ayrımını doğrular', () => {
  const same: OddItem = { shape: 'square', color: 'red', rotation: 0, mirrored: false, dots: 0 };
  const diff: OddItem = { shape: 'triangle', color: 'red', rotation: 0, mirrored: false, dots: 0 };
  const q: Question = {
    id: 'smoke-odd',
    skill: 'odd',
    difficulty: 1,
    prompt: 'Hangisi diğerlerinden farklı?',
    stimulus: { type: 'odd' },
    options: [
      { type: 'oddItem', item: same },
      { type: 'oddItem', item: { ...same, color: 'blue' } },
      { type: 'oddItem', item: { ...same, color: 'green' } },
      { type: 'oddItem', item: diff },
    ],
    answerIndex: 3,
    variant: 'shape',
  };
  expect(q.options.map((o) => oddFits(q, o))).toEqual([false, false, false, true]);
});

test('odd çözücüsü resimli soruda tek ortak etiket ayrımını ve ikincil renk çakışmasını yakalar', () => {
  const unique: Question = {
    id: 'smoke-odd-emoji-ok',
    skill: 'odd',
    difficulty: 1,
    prompt: 'Hangisi diğerlerinden farklı?',
    stimulus: { type: 'odd' },
    options: [
      { type: 'emoji', item: { emoji: '🍎', label: 'Elma' } },
      { type: 'emoji', item: { emoji: '🍌', label: 'Muz' } },
      { type: 'emoji', item: { emoji: '🍇', label: 'Üzüm' } },
      { type: 'emoji', item: { emoji: '🚲', label: 'Bisiklet' } },
    ],
    answerIndex: 3,
    variant: 'emoji',
  };
  expect(unique.options.map((o) => oddFits(unique, o))).toEqual([false, false, false, true]);

  const ambiguousRed: Question = {
    id: 'smoke-odd-emoji-ambig',
    skill: 'odd',
    difficulty: 1,
    prompt: 'Hangisi diğerlerinden farklı?',
    stimulus: { type: 'odd' },
    options: [
      { type: 'emoji', item: { emoji: '🍎', label: 'Elma' } },
      { type: 'emoji', item: { emoji: '🍓', label: 'Çilek' } },
      { type: 'emoji', item: { emoji: '🍌', label: 'Muz' } },
      { type: 'emoji', item: { emoji: '🚗', label: 'Araba' } },
    ],
    answerIndex: 3,
    variant: 'emoji',
  };
  // 3 kırmızı (🍎,🍓,🚗) → 🍌 da aykırı çıkar; 3 meyve → 🚗 da aykırı çıkar
  expect(ambiguousRed.options.map((o) => oddFits(ambiguousRed, o))).toEqual([false, false, true, true]);
});
