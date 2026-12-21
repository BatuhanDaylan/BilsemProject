import { pick, randInt, shuffle } from '../random';
import type { Grid, Question, Rng } from '../types';
import { assemble } from '../generators';
import { generateBoardQuestion } from './board';
import { sampleCubeHeights } from './cubes';

/**
 * Kuşbakışı / yandan görünüş: izometrik küp yapısı; seçenekler ızgara. İzometrik çizimde "yukarı" ve "yan" yönü
 * yoruma açık olduğu için doğru seçenek döndürme/aynalamadan bağımsız tektir: çeldiriciler hiçbir yönden doğru değil.
 * d1-3: yukarıdan ayak izi (tüm seçenekler aynı kare sayısında); d4-5: yandan silüet.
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

/** Kaydırma + 8 simetri altında kanonik şekil anahtarı (aynı şeklin kaydırılmış kopyalarını ayırır). */
function freeShapeKey(g: Grid): string {
  const n = g.size;
  const norm = (cells: [number, number][]) => {
    const r0 = Math.min(...cells.map(([r]) => r));
    const c0 = Math.min(...cells.map(([, c]) => c));
    return cells
      .map(([r, c]) => `${r - r0},${c - c0}`)
      .sort()
      .join(';');
  };
  const keys: string[] = [];
  let cells = g.lit.map((i) => [Math.floor(i / n), i % n] as [number, number]);
  for (let k = 0; k < 4; k++) {
    cells = cells.map(([r, c]) => [c, n - 1 - r]);
    keys.push(norm(cells));
    keys.push(norm(cells.map(([r, c]) => [r, n - 1 - c])));
  }
  return keys.sort()[0];
}

function isConnected(lit: readonly number[], n: number): boolean {
  if (lit.length === 0) return false;
  const set = new Set(lit);
  const visited = new Set<number>([lit[0]]);
  const queue = [lit[0]];
  while (queue.length > 0) {
    const cur = queue.pop()!;
    const r = Math.floor(cur / n);
    const c = cur % n;
    const neighbors = [
      r > 0 ? (r - 1) * n + c : -1,
      r + 1 < n ? (r + 1) * n + c : -1,
      c > 0 ? r * n + (c - 1) : -1,
      c + 1 < n ? r * n + (c + 1) : -1,
    ];
    for (const nb of neighbors) {
      if (nb >= 0 && set.has(nb) && !visited.has(nb)) {
        visited.add(nb);
        queue.push(nb);
      }
    }
  }
  return visited.size === lit.length;
}

function spansFullBox(lit: readonly number[], n: number): boolean {
  const rows = new Set(lit.map((i) => Math.floor(i / n)));
  const cols = new Set(lit.map((i) => i % n));
  return rows.size === n && cols.size === n;
}

/** 3×3 ızgarada k hücreli tüm 4-bağlantılı ayak izleri (modül yüklenirken bir kez hesaplanır). */
const CONNECTED_3X3_BY_COUNT: Readonly<Record<number, readonly Grid[]>> = (() => {
  const n = 3;
  const out: Record<number, Grid[]> = { 4: [], 5: [], 6: [], 7: [] };
  for (let mask = 1; mask < 1 << (n * n); mask++) {
    const lit: number[] = [];
    for (let i = 0; i < n * n; i++) if (mask & (1 << i)) lit.push(i);
    if (lit.length < 4 || lit.length > 7) continue;
    if (isConnected(lit, n)) out[lit.length].push({ size: n, lit });
  }
  return out;
})();

/** Verilen 3×3 ayak izine her üst yüzü görünür ve arka-çapraz yanılsamasız yükseklik atar. */
function assignHeightsForFootprint(rng: Rng, footprintGrid: Grid, maxH: number): number[][] {
  const n = footprintGrid.size;
  const has: boolean[][] = Array.from({ length: n }, () => new Array<boolean>(n).fill(false));
  for (const idx of footprintGrid.lit) has[Math.floor(idx / n)][idx % n] = true;

  const cap: number[][] = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (!has[r][c]) continue;
      if (r > 0 && c > 0 && !has[r - 1][c - 1]) {
        cap[r][c] = 1;
        continue;
      }
      let limit = maxH;
      if (r > 0 && has[r - 1][c]) limit = Math.min(limit, cap[r - 1][c]);
      if (c > 0 && has[r][c - 1]) limit = Math.min(limit, cap[r][c - 1]);
      if (r > 0 && c > 0 && has[r - 1][c - 1]) limit = Math.min(limit, cap[r - 1][c - 1]);
      cap[r][c] = Math.max(1, limit);
    }
  }

  const h: number[][] = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  for (let r = n - 1; r >= 0; r--) {
    for (let c = n - 1; c >= 0; c--) {
      if (!has[r][c]) continue;
      const frontR = r + 1 < n ? h[r + 1][c] : 0;
      const frontC = c + 1 < n ? h[r][c + 1] : 0;
      const diag1 = r + 1 < n && c + 1 < n ? h[r + 1][c + 1] : 0;
      const diag2 = r + 2 < n && c + 2 < n ? h[r + 2][c + 2] : 0;
      const minH = Math.max(1, frontR, frontC, diag1, diag2);
      const upper = Math.max(minH, cap[r][c]);
      h[r][c] = randInt(rng, minH, upper);
    }
  }
  return h;
}

function symDiffCount(a: readonly number[], b: readonly number[]): number {
  const setB = new Set(b);
  let shared = 0;
  for (const x of a) if (setB.has(x)) shared++;
  return a.length + b.length - 2 * shared;
}

