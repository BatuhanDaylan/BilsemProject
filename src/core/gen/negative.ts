import { pick, sample } from '../random';
import type { Grid, Question, Rng } from '../types';
import { assemble } from '../generators';

/** Negatif Şekil: boyalı kutular boşalır, boş kutular boyanır. Hangisi olur? */
const SIZE = [3, 3, 4, 4, 5];
const key = (g: Grid) => `${g.size}:${[...g.lit].sort((a, b) => a - b).join(',')}`;
const sorted = (size: number, lit: number[]): Grid => ({ size, lit: [...lit].sort((a, b) => a - b) });

export function generateNegative(rng: Rng, d: number): Question {
  const size = SIZE[d - 1];
  const all = Array.from({ length: size * size }, (_, i) => i);
  const half = Math.round((size * size) / 2);
  const original = sorted(size, sample(rng, all, pick(rng, [half - 1, half, half + 1])));
  const invert = (g: Grid) => sorted(size, all.filter((i) => !g.lit.includes(i)));
  const toggle = (g: Grid, i: number) => sorted(size, g.lit.includes(i) ? g.lit.filter((x) => x !== i) : [...g.lit, i]);
  const flip = (g: Grid) => sorted(size, g.lit.map((i) => Math.floor(i / size) * size + (size - 1 - (i % size))));

  const correct = invert(original);
  const seen = new Set([key(correct)]);
  const pool: Grid[] = [];
  const add = (g: Grid) => {
    if (pool.length < 3 && g.lit.length && !seen.has(key(g))) {
      seen.add(key(g));
      pool.push(g);
    }
  };
  // Zorlukla çeldiriciler incelir: d1-2 aslı ve aynası; d3+ tek kutu hatalı terslerin ağırlığı artar.
  if (d <= 3) add(original);
  add(flip(correct));
  for (const i of sample(rng, all, all.length)) add(toggle(correct, i));
  return assemble(rng, 'negative', d, 'Boyalı kutular boşalır, boş kutular boyanır. Hangisi olur?',
    { type: 'negative', grid: original }, correct, pool, (grid) => ({ type: 'grid', grid }), 'invert-grid');
}
