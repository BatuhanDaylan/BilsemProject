import { assemble } from '../generators';
import { pick, randInt, sample, shuffle } from '../random';
import type { ColorKey, EmojiItem, TabEdge, TabKind, TabPiece, PuzzlePoint, Question, Rng, StackedShape } from '../types';
import { PICTURE_POOL } from './picturePool';

type Poly = PuzzlePoint[];
const COLORS: readonly ColorKey[] = ['red', 'blue', 'green', 'orange', 'purple'];

// --- Duvar kâğıdı -----------------------------------------------------------
export function generateWallpaper(rng: Rng, d: number): Question {
  const size = d <= 3 ? 5 : 6;
  const period = d <= 2 ? 2 : 3;
  const items = sample(rng, PICTURE_POOL, period);
  // Satır, sütun ya da çapraz tekrar: hücre = (a·satır + b·sütun) mod dönem.
  const [a, b] = pick(rng, d <= 1 ? ([[1, 1]] as const) : ([[1, 1], [1, 0], [0, 1], [1, period - 1]] as const));
  const at = (r: number, c: number) => items[(a * r + b * c) % period];
  const hole: [number, number] = [randInt(rng, 1, size - 3), randInt(rng, 1, size - 3)];
  const block = (dr: number, dc: number) => [0, 1, 2, 3].map((i) => at(hole[0] + dr + (i >> 1), hole[1] + dc + (i % 2)));
  const correct = block(0, 0);
  const edits = shuffle(rng, correct.flatMap((old, i) => items.filter((it) => it !== old).map((it) => correct.map((v, j) => (j === i ? it : v)))));
  const swaps = shuffle(rng, [[0, 1], [0, 2], [1, 3], [2, 3]]).map(([p, q]) => correct.map((v, i) => (i === p ? correct[q] : i === q ? correct[p] : v)));
  const look = (tiles: EmojiItem[]) => tiles.map((t) => items.indexOf(t)).join();
  const pool: EmojiItem[][] = [];
  // Kaymış desen yakın çeldiricidir (kural doğru, yer yanlış).
  for (const v of [b ? block(0, 1) : block(1, 0), edits[0], swaps[0], ...edits])
    if (pool.length < 3 && ![correct, ...pool].some((o) => look(o) === look(v))) pool.push(v);
  const cells = Array.from({ length: size * size }, (_, i) => {
    const [r, c] = [Math.floor(i / size), i % size];
    return r >= hole[0] && r <= hole[0] + 1 && c >= hole[1] && c <= hole[1] + 1 ? null : at(r, c);
  });
  return assemble(rng, 'closure', d, 'Duvar kâğıdındaki boşluğa hangisi gelir?', { type: 'wallpaper', size, cells }, correct, pool,
    (tiles) => ({ type: 'tiles', tiles }), 'wallpaper');
}

// --- Yapboz kenarları -------------------------------------------------------
const KINDS: readonly TabKind[] = ['round', 'square', 'triangle'];
const fit = (e: TabEdge): TabEdge => e && { kind: e.kind, out: !e.out };

export function generateJigsaw(rng: Rng, d: number): Question {
  const cols = 3;
  const rows = d <= 2 ? 2 : 3;
  const edge = (): TabEdge => ({ kind: pick(rng, KINDS), out: rng() < 0.5 });
  const pieces: TabPiece[] = [];
  for (let i = 0; i < rows * cols; i++) {
    const [r, c] = [Math.floor(i / cols), i % cols];
    pieces.push([
      r === 0 ? null : fit(pieces[i - cols][2]),
      c === cols - 1 ? null : edge(),
      r === rows - 1 ? null : edge(),
      c === 0 ? null : fit(pieces[i - 1][1]),
    ]);
  }
  // Kolayda köşe (iki düz kenar), zorda orta parça.
  const flats = (p: TabPiece) => p.filter((e) => !e).length;
  const wanted = pieces.map((_, i) => i).filter((i) => (d <= 2 ? flats(pieces[i]) === 2 : d < 5 || flats(pieces[i]) === 0));
  const hole = pick(rng, wanted.length > 0 ? wanted : [0]);
  const correct = pieces[hole];
  const near = correct.flatMap((e, side) => {
    const other: TabEdge[] = e ? [fit(e), ...KINDS.filter((k) => k !== e.kind).map((kind) => ({ kind, out: e.out }))] : [];
    return other.map((v) => correct.map((old, i) => (i === side ? v : old)) as TabPiece);
  });
  const color = pick(rng, COLORS);
  return assemble(rng, 'puzzle', d, 'Boşluğa hangi parça girer?',
    { type: 'jigsaw', cols, pieces: pieces.map((p, i) => (i === hole ? null : p)), color }, correct, sample(rng, near, 3),
    (edges) => ({ type: 'tabPiece', edges, color }), 'jigsaw');
}

