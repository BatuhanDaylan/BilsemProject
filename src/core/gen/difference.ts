import { pick, randInt, sample, shuffle } from '../random';
import { pictureLook } from '../pictures';
import type { ColorKey, DiffCell, EmojiItem, Figure, Question, Rng, Rotation, ShapeKind } from '../types';
import { assemble, ROTATABLE } from '../generators';
import { PICTURE_POOL } from './picturePool';

/** Fark Bulma: yan yana iki resim (şekil ızgarası); sağdakinde k hücre farklı. Çocuk farkı sayar. */
const SHAPES: ShapeKind[] = ['circle', 'square', 'triangle', 'star', 'diamond', 'arrow'];
const COLORS: ColorKey[] = ['red', 'blue', 'green', 'orange', 'purple'];
const ROTATIONS: readonly Rotation[] = [0, 90, 180, 270];
const WARM = new Set<ColorKey>(['red', 'green', 'orange']); // renk körlüğünde karışabilenler birbirine dönüşmez
const SPEC: Record<number, { rows: number; cols: number; k: [number, number] }> = {
  1: { rows: 3, cols: 3, k: [1, 2] },
  2: { rows: 3, cols: 3, k: [2, 3] },
  3: { rows: 3, cols: 4, k: [2, 3] },
  4: { rows: 4, cols: 4, k: [3, 4] },
  5: { rows: 4, cols: 4, k: [3, 5] },
};

const normRot = (f: Figure): Rotation => (ROTATABLE.includes(f.shape) ? f.rotation : 0);
const ornamentKey = (items: readonly Figure[]) =>
  items.map((f) => `${f.shape}:${f.color}:${normRot(f)}`).join('|');

const randomOrnamentFigure = (rng: Rng): Figure => {
  const shape = pick(rng, SHAPES);
  return {
    shape,
    color: pick(rng, COLORS),
    rotation: ROTATABLE.includes(shape) ? pick(rng, ROTATIONS) : 0,
  };
};

function makeOrnament(rng: Rng, d: number): Figure[] {
  const count = d <= 2 ? 3 : d <= 4 ? 4 : 5;
  return Array.from({ length: count }, () => randomOrnamentFigure(rng));
}

function allSingleDetailMutations(base: readonly Figure[]): Figure[][] {
  const out: Figure[][] = [];
  for (let i = 0; i < base.length; i++) {
    const f = base[i];
    for (const shape of SHAPES) {
      if (shape === f.shape) continue;
      const next = [...base];
      next[i] = { shape, color: f.color, rotation: ROTATABLE.includes(shape) ? f.rotation : 0 };
      out.push(next);
    }
    for (const color of COLORS) {
      if (color === f.color || (WARM.has(color) && WARM.has(f.color))) continue;
      const next = [...base];
      next[i] = { ...f, color };
      out.push(next);
    }
    if (ROTATABLE.includes(f.shape)) {
      for (const rotation of ROTATIONS) {
        if (rotation === f.rotation) continue;
        const next = [...base];
        next[i] = { ...f, rotation };
        out.push(next);
      }
    }
  }
  return out;
}

function generateDifferenceWhereChanged(rng: Rng, d: number): Question {
  const rows = 3;
  const cols = d <= 2 ? 3 : 4;
  const n = rows * cols;
  const picked = sample(rng, PICTURE_POOL, n + 1);
  const left: (EmojiItem | null)[] = picked.slice(0, n);
  const replacement = picked[n];

  const changedIdx = randInt(rng, 0, n - 1);
  const removeInstead = rng() < 0.35;
  const origLook = left[changedIdx] ? pictureLook(left[changedIdx]) : '';
  const alt =
    pictureLook(replacement) !== origLook
      ? replacement
      : PICTURE_POOL.find((p) => pictureLook(p) !== origLook)!;

  const right: (EmojiItem | null)[] = left.map((cell, i) =>
    i === changedIdx ? (removeInstead ? null : alt) : cell,
  );

  const correct = changedIdx + 1;
  const others = Array.from({ length: n }, (_, i) => i + 1).filter((num) => num !== correct);
  const distractors = sample(rng, others, 3);

  return assemble(
    rng,
    'difference',
    d,
    'Sağdaki resimde kaç numaralı yer değişmiş?',
    { type: 'differenceWhere', rows, cols, left, right },
    correct,
    distractors,
    (value) => ({ type: 'number', value }),
    'where-changed',
  );
}

