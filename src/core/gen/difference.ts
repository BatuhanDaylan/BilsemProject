import { pick, randInt, shuffle } from '../random';
import type { ColorKey, DiffCell, Question, Rng, ShapeKind } from '../types';
import { assemble, ROTATABLE } from '../generators';

/** Fark Bulma: yan yana iki resim (şekil ızgarası); sağdakinde k hücre farklı. Çocuk farkı sayar. */
const SHAPES: ShapeKind[] = ['circle', 'square', 'triangle', 'star', 'diamond', 'arrow'];
const COLORS: ColorKey[] = ['red', 'blue', 'green', 'orange', 'purple'];
const WARM = new Set<ColorKey>(['red', 'green', 'orange']); // renk körlüğünde karışabilenler birbirine dönüşmez
const SPEC: Record<number, { rows: number; cols: number; k: [number, number] }> = {
  1: { rows: 3, cols: 3, k: [1, 2] },
  2: { rows: 3, cols: 3, k: [2, 3] },
  3: { rows: 3, cols: 4, k: [2, 3] },
  4: { rows: 4, cols: 4, k: [3, 4] },
  5: { rows: 4, cols: 4, k: [3, 5] },
};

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
