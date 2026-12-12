import { pick, shuffle } from '../random';
import type { Grid, Question, Rng } from '../types';
import { assemble } from '../generators';
import { sampleCubeHeights } from './cubes';

/**
 * Kuşbakışı / yandan görünüş: izometrik küp yapısı; seçenekler ızgara. İzometrik çizimde "yukarı" ve "yan" yönü
 * yoruma açık olduğu için doğru seçenek döndürme/aynalamadan bağımsız tektir: çeldiriciler hiçbir yönden doğru değil.
 * d1-3: yukarıdan ayak izi; d4-5: yandan silüet.
 */
const key = (g: Grid) => `${g.size}:${[...g.lit].sort((a, b) => a - b).join(',')}`;

/** Kare ızgaranın 8 simetrisi (döndürme + ayna) altında kanonik anahtar. */
function d4Key(g: Grid): string {
  const n = g.size;
  const keys: string[] = [];
  let cells = g.lit.map((i) => [Math.floor(i / n), i % n] as [number, number]);
  for (let k = 0; k < 4; k++) {
    cells = cells.map(([r, c]) => [c, n - 1 - r]);
    keys.push(key({ size: n, lit: cells.map(([r, c]) => r * n + c) }));
    keys.push(key({ size: n, lit: cells.map(([r, c]) => r * n + (n - 1 - c)) }));
  }
  return keys.sort()[0];
}

const footprint = (h: number[][]): Grid => ({
  size: h.length,
  lit: h.flatMap((row, r) => row.flatMap((v, c) => (v > 0 ? [r * h.length + c] : []))),
});

/** Sütun yükseklikleri → n×n ızgarada alttan dolan silüet. */
const silhouette = (cols: number[], n: number): Grid => ({
  size: n,
  lit: cols.flatMap((hgt, c) => Array.from({ length: hgt }, (_, k) => (n - 1 - k) * n + c)),
});

function topQuestion(rng: Rng, d: number): Question {
  const h = sampleCubeHeights(rng, d);
  const correct = footprint(h);
  const n = correct.size;
  const target = d4Key(correct);
  const pool: Grid[] = [];
  const seen = new Set([key(correct)]);
  const classes = new Set([target]);
  const toggle = (lit: number[], i: number) => (lit.includes(i) ? lit.filter((x) => x !== i) : [...lit, i]);
  const cells = Array.from({ length: n * n }, (_, i) => i);
  // Önce tek hücre farkı, sonra iki hücre; aynı simetri sınıfından ikinci çeldirici alınmaz (mümkünse).
  const candidates = [
    ...shuffle(rng, cells).map((i) => toggle(correct.lit, i)),
    ...shuffle(rng, cells).flatMap((i) => shuffle(rng, cells).filter((j) => j > i).map((j) => toggle(toggle(correct.lit, i), j))),
  ];
  for (const strict of [true, false]) {
    for (const lit of candidates) {
      if (pool.length === 3) break;
      const g: Grid = { size: n, lit: [...lit].sort((a, b) => a - b) };
      const k = d4Key(g);
      if (!g.lit.length || seen.has(key(g)) || k === target || (strict && classes.has(k))) continue;
      seen.add(key(g));
      classes.add(k);
      pool.push(g);
    }
  }
  return assemble(rng, 'topview', d, 'Bu yapıya yukarıdan bakınca hangisini görürsün?',
    { type: 'cubes', heights: h, view: 'top' }, correct, pool, (grid) => ({ type: 'grid', grid }), 'top');
}

function sideQuestion(rng: Rng, d: number): Question {
  const h = sampleCubeHeights(rng, d);
  const n = h.length;
  const a = h[0].map((_, c) => Math.max(...h.map((row) => row[c])));
  const b = h.map((row) => Math.max(...row));
  const views = [a, b, [...a].reverse(), [...b].reverse()].map((v) => key(silhouette(v, n)));
  const correct = silhouette(pick(rng, [a, b]), n);
  const pool: Grid[] = [];
  const seen = new Set(views);
  const base = pick(rng, [a, b]);
  const variants: number[][] = [];
  for (let i = 0; i < n; i++)
    for (const delta of [-1, 1, -2, 2]) {
      const v = [...base];
      v[i] += delta;
      if (v[i] >= 1 && v[i] <= n) variants.push(v);
    }
  for (let i = 0; i < n; i++)
    for (let j = i + 1; j < n; j++) {
      const v = [...base];
      [v[i], v[j]] = [v[j], v[i]];
      variants.push(v.map((x) => Math.min(n, x + 1)));
    }
  for (const v of shuffle(rng, variants)) {
    if (pool.length === 3) break;
    const g = silhouette(v, n);
    if (seen.has(key(g))) continue;
    seen.add(key(g));
    pool.push(g);
  }
  return assemble(rng, 'topview', d, 'Bu yapıya yanlardan birinden bakınca hangisini görebilirsin?',
    { type: 'cubes', heights: h, view: 'side' }, correct, pool, (grid) => ({ type: 'grid', grid }), 'side');
}

export function generateTopview(rng: Rng, d: number): Question {
  return d >= 4 ? sideQuestion(rng, d) : topQuestion(rng, d);
}
