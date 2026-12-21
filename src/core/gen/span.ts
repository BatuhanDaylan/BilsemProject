import { pick, randInt, sample, shuffle } from '../random';
import type { ColorKey, Figure, Grid, PathMarker, Question, Rng, ShapeKind } from '../types';
import { assemble } from '../generators';

/**
 * Konum Hafızası (WNV "Uzamsal Kapsam" benzeri):
 * - order-recall: numaralı sırayı hatırlama
 * - marked-cells: işaretli kutuları hatırlama
 * - shape-places: belirli bir şeklin yerini hatırlama
 * - single-place: tek işaretli kutuyu hatırlama
 * - lost-place: ezberden sonra bir kutu eksik gösterilir; kaybolanı bulma
 */
const key = (order: number[]) => order.join(',');
const gridKey = (g: Grid) => g.lit.join(',');

const SPAN_SHAPES: readonly ShapeKind[] = ['circle', 'square', 'triangle', 'star', 'diamond'];
const SPAN_COLORS: readonly ColorKey[] = ['red', 'blue', 'green', 'orange', 'purple'];
const SPAN_MARKERS: readonly PathMarker[] = ['circle', 'star'];

const COLOR_CAP: Record<ColorKey, string> = {
  red: 'Kırmızı',
  blue: 'Mavi',
  green: 'Yeşil',
  orange: 'Turuncu',
  purple: 'Mor',
};
const SHAPE_NOM: Record<ShapeKind, string> = {
  circle: 'daire',
  square: 'kare',
  triangle: 'üçgen',
  star: 'yıldız',
  diamond: 'elmas',
  arrow: 'ok',
  pentagon: 'beşgen',
  hexagon: 'altıgen',
  stepArrow: 'kıvrık ok',
};

function generateOrderRecall(rng: Rng, d: number): Question {
  const size = d <= 2 ? 3 : 4;
  const count = [2, 3, 3, 4, 5][d - 1];
  const memorizeMs = Math.ceil((2500 + 700 * count) / 1000) * 1000;
  const order = sample(rng, Array.from({ length: size * size }, (_, i) => i), count);

  const candidates: number[][] = [];
  for (let i = 0; i < count; i++)
    for (let j = i + 1; j < count; j++) {
      const o = [...order];
      [o[i], o[j]] = [o[j], o[i]];
      candidates.push(o);
    }
  for (let i = 0; i < count; i++) {
    const r = Math.floor(order[i] / size);
    const c = order[i] % size;
    for (const [dr, dc] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) {
      const nr = r + dr;
      const nc = c + dc;
      const to = nr * size + nc;
      if (nr < 0 || nc < 0 || nr >= size || nc >= size || order.includes(to)) continue;
      const o = [...order];
      o[i] = to;
      candidates.push(o);
    }
  }
  const mirror = order.map((i) => Math.floor(i / size) * size + (size - 1 - (i % size)));

  const seen = new Set([key(order)]);
  const distractors: number[][] = [];
  const add = (o: number[]) => {
    if (distractors.length < 3 && !seen.has(key(o))) {
      seen.add(key(o));
      distractors.push(o);
    }
  };
  add(mirror);
  const swaps = shuffle(rng, candidates.slice(0, (count * (count - 1)) / 2));
  const moves = shuffle(rng, candidates.slice((count * (count - 1)) / 2));
  if (swaps.length) add(swaps[0]);
  if (moves.length) add(moves[randInt(rng, 0, moves.length - 1)]);
  [...swaps, ...moves].forEach(add);

  return assemble(rng, 'span', d, 'Kutular hangi sırayla yanmıştı?',
    { type: 'span', size, order, memorizeMs }, order, distractors, (o) => ({ type: 'spanGrid', size, order: o }), 'order-recall');
}

function generateMarkedCells(rng: Rng, d: number): Question {
  const size = d <= 2 ? 3 : 4;
  const count = [2, 3, 3, 4, 5][d - 1];
  const memorizeMs = Math.ceil((2500 + 500 * count) / 1000) * 1000;
  const all = Array.from({ length: size * size }, (_, i) => i);
  const lit = sample(rng, all, count).sort((a, b) => a - b);
  const correct: Grid = { size, lit };

  const distractors: Grid[] = [];
  const seen = new Set([gridKey(correct)]);
  const empty = all.filter((c) => !lit.includes(c));
  for (let tries = 0; distractors.length < 3 && tries < 200; tries++) {
    const from = pick(rng, lit);
    const to = pick(rng, empty);
    const g: Grid = { size, lit: [...lit.filter((c) => c !== from), to].sort((a, b) => a - b) };
    const k = gridKey(g);
    if (!seen.has(k)) {
      seen.add(k);
      distractors.push(g);
    }
  }
  for (const from of lit) {
    for (const to of empty) {
      if (distractors.length >= 3) break;
      const g: Grid = { size, lit: [...lit.filter((c) => c !== from), to].sort((a, b) => a - b) };
      const k = gridKey(g);
      if (!seen.has(k)) {
        seen.add(k);
        distractors.push(g);
      }
    }
  }

  return assemble(
    rng,
    'span',
    d,
    'Az önce hangi kutular işaretliydi?',
    { type: 'spanMarked', grid: correct, memorizeMs },
    correct,
    distractors,
    (grid) => ({ type: 'grid', grid }),
    'marked-cells',
  );
}

