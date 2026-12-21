// Duvar kâğıdı, yapboz, parça kümesi ve yığın gölgesi için üreteçten bağımsız çözücüler.
import type { Choice, EmojiItem, TabEdge, PuzzlePoint, Question } from '../../types';

export const PIECE_VARIANTS = ['wallpaper', 'jigsaw', 'which-pieces', 'stacked'];
const lookOf = (v: EmojiItem) => v.image ?? v.emoji;
type Poly = PuzzlePoint[];

export function pieceChoiceKey(c: Extract<Choice, { type: 'tiles' | 'tabPiece' | 'pieceSet' | 'silhouette' }>): string {
  if (c.type === 'tiles') return `tiles:${c.tiles.map(lookOf).join('|')}`;
  if (c.type === 'tabPiece') return `jigsaw:${c.edges.map((e) => (e ? e.kind + e.out : '-')).join('|')}`;
  if (c.type === 'pieceSet') return `set:${JSON.stringify(c.pieces)}`;
  return `silhouette:${JSON.stringify(c.shapes)}`;
}

/** Görünen hücrelerle çelişmeyen her tekrar kuralı (dönem 2-3) boşluğu nasıl dolduruyorsa o; kurallar anlaşmazsa soru bozuk. */
function wallpaperFits(q: Question, choice: Choice): boolean {
  if (q.stimulus.type !== 'wallpaper' || choice.type !== 'tiles') return false;
  const { size, cells } = q.stimulus;
  const holes = cells.flatMap((v, i) => (v ? [] : [i]));
  if (holes.length !== 4 || holes[1] !== holes[0] + 1 || holes[2] !== holes[0] + size) return false;
  const fills = new Set<string>();
  for (const k of [2, 3])
    for (let a = 0; a < k; a++)
      for (let b = 0; b < k; b++) {
        const seen = new Map<number, string>();
        const cls = (i: number) => (a * Math.floor(i / size) + b * (i % size)) % k;
        if (cells.some((v, i) => v && (seen.get(cls(i)) ?? (seen.set(cls(i), lookOf(v)), lookOf(v))) !== lookOf(v))) continue;
        fills.add(holes.map((i) => seen.get(cls(i))).join('|'));
      }
  return fills.size === 1 && fills.has(choice.tiles.map(lookOf).join('|'));
}

function jigsawFits(q: Question, choice: Choice): boolean {
  if (q.stimulus.type !== 'jigsaw' || choice.type !== 'tabPiece') return false;
  const { cols, pieces } = q.stimulus;
  const all = pieces.map((p) => p ?? choice.edges);
  const meets = (a: TabEdge, b: TabEdge) => !!a && !!b && a.kind === b.kind && a.out !== b.out;
  return pieces.filter((p) => !p).length === 1 && all.every(([top, right, bottom, left], i) => {
    const last = i % cols === cols - 1;
    return (i >= cols || top === null) && (i % cols > 0 || left === null) && (last ? right === null : meets(right, all[i + 1][3])) &&
      (i + cols >= all.length ? bottom === null : meets(bottom, all[i + cols][0]));
  });
}

/** Sarım sayısıyla nokta-çokgen testi. */
function covers(p: Poly, x: number, y: number): boolean {
  let turns = 0;
  for (let i = 0; i < p.length; i++) {
    const [ax, ay] = p[i];
    const [bx, by] = p[(i + 1) % p.length];
    const left = (bx - ax) * (y - ay) - (x - ax) * (by - ay);
    if (ay <= y && by > y && left > 0) turns++;
    if (ay > y && by <= y && left < 0) turns--;
  }
  return turns !== 0;
}
const N = 37;
const samples = (x0: number, y0: number) => Array.from({ length: N * N }, (_, i) => [x0 + ((i % N) * 101.3) / N + 0.7, y0 + (Math.floor(i / N) * 101.3) / N + 0.9] as const);

/** Doğru küme hedefi boşluksuz ve üst üste binmeden kaplar; yanlış kümelerin toplam alanı hedeften açıkça farklıdır. */
function setFits(q: Question, choice: Choice): boolean {
  if (q.stimulus.type !== 'outline' || choice.type !== 'pieceSet') return false;
  const target = q.stimulus.shapes[0].points;
  const points = samples(0, 0);
  const area = (p: Poly) => Math.abs(p.reduce((t, [x, y], i) => t + x * p[(i + 1) % p.length][1] - y * p[(i + 1) % p.length][0], 0)) / 2;
  const goal = area(target);
  const sum = choice.pieces.reduce((t, p) => t + area(p), 0);
  if (Math.abs(sum - goal) / goal >= 0.06) return false;
  const exact = points.filter(([x, y]) => choice.pieces.filter((p) => covers(p, x, y)).length === (covers(target, x, y) ? 1 : 0)).length;
  if (exact / points.length < 0.985) throw new Error('parça kümesi ne tam kaplıyor ne açıkça yanlış');
  return true;
}

function stackFits(q: Question, choice: Choice): boolean {
  if (q.stimulus.type !== 'outline' || choice.type !== 'silhouette') return false;
  const filled = (polys: Poly[]) => {
    const all = polys.flat();
    return samples(Math.min(...all.map((p) => p[0])), Math.min(...all.map((p) => p[1]))).map(([x, y]) => polys.some((p) => covers(p, x, y)));
  };
  const a = filled(q.stimulus.shapes.map((s) => s.points));
  const b = filled(choice.shapes);
  const gap = a.filter((v, i) => v !== b[i]).length / a.filter((v, i) => v || b[i]).length;
  if (gap > 0.01 && gap < 0.07) throw new Error(`gölgeler ayırt edilemeyecek kadar yakın: ${gap}`);
  return gap <= 0.01;
}

export function piecesFits(q: Question, choice: Choice): boolean {
  if (q.variant === 'wallpaper') return wallpaperFits(q, choice);
  if (q.variant === 'jigsaw') return jigsawFits(q, choice);
  if (q.variant === 'which-pieces') return setFits(q, choice);
  return stackFits(q, choice);
}

test('yapboz çözücüsü: yalnız karşılıklı tırnak uyar', () => {
  const e = (kind: 'round' | 'square', out: boolean) => ({ kind, out });
  const q = { variant: 'jigsaw', stimulus: { type: 'jigsaw', cols: 2, color: 'red', pieces: [null, [null, null, null, e('round', false)]] } } as unknown as Question;
  const piece = (right: TabEdge): Choice => ({ type: 'tabPiece', edges: [null, right, null, null], color: 'red' });
  expect(piecesFits(q, piece(e('round', true)))).toBe(true);
  expect(piecesFits(q, piece(e('round', false)))).toBe(false);
  expect(piecesFits(q, piece(e('square', true)))).toBe(false);
});
