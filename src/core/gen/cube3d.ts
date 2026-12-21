import { assemble } from '../generators';
import { pick, randInt, shuffle } from '../random';
import type { ColorCube, ColorKey, CubeAt, CubeFaceColor, Question, Rng } from '../types';
import { drawingKey, visibleParts } from './cubeSight';
import { transformPoly, VALID_NETS } from './cubenet';

/**
 * Üç boyutlu küp soruları: açınımdan küpe, yuvarlanan küp, küp yapı döndürme.
 * İzometrik görünüm: üst + sol + sağ yüz görünür (r sola-öne, c sağa-öne, z yukarı artar).
 */

// --- Açınımdan küpe ---------------------------------------------------------
type Vec = readonly [number, number, number];
const neg = (v: Vec): Vec => [-v[0], -v[1], -v[2]];
const det = (a: Vec, b: Vec, c: Vec) =>
  a[0] * (b[1] * c[2] - b[2] * c[1]) - a[1] * (b[0] * c[2] - b[2] * c[0]) + a[2] * (b[0] * c[1] - b[1] * c[0]);

/** Renkli yüz dışta kalacak şekilde aşağı katlanan açınımda her karenin dışa bakan yönü. */
function foldNormals(cells: readonly (readonly [number, number])[]): Vec[] {
  const out: (Vec | undefined)[] = cells.map(() => undefined);
  const visit = (i: number, n: Vec, right: Vec, down: Vec) => {
    out[i] = n;
    const steps: [number, number, Vec, Vec, Vec][] = [
      [0, 1, right, neg(n), down],
      [0, -1, neg(right), n, down],
      [1, 0, down, right, neg(n)],
      [-1, 0, neg(down), right, n],
    ];
    for (const [dr, dc, n2, r2, d2] of steps) {
      const j = cells.findIndex(([r, c]) => r === cells[i][0] + dr && c === cells[i][1] + dc);
      if (j >= 0 && !out[j]) visit(j, n2, r2, d2);
    }
  };
  visit(0, [0, 0, 1], [1, 0, 0], [0, -1, 0]);
  return out as Vec[];
}

const NET_COLORS: readonly CubeFaceColor[] = ['red', 'blue', 'green', 'orange', 'purple', 'gray'];

export function generateNetToCube(rng: Rng, d: number): Question {
  const net = pick(rng, d <= 3 ? VALID_NETS.slice(0, 6) : d === 4 ? VALID_NETS.slice(0, 9) : VALID_NETS);
  const coords = transformPoly(net, randInt(rng, 0, 3), rng() < 0.5);
  const colors = shuffle(rng, NET_COLORS);
  const normals = foldNormals(coords);
  const cells = coords.map(([row, col], i) => ({ row, col, color: colors[i] }));

  // Köşe görünümü (üst, sol, sağ) ancak üç yön +1 determinantlıysa gerçek; -1 aynası, 0 karşılıklı yüz içerir.
  const real: ColorCube[] = [];
  const mirrored: ColorCube[] = [];
  const impossible: ColorCube[] = [];
  for (let a = 0; a < 6; a++)
    for (let b = 0; b < 6; b++)
      for (let c = 0; c < 6; c++) {
        if (a === b || b === c || a === c) continue;
        const view: ColorCube = { top: colors[a], left: colors[b], right: colors[c] };
        const k = det(normals[a], normals[b], normals[c]);
        (k > 0 ? real : k < 0 ? mirrored : impossible).push(view);
      }
  const correct = pick(rng, real);
  // Çeldirici doğruyla en az iki yüzü paylaşsın (tek renkten elenmesin).
  const near = (list: ColorCube[]) =>
    shuffle(rng, list.filter((v) => [v.top, v.left, v.right].filter((x) => [correct.top, correct.left, correct.right].includes(x)).length >= 2));
  const mirrorCount = d <= 3 ? 1 : 2;
  const distractors = [...near(mirrored).slice(0, mirrorCount), ...near(impossible).slice(0, 3 - mirrorCount)];
  return assemble(rng, 'cubenet', d, 'Bu açınım katlanınca hangi küp oluşur?', { type: 'colorNet', cells }, correct, distractors,
    (cube) => ({ type: 'colorCube', cube }), 'net-to-cube');
}