// --- Çokgen yardımcıları ----------------------------------------------------
const area = (p: Poly) => Math.abs(p.reduce((s, [x, y], i) => s + x * p[(i + 1) % p.length][1] - p[(i + 1) % p.length][0] * y, 0)) / 2;
const middle = (p: Poly): PuzzlePoint => [p.reduce((s, v) => s + v[0], 0) / p.length, p.reduce((s, v) => s + v[1], 0) / p.length];
const scale = (p: Poly, k: number): Poly => {
  const [mx, my] = middle(p);
  return p.map(([x, y]) => [mx + (x - mx) * k, my + (y - my) * k]);
};

/** Dışbükey çokgeni (px,py) noktasından geçen, verilen açıdaki doğruyla ikiye böler. */
function cut(p: Poly, [px, py]: PuzzlePoint, angle: number): [Poly, Poly] {
  const side = ([x, y]: PuzzlePoint) => (x - px) * Math.sin(angle) - (y - py) * Math.cos(angle);
  const halves: [Poly, Poly] = [[], []];
  p.forEach((u, i) => {
    const v = p[(i + 1) % p.length];
    const [su, sv] = [side(u), side(v)];
    halves[su >= 0 ? 0 : 1].push(u);
    if (su >= 0 !== sv >= 0) {
      const t = su / (su - sv);
      const m: PuzzlePoint = [u[0] + (v[0] - u[0]) * t, u[1] + (v[1] - u[1]) * t];
      halves[0].push(m);
      halves[1].push(m);
    }
  });
  return halves;
}

const regular = (n: number, r: number, turn = -Math.PI / 2, inner = r): Poly =>
  Array.from({ length: inner === r ? n : n * 2 }, (_, i) => {
    const k = inner === r ? n : n * 2;
    const rad = inner !== r && i % 2 ? inner : r;
    return [50 + rad * Math.cos(turn + (i * 2 * Math.PI) / k), 50 + rad * Math.sin(turn + (i * 2 * Math.PI) / k)];
  });

// --- Hangi parçalardan ------------------------------------------------------
const TARGETS: readonly Poly[] = [
  regular(5, 48),
  regular(6, 48),
  regular(8, 48),
  [[8, 8], [92, 8], [92, 92], [8, 92]],
  [[50, 4], [92, 42], [92, 94], [8, 94], [8, 42]],
  [[28, 12], [72, 12], [96, 88], [4, 88]],
  [[50, 4], [97, 90], [3, 90]],
];

export function generateWhichPieces(rng: Rng, d: number): Question {
  const target = pick(rng, TARGETS);
  const total = area(target);
  const count = d <= 2 ? 2 : d <= 4 ? 3 : 4;
  let pieces: Poly[] = [target];
  for (let t = 0; t < 60 && pieces.length < count; t++) {
    const big = pieces.reduce((m, p) => (area(p) > area(m) ? p : m));
    const [mx, my] = middle(big);
    const parts = cut(big, [mx + randInt(rng, -8, 8), my + randInt(rng, -8, 8)], (randInt(rng, 0, 11) * Math.PI) / 12);
    // Çok ince ya da küçük parça seçilemez.
    if (parts.every((p) => p.length >= 3 && area(p) > total * 0.14)) pieces = [...pieces.filter((p) => p !== big), ...parts];
  }
  for (const angle of [0.3, 1.9, 0.9]) {
    if (pieces.length >= count) break;
    const big = pieces.reduce((m, p) => (area(p) > area(m) ? p : m));
    pieces = [...pieces.filter((p) => p !== big), ...cut(big, middle(big), angle)];
  }
  // Çeldiricilerin toplam alanı hedeften en az %8 farklı: başka dizilişle bile hedefi kaplayamaz.
  const order = shuffle(rng, pieces.map((_, i) => i));
  const change = (i: number, k: number) => pieces.map((p, j) => (j === i ? scale(p, k) : p));
  const shrink = order.map((i) => change(i, 0.55));
  const missing = pieces.length > 2 ? [pieces.filter((_, i) => i !== order[1])] : [];
  // Fazla parça: en küçüğün kopyası, kendi yönünde dışarıda durur. Böylece doğru küme hep "en dolu" şık olmaz.
  const small = pieces.reduce((m, p) => (area(p) < area(m) ? p : m));
  const [ox, oy] = [middle(small)[0] - 50, middle(small)[1] - 50];
  const push = 66 / Math.max(1, Math.hypot(ox, oy));
  const extra = [...pieces, small.map(([x, y]): PuzzlePoint => [x + ox * push, y + oy * push])];
  const others = [...missing, ...shrink].slice(0, 2);
  return assemble(rng, 'assemble', d, 'Bu şekil hangi parçalardan yapılmıştır?', { type: 'outline', shapes: [{ points: target, color: pick(rng, COLORS) }] },
    pieces, [extra, ...others], (polys) => ({ type: 'pieceSet', pieces: polys }), 'which-pieces');
}

