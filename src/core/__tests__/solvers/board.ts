// Tahta → kuşbakışı plan: üreteçten bağımsız çözücü.
import type { BoardItem, Choice, Question } from '../../types';

/** Tepeden görünen iz. */
const topOf = (v: BoardItem | null) =>
  !v ? '-' : 'picture' in v ? (v.picture.image ?? v.picture.emoji) : `${{ cube: 'kare', pyramid: 'kare+çarpı', cylinder: 'daire', cone: 'daire+nokta' }[v.solid]}:${v.color}`;

export const planKey = (c: { cols: number; cells: (BoardItem | null)[] }) => `plan:${c.cols}:${c.cells.map(topOf).join('|')}`;

/**
 * Ekrandaki (x, y) yerinden tahtaya geri döner: kırmızı kenar sol-ön kenardır, kenar boyunca soldan sağa sütun, ona uzaklık
 * satırdır. Planda aynı nesne kırmızı kenara (alta) aynı uzaklıkta ve aynı sütunda olmalı.
 */
export function boardFits(q: Question, choice: Choice): boolean {
  if (q.stimulus.type !== 'board' || choice.type !== 'boardPlan') return false;
  const { rows, cols, cells } = q.stimulus;
  if (choice.rows !== rows || choice.cols !== cols || choice.cells.length !== cells.length) return false;
  const things = cells.filter(Boolean).map(topOf);
  if (new Set(things).size !== things.length) return false; // iki nesne aynı görünmesin
  return cells.every((v, i) => {
    const [x, y] = [(i % cols) - Math.floor(i / cols), (i % cols) + Math.floor(i / cols)];
    const [along, fromEdge] = [(x + y) / 2, rows - 1 - (y - x) / 2];
    return topOf(choice.cells[(rows - 1 - fromEdge) * cols + along]) === topOf(v);
  });
}

test('kırmızı kenardaki nesne planda alt satırda kalır', () => {
  const a = { solid: 'cube', color: 'red' } as const;
  const b = { solid: 'cone', color: 'blue' } as const;
  const q = { stimulus: { type: 'board', rows: 2, cols: 2, cells: [a, null, b, null] } } as unknown as Question;
  const plan = (cells: (BoardItem | null)[]): Choice => ({ type: 'boardPlan', rows: 2, cols: 2, cells });
  expect(boardFits(q, plan([a, null, b, null]))).toBe(true);
  expect(boardFits(q, plan([b, null, a, null]))).toBe(false);
  expect(boardFits(q, plan([null, a, null, b]))).toBe(false);
});