// --- Yuvarlanan küp ---------------------------------------------------------
const ROLL_COLORS: readonly ColorKey[] = ['red', 'blue', 'green', 'orange', 'purple'];
/** [üst, sol, sağ, alt, solun arkası, sağın arkası] yüz numaraları. */
type Dice = readonly [number, number, number, number, number, number];

function tip([t, l, r, b, lb, rb]: Dice, dr: number, dc: number): Dice {
  if (dr === 1) return [lb, t, r, l, b, rb];
  if (dr === -1) return [l, b, r, lb, t, rb];
  if (dc === 1) return [rb, l, t, r, lb, b];
  return [r, l, b, rb, lb, t];
}

type Path = [number, number][];

const topAfter = (p: Path) => {
  let dice: Dice = [0, 1, 2, 3, 4, 5];
  for (let i = 1; i < p.length; i++) dice = tip(dice, p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]);
  return dice[0];
};

/** Tahtadaki bütün kullanılabilir yollar. Cevap başta görünen bir yüz olmalı (gizli yüzün rengi bilinemez). */
function rollPaths(size: number, steps: number, allowTop: boolean): Path[] {
  const out: Path[] = [];
  const walk = (p: Path) => {
    if (p.length === steps + 1) {
      const face = topAfter(p);
      if (face <= 2 && (allowTop || face !== 0)) out.push(p);
      return;
    }
    const [r, c] = p[p.length - 1];
    for (const [a, b] of [[r + 1, c], [r - 1, c], [r, c + 1], [r, c - 1]]) {
      if (a < 0 || b < 0 || a >= size || b >= size || p.some(([x, y]) => x === a && y === b)) continue;
      if (a === p[0][0] - 1 && b === p[0][1] - 1) continue; // başlangıçtaki küp çizimi bu kareyi örter
      walk([...p, [a, b]]);
    }
  };
  for (let r = 0; r < size; r++) for (let c = 0; c < size; c++) walk([[r, c]]);
  return out;
}

export function generateRollingCube(rng: Rng, d: number): Question {
  const size = d <= 3 ? 3 : 4;
  const paths = rollPaths(size, [2, 2, 3, 4, 5][d - 1], d > 3);
  // Önce cevabı seç: hangi yüzün üste geldiği dengeli dağılsın.
  const face = pick(rng, [...new Set(paths.map(topAfter))]);
  const path = pick(rng, paths.filter((p) => topAfter(p) === face));
  const colors = shuffle(rng, ROLL_COLORS);
  const answer = topAfter(path);
  return assemble(rng, 'cubenet', d, 'Küp okları izleyip devrilerek soru işaretine gelirse üstünde hangi renk olur?',
    { type: 'cubeRoll', size, path: path.map(([r, c]) => r * size + c), cube: { top: colors[0], left: colors[1], right: colors[2] } },
    colors[answer], [0, 1, 2, 3].filter((i) => i !== answer).map((i) => colors[i]),
    (color) => ({ type: 'figure', figure: { shape: 'square', color, rotation: 0 } }), 'rolling');
}

// --- Küp yapı döndürme ------------------------------------------------------
type Block = CubeAt[];

const norm = (b: Block): Block => {
  const min = [0, 1, 2].map((k) => Math.min(...b.map((p) => p[k])));
  return b
    .map((p) => [p[0] - min[0], p[1] - min[1], p[2] - min[2]] as CubeAt)
    .sort((p, q) => p[0] - q[0] || p[1] - q[1] || p[2] - q[2]);
};
const blockKey = (b: Block) => JSON.stringify(norm(b));

/** Yapının 24 yönü (yalnız döndürme, ayna yok). */
function orientations(b: Block): Block[] {
  const seen = new Map<string, Block>();
  const queue = [norm(b)];
  while (queue.length > 0) {
    const cur = queue.pop()!;
    const k = blockKey(cur);
    if (seen.has(k)) continue;
    seen.set(k, cur);
    queue.push(norm(cur.map(([x, y, z]) => [-y, x, z])), norm(cur.map(([x, y, z]) => [x, -z, y])));
  }
  return [...seen.values()];
}