// --- Üst üste şekillerin gölgesi --------------------------------------------
const SHAPES: readonly Poly[] = [
  regular(3, 30),
  regular(4, 30, Math.PI / 4),
  regular(40, 25),
  regular(6, 27, 0),
  regular(5, 32, -Math.PI / 2, 14),
  [[42, 22], [58, 22], [58, 42], [78, 42], [78, 58], [58, 58], [58, 78], [42, 78], [42, 58], [22, 58], [22, 42], [42, 42]],
];

const inside = (p: Poly, x: number, y: number) => {
  let odd = false;
  p.forEach(([ax, ay], i) => {
    const [bx, by] = p[(i + 1) % p.length];
    if (ay > y !== by > y && x < ax + ((y - ay) * (bx - ax)) / (by - ay)) odd = !odd;
  });
  return odd;
};

const GRID = 30;
/** Silüetin sınır kutusuna oturtulmuş örnekleri: kaydırma farkı sayılmaz. */
function raster(polys: Poly[]): boolean[] {
  const xs = polys.flat().map((p) => p[0]);
  const ys = polys.flat().map((p) => p[1]);
  const [x0, y0] = [Math.min(...xs), Math.min(...ys)];
  const step = 100 / GRID;
  return Array.from({ length: GRID * GRID }, (_, i) =>
    polys.some((p) => inside(p, x0 + ((i % GRID) + 0.5) * step, y0 + (Math.floor(i / GRID) + 0.5) * step)));
}
const differs = (a: boolean[], b: boolean[]) => a.filter((v, i) => v !== b[i]).length / a.filter((v, i) => v || b[i]).length >= 0.1;

function stackQuestion(rng: Rng, d: number): Question | null {
  const count = d <= 2 ? 2 : d <= 4 ? 3 : 4;
  const kinds = sample(rng, SHAPES.map((_, i) => i), count);
  const place = (kind: number, [x, y]: PuzzlePoint): Poly => SHAPES[kind].map(([px, py]) => [px - 50 + x, py - 50 + y]);
  const step = (from: PuzzlePoint): PuzzlePoint => {
    const angle = (randInt(rng, 0, 11) * Math.PI) / 6;
    return [from[0] + 30 * Math.cos(angle), from[1] + 30 * Math.sin(angle)];
  };
  const spots: PuzzlePoint[] = [[50, 50]];
  while (spots.length < count) spots.push(step(pick(rng, spots)));
  const build = (ks: number[], ps: PuzzlePoint[]) => ks.map((k, i) => place(k, ps[i]));
  const shapes = build(kinds, spots);
  const wide = (axis: 0 | 1) => Math.max(...shapes.flat().map((p) => p[axis])) - Math.min(...shapes.flat().map((p) => p[axis]));
  if (wide(0) > 100 || wide(1) > 100) return null;

  const candidates: Poly[][] = [shapes.map((s) => s.map(([x, y]) => [100 - x, y]))];
  const free = SHAPES.map((_, i) => i).filter((i) => !kinds.includes(i));
  for (const at of shuffle(rng, kinds.map((_, i) => i))) {
    candidates.push(build(kinds.map((k, i) => (i === at ? pick(rng, free) : k)), spots));
    if (at > 0) candidates.push(build(kinds, spots.map((p, i) => (i === at ? step(spots[0]) : p))));
  }
  const used = [raster(shapes)];
  const pool: Poly[][] = [];
  for (const v of [...candidates, ...free.map((k) => build([k, ...kinds.slice(1)], spots))]) {
    if (pool.length === 3) break;
    const r = raster(v);
    if (used.some((o) => !differs(o, r))) continue;
    used.push(r);
    pool.push(v);
  }
  if (pool.length < 3) return null;
  const colors = shuffle(rng, COLORS);
  const stacked: StackedShape[] = shapes.map((points, i) => ({ points, color: colors[i] }));
  return assemble(rng, 'shadow', d, 'Üst üste duran şekillerin gölgesi hangisidir?', { type: 'outline', shapes: stacked }, shapes, pool,
    (polys) => ({ type: 'silhouette', shapes: polys }), 'stacked');
}

export function generateStacked(rng: Rng, d: number): Question {
  for (let t = 0; t < 40; t++) {
    const q = stackQuestion(rng, d);
    if (q) return q;
  }
  // Sabit RNG yedeği: altın oran adımlarıyla dengeli dağılan sıra.
  let n = 0;
  for (;;) {
    const q = stackQuestion(() => (n = (n + 0.618034) % 1), d);
    if (q) return q;
  }
}