function generateShapePlaces(rng: Rng, d: number): Question {
  const size = d <= 2 ? 3 : 4;
  const count = [2, 3, 3, 4, 5][d - 1];
  const memorizeMs = Math.ceil((3000 + 600 * count) / 1000) * 1000;
  const all = Array.from({ length: size * size }, (_, i) => i);
  const cells = sample(rng, all, count);
  const shapes = sample(rng, SPAN_SHAPES, count);
  const colors = sample(rng, SPAN_COLORS, count);
  const items: { cell: number; figure: Figure }[] = cells.map((cell, i) => ({
    cell,
    figure: { shape: shapes[i], color: colors[i], rotation: 0 },
  }));
  const targetIndex = randInt(rng, 0, count - 1);
  const target = items[targetIndex];
  const correct: Grid = { size, lit: [target.cell] };

  const otherItemCells = shuffle(
    rng,
    items.filter((_, i) => i !== targetIndex).map((x) => x.cell),
  );
  const tr = Math.floor(target.cell / size);
  const tc = target.cell % size;
  const restCells = shuffle(
    rng,
    all.filter((c) => c !== target.cell && !otherItemCells.includes(c)),
  ).sort((a, b) => {
    const da = Math.abs(Math.floor(a / size) - tr) + Math.abs((a % size) - tc);
    const db = Math.abs(Math.floor(b / size) - tr) + Math.abs((b % size) - tc);
    return da - db;
  });

  const distractorCells = [...otherItemCells, ...restCells].slice(0, 3);
  const distractors: Grid[] = distractorCells.map((c) => ({ size, lit: [c] }));
  const prompt = `${COLOR_CAP[target.figure.color]} ${SHAPE_NOM[target.figure.shape]} hangi kutudaydı?`;

  return assemble(
    rng,
    'span',
    d,
    prompt,
    { type: 'spanShapes', size, items, targetIndex, memorizeMs },
    correct,
    distractors,
    (grid) => ({ type: 'grid', grid }),
    'shape-places',
  );
}

function generateSinglePlace(rng: Rng, d: number): Question {
  const size = d <= 1 ? 3 : d <= 3 ? 4 : 5;
  const memorizeMs = d === 3 || d === 5 ? 2000 : 3000;
  const cell = randInt(rng, 0, size * size - 1);
  const marker = pick(rng, SPAN_MARKERS);
  const color = pick(rng, SPAN_COLORS);
  const r = Math.floor(cell / size);
  const c = cell % size;

  const near: number[] = [];
  const rest: number[] = [];
  for (let i = 0; i < size * size; i++) {
    if (i === cell) continue;
    const dist = Math.abs(Math.floor(i / size) - r) + Math.abs((i % size) - c);
    if (dist <= 2) near.push(i);
    else rest.push(i);
  }
  const distractors = [...shuffle(rng, near), ...shuffle(rng, rest)].slice(0, 3);

  return assemble(
    rng,
    'span',
    d,
    'İşaretli kutu hangisiydi?',
    { type: 'spanSingle', size, cell, marker, color, memorizeMs },
    cell,
    distractors,
    (idx) => ({ type: 'pathCell', size, cell: idx, marker, color }),
    'single-place',
  );
}

function generateLostPlace(rng: Rng, d: number): Question {
  const size = d <= 2 ? 3 : 4;
  const count = [3, 3, 4, 5, 6][d - 1];
  const memorizeMs = Math.ceil((2500 + 500 * count) / 1000) * 1000;
  const all = Array.from({ length: size * size }, (_, i) => i);
  const lit = sample(rng, all, count).sort((a, b) => a - b);
  const lost = pick(rng, lit);
  const after: Grid = { size, lit: lit.filter((c) => c !== lost) };
  // Çeldiriciler hiç işaretlenmemiş kutular: ikinci ızgarada onlar da boş, ayırmak için hatırlamak gerekir.
  const empty = shuffle(rng, all.filter((c) => !lit.includes(c))).slice(0, 3);
  return assemble(
    rng,
    'span',
    d,
    'Kaybolan kutu hangisi?',
    { type: 'spanMarked', grid: { size, lit }, memorizeMs, after },
    lost,
    empty,
    (cell) => ({ type: 'grid', grid: { size, lit: [cell] } }),
    'lost-place',
  );
}

export function generateSpan(rng: Rng, d: number): Question {
  const roll = rng();
  if (roll < 0.2) return generateOrderRecall(rng, d);
  if (roll < 0.4) return generateMarkedCells(rng, d);
  if (roll < 0.6) return generateShapePlaces(rng, d);
  if (roll < 0.8) return generateSinglePlace(rng, d);
  return generateLostPlace(rng, d);
}