function generateDifferenceIdentical(rng: Rng, d: number): Question {
  const base = makeOrnament(rng, d);
  const baseKey = ornamentKey(base);
  const mutations = shuffle(rng, allSingleDetailMutations(base));

  const distractors: Figure[][] = [];
  const seen = new Set<string>([baseKey]);
  for (const m of mutations) {
    if (distractors.length >= 3) break;
    const k = ornamentKey(m);
    if (!seen.has(k)) {
      seen.add(k);
      distractors.push(m);
    }
  }

  return assemble(
    rng,
    'difference',
    d,
    'Örnekteki resmin tıpatıp aynısı hangisidir?',
    { type: 'ornament', items: base },
    base,
    distractors,
    (items) => ({ type: 'ornament', items }),
    'identical',
  );
}

function generateDifferenceOddOrnament(rng: Rng, d: number): Question {
  const base = makeOrnament(rng, d);
  const baseKey = ornamentKey(base);
  const mutations = shuffle(rng, allSingleDetailMutations(base));
  const odd = mutations.find((m) => ornamentKey(m) !== baseKey) ?? mutations[0];
  // 3 seçenek tıpatıp aynı, 1 seçenek tek ayrıntıda farklı.
  const distractors: Figure[][] = [
    base.map((f) => ({ ...f })),
    base.map((f) => ({ ...f })),
    base.map((f) => ({ ...f })),
  ];

  return assemble(
    rng,
    'difference',
    d,
    'Hangi süsleme diğerlerinden farklıdır?',
    { type: 'odd' },
    odd,
    distractors,
    (items) => ({ type: 'ornament', items }),
    'odd-ornament',
  );
}

const randomCell = (rng: Rng): NonNullable<DiffCell> => {
  const shape = pick(rng, SHAPES);
  return { shape, color: pick(rng, COLORS), rotation: ROTATABLE.includes(shape) ? pick(rng, [0, 90, 180, 270] as const) : 0, scale: 1 };
};

/** Hücreyi görünür biçimde değiştir; zorluk arttıkça daha ince değişiklikler (yön, boyut) de çıkar. */
function change(rng: Rng, cell: DiffCell, d: number): DiffCell {
  if (!cell) return randomCell(rng);
  const kinds = ['shape', 'color', 'remove'];
  if (d >= 4) kinds.push(ROTATABLE.includes(cell.shape) ? 'rotate' : 'scale', 'scale');
  const kind = pick(rng, kinds);
  if (kind === 'remove') return null;
  if (kind === 'shape') {
    const shape = pick(rng, SHAPES.filter((s) => s !== cell.shape));
    return { ...cell, shape, rotation: ROTATABLE.includes(shape) ? cell.rotation : 0 };
  }
  if (kind === 'color')
    return { ...cell, color: pick(rng, COLORS.filter((c) => c !== cell.color && !(WARM.has(c) && WARM.has(cell.color)))) };
  if (kind === 'rotate') return { ...cell, rotation: (((cell.rotation + pick(rng, [90, 180, 270])) % 360) as 0 | 90 | 180 | 270) };
  return { ...cell, scale: 0.6 };
}

export function generateDifference(rng: Rng, d: number): Question {
  const roll = rng();
  if (roll < 0.25) return generateDifferenceWhereChanged(rng, d);
  if (roll < 0.5) return generateDifferenceIdentical(rng, d);
  if (roll < 0.75) return generateDifferenceOddOrnament(rng, d);

  const { rows, cols, k: [kMin, kMax] } = SPEC[d];
  const n = rows * cols;
  const left: DiffCell[] = Array.from({ length: n }, () => (rng() < 0.8 ? randomCell(rng) : null));
  const k = randInt(rng, kMin, kMax);
  const changed = shuffle(rng, Array.from({ length: n }, (_, i) => i)).slice(0, k);
  const right = left.map((c, i) => (changed.includes(i) ? change(rng, c, d) : c));
  const start = randInt(rng, Math.max(1, k - 3), k);
  const distractors = [start, start + 1, start + 2, start + 3].filter((v) => v !== k);
  return assemble(rng, 'difference', d, 'İki resim arasında kaç fark var?',
    { type: 'difference', rows, cols, left, right }, k, distractors, (value) => ({ type: 'number', value }), 'count-diff');
}