/** Sütun yükseklikleri → n×n ızgarada alttan dolan silüet. */
const silhouette = (cols: number[], n: number): Grid => ({
  size: n,
  lit: cols.flatMap((hgt, c) => Array.from({ length: hgt }, (_, k) => (n - 1 - k) * n + c)),
});

function topQuestion(rng: Rng, d: number): Question {
  // 2×2 ızgarada aynı kare sayısında 4 farklı D4 sınıfı matematiksel olarak yoktur; d1-3 3×3 tabanda artar.
  const count = d <= 1 ? 4 : d === 2 ? 5 : pick(rng, [6, 7] as const);
  const maxH = d >= 3 ? 3 : 2;
  const allOfCount = CONNECTED_3X3_BY_COUNT[count];
  const targetPool = count >= 5 ? allOfCount.filter((g) => spansFullBox(g.lit, g.size)) : allOfCount;
  const correct = pick(rng, targetPool);
  const h = assignHeightsForFootprint(rng, correct, maxH);

  const targetD4 = d4Key(correct);
  const targetFree = freeShapeKey(correct);

  // Doğruya 1 kare taşıma uzaklığındaki (simetrik fark = 2) çeldiriciler d2-3'te önceliklidir.
  const near = shuffle(
    rng,
    allOfCount.filter((g) => symDiffCount(g.lit, correct.lit) === 2),
  );
  const rest = shuffle(
    rng,
    allOfCount.filter((g) => symDiffCount(g.lit, correct.lit) !== 2),
  );
  const candidates = d >= 2 ? [...near, ...rest] : shuffle(rng, [...allOfCount]);

  const pool: Grid[] = [];
  const seenKeys = new Set([key(correct)]);
  const seenD4 = new Set([targetD4]);
  const seenFree = new Set([targetFree]);

  // Önce kaydırma+D4 açısından tamamen farklı şekiller; gerekirse yalnızca D4 farklı olanlar.
  for (const requireDistinctFree of [true, false]) {
    for (const g of candidates) {
      if (pool.length === 3) break;
      const gk = key(g);
      const dk = d4Key(g);
      const fk = freeShapeKey(g);
      if (seenKeys.has(gk) || seenD4.has(dk)) continue;
      if (requireDistinctFree && seenFree.has(fk)) continue;
      seenKeys.add(gk);
      seenD4.add(dk);
      seenFree.add(fk);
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

/** Yükseklik planının 8 simetri altındaki kanonik anahtarı (çizimde plan yönü yoruma açık). */
function planKey(h: number[][]): string {
  const keys: string[] = [];
  let cur = h;
  for (let k = 0; k < 4; k++) {
    cur = cur[0].map((_, c) => cur.map((row) => row[c]).reverse());
    keys.push(JSON.stringify(cur), JSON.stringify(cur.map((row) => [...row].reverse())));
  }
  return keys.sort()[0];
}

/** Plan ↔ yapı: çeldiriciler 1-2 karede yüksekliği değişen, yine tüm üst yüzleri görünen yapılar. */
function planQuestion(rng: Rng, d: number, toModel: boolean): Question {
  const correct = sampleCubeHeights(rng, d);
  const maxH = d === 1 ? 2 : 3;
  const n = correct.length;
  const readable = (h: number[][]) =>
    h[0][0] > 0 && h.every((row, r) => row.every((v, c) => v >= 0 && v <= maxH && (r === 0 || h[r - 1][c] >= v) && (c === 0 || row[c - 1] >= v)));
  const edits: { h: number[][]; same: boolean }[] = [];
  for (let i = 0; i < n * n; i++)
    for (const a of [1, -1])
      for (let j = i; j < n * n; j++)
        for (const b of j === i ? [0] : [1, -1]) {
          const h = correct.map((row) => [...row]);
          h[Math.floor(i / n)][i % n] += a;
          h[Math.floor(j / n)][j % n] += b;
          if (readable(h)) edits.push({ h, same: a + b === 0 });
        }
  const seen = new Set([planKey(correct)]);
  const pool: number[][][] = [];
  const mixed = shuffle(rng, edits);
  // Önce toplamı aynı kalanlar: yalnız küp sayarak elenemesin.
  for (const { h } of [...mixed.filter((e) => e.same).slice(0, 6), ...mixed]) {
    if (pool.length === 3) break;
    if (seen.has(planKey(h))) continue;
    seen.add(planKey(h));
    pool.push(h);
  }
  return toModel
    ? assemble(rng, 'topview', d, 'Karelerde üst üste küp sayısı yazıyor. Yapı hangisidir?', { type: 'heightPlan', heights: correct },
        correct, pool, (heights) => ({ type: 'cubes', heights }), 'plan-to-model')
    : assemble(rng, 'topview', d, 'Her kareye üst üste kaç küp olduğu yazılırsa hangisi olur?', { type: 'cubes', heights: correct },
        correct, pool, (heights) => ({ type: 'heightPlan', heights }), 'height-map');
}

export function generateTopview(rng: Rng, d: number): Question {
  const roll = rng();
  if (roll < 0.2) return planQuestion(rng, d, true);
  if (roll < 0.4) return planQuestion(rng, d, false);
  if (roll < 0.6) return generateBoardQuestion(rng, d, true);
  if (roll < 0.8) return generateBoardQuestion(rng, d, false);
  return d >= 4 ? sideQuestion(rng, d) : topQuestion(rng, d);
}
