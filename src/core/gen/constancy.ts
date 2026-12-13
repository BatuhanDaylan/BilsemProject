import { pick, shuffle } from '../random';
import type { Cell, Question, Rng } from '../types';
import { assemble } from '../generators';

/**
 * Biçim Sabitliği: hedef şeklin (kiral polyomino) büyütülmüş/küçültülmüş ve döndürülmüş hâlini bul.
 * Çeldiriciler: aynası ve bir karesi yer değiştirmiş biçimler. d1-2 döndürme yok, yalnızca ölçek.
 */
const SIZE = [4, 5, 5, 6, 7];

const norm = (cells: Cell[]): Cell[] => {
  const r0 = Math.min(...cells.map(([r]) => r));
  const c0 = Math.min(...cells.map(([, c]) => c));
  return cells.map(([r, c]) => [r - r0, c - c0] as Cell).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
};
const key = (cells: Cell[]) => norm(cells).map(([r, c]) => `${r}.${c}`).join(',');
const rot = (cells: Cell[]): Cell[] => cells.map(([r, c]) => [c, -r] as Cell);
const rotN = (cells: Cell[], k: number) => Array.from({ length: k }).reduce<Cell[]>((acc) => rot(acc), cells);
const mirror = (cells: Cell[]): Cell[] => cells.map(([r, c]) => [r, -c] as Cell);
const rotKeys = (cells: Cell[]) => [0, 1, 2, 3].map((k) => key(rotN(cells, k)));

const neighbors = ([r, c]: Cell): Cell[] => [[r + 1, c], [r - 1, c], [r, c + 1], [r, c - 1]];
const has = (cells: Cell[], [r, c]: Cell) => cells.some(([a, b]) => a === r && b === c);

function connected(cells: Cell[]): boolean {
  const seen: Cell[] = [cells[0]];
  for (let i = 0; i < seen.length; i++)
    for (const nb of neighbors(seen[i])) if (has(cells, nb) && !has(seen, nb)) seen.push(nb);
  return seen.length === cells.length;
}

function grow(rng: Rng, m: number): Cell[] {
  const cells: Cell[] = [[0, 0]];
  while (cells.length < m) {
    const nb = pick(rng, neighbors(pick(rng, cells)));
    if (!has(cells, nb)) cells.push(nb);
  }
  return norm(cells);
}

const chiral = (cells: Cell[]) => !rotKeys(cells).includes(key(mirror(cells)));

export function generateConstancy(rng: Rng, d: number): Question {
  const m = SIZE[d - 1];
  let target: Cell[] = [[0, 0], [1, 0], [2, 0], [2, 1]]; // L: kiral yedek
  for (let t = 0; t < 200; t++) {
    const s = grow(rng, m);
    if (chiral(s)) {
      target = s;
      break;
    }
  }
  const turns = () => (d <= 2 ? 0 : pick(rng, [1, 2, 3]));
  // Küçük ölçek kutunun ~%40'ından aşağı inmesin: ayna çeldiricisi küçük çizimde ayırt edilemiyordu.
  const scales = d <= 2 ? [0.7, 1.55] : [0.7, 0.85, 1.35, 1.6];
  const targetKeys = new Set(rotKeys(target));

  const correct = { cells: norm(rotN(target, turns())), scale: pick(rng, scales) };
  const pool: { cells: Cell[]; scale: number }[] = [{ cells: norm(rotN(mirror(target), turns())), scale: pick(rng, scales) }];
  // Bir kareyi başka bir yere taşı (bağlı kalsın, hedefin hiçbir döndürmesine eşit olmasın).
  const seen = new Set([key(correct.cells) + correct.scale, key(pool[0].cells) + pool[0].scale]);
  for (let t = 0; t < 400 && pool.length < 3; t++) {
    const from = pick(rng, target);
    const rest = target.filter((c) => c !== from);
    const to = pick(rng, neighbors(pick(rng, rest)));
    if (has(target, to)) continue;
    const cells = [...rest, to];
    if (!connected(cells) || targetKeys.has(key(cells))) continue;
    const option = { cells: norm(rotN(cells, turns())), scale: pick(rng, scales) };
    const k = key(option.cells) + option.scale;
    if (seen.has(k)) continue;
    seen.add(k);
    pool.push(option);
  }
  // Yönerge tipe göre: doğru seçenek küçültülmüş de olabilir; d≤2'de dönme yok.
  const ask = d <= 2
    ? 'Hangisi aynı şeklin büyütülmüş ya da küçültülmüş hâli?'
    : 'Hangisi aynı şeklin büyütülmüş ya da küçültülmüş, döndürülmüş hâli?';
  return assemble(rng, 'constancy', d, ask,
    { type: 'constancy', cells: target }, correct, shuffle(rng, pool), (o) => ({ type: 'scaledShape', ...o }),
    d <= 2 ? 'scale' : 'scale-rotate');
}
