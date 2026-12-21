import { assemble } from '../generators';
import { pick, randInt, sample, shuffle } from '../random';
import type { BoardItem, ColorKey, Question, Rng, SolidKind } from '../types';
import { PICTURE_POOL } from './picturePool';

/**
 * Tahtadaki nesnelerin tepeden görünüşü. Yön kırmızı kenarla sabittir (çizimde sol-ön kenar = planda alt kenar),
 * bu yüzden çevrilmiş ve aynalanmış planlar yanlıştır.
 */
const SOLIDS: readonly SolidKind[] = ['cube', 'cylinder', 'cone', 'pyramid'];
const COLORS: readonly ColorKey[] = ['red', 'blue', 'green', 'orange', 'purple'];
type Cells = (BoardItem | null)[];

export function generateBoardQuestion(rng: Rng, d: number, solids: boolean): Question {
  const [rows, cols] = solids && d <= 2 ? [1, 3] : d <= 3 ? [2, 3] : [3, 3];
  const count = solids ? [3, 3, 4, 4, 5][d - 1] : [3, 3, 4, 5, 6][d - 1];
  const colors = shuffle(rng, COLORS);
  const pictures = sample(rng, PICTURE_POOL, count);
  // İlk iki cisim farklı türden: sıra değişince resim de değişsin.
  const kinds = shuffle(rng, SOLIDS);
  const things: BoardItem[] = Array.from({ length: count }, (_, i) =>
    solids ? { solid: i < 4 ? kinds[i] : pick(rng, SOLIDS), color: colors[i] } : { picture: pictures[i] },
  );
  const cells: Cells = new Array<BoardItem | null>(rows * cols).fill(null);
  sample(rng, cells.map((_, i) => i), count).forEach((at, i) => (cells[at] = things[i]));

  const swap = (a: number, b: number): Cells => cells.map((v, i) => (i === a ? cells[b] : i === b ? cells[a] : v));
  const full = cells.flatMap((v, i) => (v ? [i] : []));
  const flips: Cells[] = [
    cells.map((_, i) => cells[Math.floor(i / cols) * cols + (cols - 1 - (i % cols))]),
    cells.map((_, i) => cells[(rows - 1 - Math.floor(i / cols)) * cols + (i % cols)]),
  ];
  const moves = shuffle(rng, full.flatMap((a) => cells.flatMap((_, b) => (b !== a && (cells[b] === null || b > a) ? [swap(a, b)] : []))));
  const kindChanges = solids
    ? shuffle(rng, full.flatMap((at) => SOLIDS.map((solid) => cells.map((v, i) => (i === at && v && 'solid' in v ? { ...v, solid } : v)))))
    : [];

  const seen = new Set([JSON.stringify(cells)]);
  const pool: Cells[] = [];
  const take = (list: Cells[], max: number) => {
    for (const v of list) {
      if (max === 0 || pool.length === 3) return;
      if (seen.has(JSON.stringify(v))) continue;
      seen.add(JSON.stringify(v));
      pool.push(v);
      max--;
    }
  };
  take(kindChanges, 1);
  take(shuffle(rng, flips), randInt(rng, 0, 1));
  take(moves, 3);
  return assemble(rng, 'topview', d,
    solids ? 'Cisimlere tam tepeden bakınca hangisi görünür? Kırmızı kenara dikkat et.' : 'Bu yerin kuşbakışı haritası hangisidir? Kırmızı kenara dikkat et.',
    { type: 'board', rows, cols, cells }, cells, pool, (v) => ({ type: 'boardPlan', rows, cols, cells: v }), solids ? 'objects-top' : 'map');
}
