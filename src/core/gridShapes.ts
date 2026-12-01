import { pick } from './random';
import type { Grid, Rng } from './types';

/** n×n ızgarada şekil dönüşümleri. Hücre indeksi = r*n + c. */
type Cell = [number, number];

const toCells = (g: Grid): Cell[] => g.lit.map((i) => [Math.floor(i / g.size), i % g.size]);
const fromCells = (size: number, cells: Cell[]): Grid => ({
  size,
  lit: cells.map(([r, c]) => r * size + c).sort((a, b) => a - b),
});

/** Saat yönünde 90°. */
export const rotate90 = (g: Grid): Grid => fromCells(g.size, toCells(g).map(([r, c]) => [c, g.size - 1 - r]));
export const rotate = (g: Grid, times: number): Grid =>
  Array.from({ length: ((times % 4) + 4) % 4 }).reduce<Grid>((acc) => rotate90(acc), g);
/** Sağdaki aynaya yansıma (sol-sağ). */
export const mirror = (g: Grid): Grid => fromCells(g.size, toCells(g).map(([r, c]) => [r, g.size - 1 - c]));

/**
 * Konumdan bağımsız şekil anahtarı: şekli sol üst köşeye kaydırır.
 * Çocuğun gözünde kaydırılmış şekil "aynı şekil"dir; karşılaştırma bununla yapılmalı.
 */
export function shapeKey(g: Grid): string {
  const cells = toCells(g);
  const r0 = Math.min(...cells.map(([r]) => r));
  const c0 = Math.min(...cells.map(([, c]) => c));
  return cells
    .map(([r, c]) => `${r - r0},${c - c0}`)
    .sort()
    .join(' ');
}

/** Şeklin 8 simetri dönüşümünün (4 döndürme × aynalı/aynasız) anahtarları. */
export function allTransformKeys(g: Grid): Set<string> {
  const keys = new Set<string>();
  for (const base of [g, mirror(g)]) for (let k = 0; k < 4; k++) keys.add(shapeKey(rotate(base, k)));
  return keys;
}

const neighbors = (size: number, i: number) => {
  const r = Math.floor(i / size), c = i % size;
  return [
    [r - 1, c],
    [r + 1, c],
    [r, c - 1],
    [r, c + 1],
  ]
    .filter(([y, x]) => y >= 0 && x >= 0 && y < size && x < size)
    .map(([y, x]) => y * size + x);
};

/** Komşu hücreler ekleyerek büyüyen bağlantılı şekil (polimino). */
export function randomPolyomino(rng: Rng, size: number, count: number): Grid {
  const lit = new Set([Math.floor(rng() * size * size)]);
  while (lit.size < count) {
    const frontier = [...lit].flatMap((i) => neighbors(size, i)).filter((i) => !lit.has(i));
    lit.add(pick(rng, frontier));
  }
  return { size, lit: [...lit].sort((a, b) => a - b) };
}

/** Bir hücreyi boş bir komşuya kaydırarak "neredeyse aynı" çeldirici üretir. */
export function nearMiss(rng: Rng, g: Grid): Grid {
  const from = pick(rng, g.lit);
  const rest = g.lit.filter((i) => i !== from);
  const candidates = rest.flatMap((i) => neighbors(g.size, i)).filter((i) => !g.lit.includes(i));
  return { size: g.size, lit: [...rest, pick(rng, candidates)].sort((a, b) => a - b) };
}
