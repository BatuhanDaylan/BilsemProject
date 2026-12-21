import { pick, randInt, shuffle } from '../random';
import type { Cell, Grid, Question, Rng } from '../types';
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
  // Rastgele komşu dolu çıkarsa tekrar dene; şanssız/bozuk RNG'de sonsuz dönmesin diye 20 denemeden sonra ilk boş
  // komşuyu sırayla al (şekil her durumda m hücreye ulaşır).
  for (let tries = 0; cells.length < m; tries++) {
    const nb =
      tries < 20
        ? pick(rng, neighbors(pick(rng, cells)))
        : cells.flatMap((c) => neighbors(c)).find((n) => !has(cells, n))!;
    if (!has(cells, nb)) {
      cells.push(nb);
      tries = 0;
    }
  }
  return norm(cells);
}

const chiral = (cells: Cell[]) => !rotKeys(cells).includes(key(mirror(cells)));

export function generateConstancy(rng: Rng, d: number): Question {
  if (rng() < 0.4) return generateConstancyEmbedded(rng, d);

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
  // Yedek (şanssız/bozuk RNG): kare taşımalarını sırayla dene; seçenek sayısı her durumda 4 olsun.
  for (const from of target) {
    const rest = target.filter((c) => c !== from);
    for (const to of rest.flatMap(neighbors)) {
      if (pool.length >= 3) break;
      if (has(target, to)) continue;
      const cells = [...rest, to];
      if (!connected(cells) || targetKeys.has(key(cells))) continue;
      const k = key(cells) + scales[0];
      if (seen.has(k)) continue;
      seen.add(k);
      pool.push({ cells: norm(cells), scale: scales[0] });
    }
  }
  // Yönerge tipe göre: doğru seçenek küçültülmüş de olabilir; d≤2'de dönme yok.
  const ask = d <= 2
    ? 'Hangisi aynı şeklin büyütülmüş ya da küçültülmüş hâli?'
    : 'Hangisi aynı şeklin büyütülmüş ya da küçültülmüş, döndürülmüş hâli?';
  return assemble(rng, 'constancy', d, ask,
    { type: 'constancy', cells: target }, correct, shuffle(rng, pool), (o) => ({ type: 'scaledShape', ...o }),
    d <= 2 ? 'scale' : 'scale-rotate');
}

// --- Gizlenmiş şekil (embedded) -------------------------------------------
function containsShapeTranslated(grid: Grid, shape: readonly Cell[]): boolean {
  const set = new Set(grid.lit);
  const n = grid.size;
  const maxR = Math.max(...shape.map(([r]) => r));
  const maxC = Math.max(...shape.map(([, c]) => c));
  for (let dr = 0; dr <= n - 1 - maxR; dr++) {
    for (let dc = 0; dc <= n - 1 - maxC; dc++) {
      if (shape.every(([r, c]) => set.has((r + dr) * n + (c + dc)))) return true;
    }
  }
  return false;
}

function allOrientations(cells: Cell[]): Cell[][] {
  const out: Cell[][] = [];
  const seen = new Set<string>();
  for (const base of [cells, mirror(cells)]) {
    for (let k = 0; k < 4; k++) {
      const n = norm(rotN(base, k));
      const kStr = key(n);
      if (!seen.has(kStr)) {
        seen.add(kStr);
        out.push(n);
      }
    }
  }
  return out;
}

function containsAnyOrientation(grid: Grid, orientations: readonly Cell[][]): boolean {
  return orientations.some((o) => containsShapeTranslated(grid, o));
}

function growGridFrom(rng: Rng, size: number, seed: number[], totalCount: number): Grid {
  const lit = new Set(seed);
  for (let t = 0; lit.size < totalCount && t < 120; t++) {
    const frontier: number[] = [];
    for (const idx of lit) {
      const r = Math.floor(idx / size);
      const c = idx % size;
      for (const [nr, nc] of [
        [r - 1, c],
        [r + 1, c],
        [r, c - 1],
        [r, c + 1],
      ]) {
        if (nr >= 0 && nr < size && nc >= 0 && nc < size) {
          const nIdx = nr * size + nc;
          if (!lit.has(nIdx)) frontier.push(nIdx);
        }
      }
    }
    if (frontier.length === 0) break;
    lit.add(pick(rng, frontier));
  }
  return { size, lit: [...lit].sort((a, b) => a - b) };
}

function generateConstancyEmbedded(rng: Rng, d: number): Question {
  const gridSize = d <= 3 ? 4 : 5;
  const targetLen = d <= 2 ? 4 : d <= 4 ? 5 : 6;
  const totalLit = [6, 7, 8, 10, 11][Math.max(0, Math.min(4, d - 1))];

  // Hedef şekil: ızgaraya rahat sığan, kiral (mümkünse) bağlantılı şekil
  let target: Cell[] = [
    [0, 0],
    [1, 0],
    [2, 0],
    [2, 1],
  ];
  for (let t = 0; t < 200; t++) {
    const cand = grow(rng, targetLen);
    const maxR = Math.max(...cand.map(([r]) => r));
    const maxC = Math.max(...cand.map(([, c]) => c));
    if (maxR < gridSize && maxC < gridSize && chiral(cand)) {
      target = cand;
      break;
    }
  }

  const orientations = allOrientations(target);
  const maxR = Math.max(...target.map(([r]) => r));
  const maxC = Math.max(...target.map(([, c]) => c));
  const dr = randInt(rng, 0, gridSize - 1 - maxR);
  const dc = randInt(rng, 0, gridSize - 1 - maxC);
  const placed = target.map(([r, c]) => (r + dr) * gridSize + (c + dc));
  const correct = growGridFrom(rng, gridSize, placed, totalLit);

  const gKey = (g: Grid) => `${g.size}:${g.lit.join(',')}`;
  const seen = new Set<string>([gKey(correct)]);
  const distractors: Grid[] = [];

  const tryAdd = (g: Grid) => {
    if (distractors.length >= 3) return;
    const k = gKey(g);
    if (seen.has(k)) return;
    if (containsAnyOrientation(g, orientations)) return;
    seen.add(k);
    distractors.push(g);
  };

  for (let t = 0; distractors.length < 3 && t < 350; t++) {
    const start = randInt(rng, 0, gridSize * gridSize - 1);
    const g = growGridFrom(rng, gridSize, [start], totalLit);
    tryAdd(g);
  }
  // Yedek: daha az hücreli bağlı şekiller (hedefi kesinlikle içermez)
  for (let t = 0; distractors.length < 3 && t < 200; t++) {
    const start = randInt(rng, 0, gridSize * gridSize - 1);
    const g = growGridFrom(rng, gridSize, [start], Math.max(3, targetLen - 1));
    tryAdd(g);
  }
  // Deterministik yedek (sabit RNG için)
  for (let i = 0; distractors.length < 3 && i < gridSize * gridSize; i++) {
    tryAdd({ size: gridSize, lit: [i] });
  }

  return assemble(
    rng,
    'constancy',
    d,
    'Bu şekil hangi kutunun içinde gizlidir?',
    { type: 'constancyEmbedded', cells: target },
    correct,
    distractors,
    (grid) => ({ type: 'grid', grid }),
    'embedded',
  );
}