/** Her küpü en az bir yüz kadar görünen yönler. */
const clearViews = (views: Block[]) => views.filter((v) => [...visibleParts(v).values()].every((n) => n >= 2));

const FALLBACK_BLOCKS: Block[] = [
  [[0, 0, 0], [1, 0, 0], [1, 1, 0], [1, 1, 1]],
  [[0, 0, 0], [1, 0, 0], [2, 0, 0], [2, 1, 0], [2, 1, 1]],
  [[0, 0, 0], [1, 0, 0], [2, 0, 0], [2, 1, 0], [2, 1, 1], [2, 1, 2]],
];

const SIDES: readonly Vec[] = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];

function growBlock(rng: Rng, start: Block, count: number): Block {
  const b = [...start];
  for (let t = 0; t < 60 && b.length < count; t++) {
    const from = pick(rng, b);
    const s = pick(rng, SIDES);
    const p: CubeAt = [from[0] + s[0], from[1] + s[1], from[2] + s[2]];
    if (!b.some((q) => q[0] === p[0] && q[1] === p[1] && q[2] === p[2])) b.push(p);
  }
  return norm(b);
}

const isJoined = (b: Block) => {
  const seen = [b[0]];
  for (const cur of seen)
    for (const p of b)
      if (!seen.includes(p) && Math.abs(p[0] - cur[0]) + Math.abs(p[1] - cur[1]) + Math.abs(p[2] - cur[2]) === 1) seen.push(p);
  return seen.length === b.length;
};

function tryBlock(rng: Rng, d: number, block: Block): Question | null {
  const spread = [0, 1, 2].map((k) => Math.max(...block.map((p) => p[k])));
  if (spread.some((v) => v > 3) || spread.filter((v) => v > 0).length < 3) return null; // düz ya da çok uzun olmasın
  const all = orientations(block);
  const mirror = norm(block.map(([x, y, z]) => [-x, y, z]));
  if (all.some((o) => blockKey(o) === blockKey(mirror))) return null; // aynası kendisi: ayna çeldiricisi doğru olurdu
  const views = shuffle(rng, clearViews(all));
  // Çizimi hedefin herhangi bir yönüyle karışabilecek yapı çeldirici olamaz.
  const real = new Set(all.map(drawingKey));
  const used = new Set<string>();
  const take = (list: Block[]) => list.find((v) => !real.has(drawingKey(v)) && !used.has(drawingKey(v)));
  if (views.length < 2) return null;
  const [shown, correct] = views;
  if (drawingKey(shown) === drawingKey(correct)) return null;

  const distractors: Block[] = [];
  const add = (list: Block[]) => {
    const v = take(shuffle(rng, clearViews(list)));
    if (!v) return;
    used.add(drawingKey(v));
    distractors.push(v);
  };
  const mirrors = orientations(mirror);
  for (let i = 0; i < (d >= 5 ? 2 : 1); i++) add(mirrors);
  // Bir küpü başka yere taşınmış yapılar.
  for (let t = 0; t < 12 && distractors.length < 3; t++) {
    const drop = randInt(rng, 0, block.length - 1);
    const rest = block.filter((_, i) => i !== drop);
    if (!isJoined(rest)) continue;
    const moved = growBlock(rng, rest, block.length);
    if (moved.length === block.length && !all.some((o) => blockKey(o) === blockKey(moved))) add(orientations(moved));
  }
  while (distractors.length < 3) {
    const before = distractors.length;
    add(mirrors);
    if (distractors.length === before) return null;
  }
  return assemble(rng, 'rotation', d, 'Bu yapının çevrilmiş hali hangisidir?', { type: 'cubeBlock', cubes: shown }, correct, distractors,
    (cubes) => ({ type: 'cubeBlock', cubes }), 'cube-block');
}

export function generateCubeBlock(rng: Rng, d: number): Question {
  const count = d <= 3 ? 4 : d === 4 ? 5 : 6;
  for (let t = 0; t < 40; t++) {
    const q = tryBlock(rng, d, growBlock(rng, [[0, 0, 0]], count));
    if (q) return q;
  }
  return tryBlock(rng, d, FALLBACK_BLOCKS[count - 4])!;
}
