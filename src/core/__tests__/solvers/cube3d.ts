// Üç boyutlu küp sorularının bağımsız çözücüleri (üreteç kodunu içe aktarmaz).
import type { Choice, CubeAt, Question } from '../../types';
import { foldCubeNet } from './cubenet';

/**
 * Açınım: zar yuvarlama çözücüsü boyayı zarın DIŞINA basar, yani kâğıdın renkli yüzü içte kalır. Renkli yüz dışta
 * katlanan gerçek küp bunun aynasıdır → köşedeki dönüş yönü ters çevrilir.
 */
function netCornerFits(q: Question, choice: Choice): boolean {
  if (q.stimulus.type !== 'colorNet' || choice.type !== 'colorCube') return false;
  const { cells } = q.stimulus;
  const folded = foldCubeNet(cells.map((c) => [c.row, c.col] as const));
  if (!folded.valid) return false;
  // alt, üst, kuzey, güney, doğu, batı (sayfada kuzey = yukarı)
  const dirs = [[0, 0, -1], [0, 0, 1], [0, 1, 0], [0, -1, 0], [1, 0, 0], [-1, 0, 0]];
  const [t, l, r] = [choice.cube.top, choice.cube.left, choice.cube.right].map((color) => dirs[folded.faceByIndex[cells.findIndex((c) => c.color === color)]]);
  const cross = [l[1] * r[2] - l[2] * r[1], l[2] * r[0] - l[0] * r[2], l[0] * r[1] - l[1] * r[0]];
  return t[0] * cross[0] + t[1] * cross[1] + t[2] * cross[2] === -1;
}

/** Yuvarlanma: üç eksende renk tutan küpü 90° döndürerek izler. Görünmeyen yüzün rengi bilinemez (null). */
function rollFits(q: Question, choice: Choice): boolean {
  if (q.stimulus.type !== 'cubeRoll' || choice.type !== 'figure') return false;
  const { size, path, cube } = q.stimulus;
  if (new Set(path).size !== path.length) return false;
  // Yön → renk; yönler: x (r artışı, sola-öne), y (c artışı, sağa-öne), z (yukarı).
  let faces = new Map<string, string>([['0,0,1', cube.top], ['1,0,0', cube.left], ['0,1,0', cube.right]]);
  for (let i = 1; i < path.length; i++) {
    const dr = Math.floor(path[i] / size) - Math.floor(path[i - 1] / size);
    const dc = (path[i] % size) - (path[i - 1] % size);
    if (Math.abs(dr) + Math.abs(dc) !== 1) return false;
    const next = new Map<string, string>();
    for (const [k, color] of faces) {
      const [x, y, z] = k.split(',').map(Number);
      // Devrilme: üst yüz hareket yönüne, hareket yönündeki yüz aşağı gider.
      const along = x * dr + y * dc;
      const side = dr !== 0 ? [0, y] : [x, 0];
      next.set(`${side[0] + z * dr},${side[1] + z * dc},${0 - along}`.replace(/-0/g, '0'), color);
    }
    faces = next;
  }
  return faces.get('0,0,1') === choice.figure.color;
}

type P = readonly number[];
/** 24 dönme matrisi: eksen permütasyonu × işaret, determinantı +1 olanlar. */
const ROTATIONS: ((p: P) => number[])[] = [];
for (const perm of [[0, 1, 2], [1, 2, 0], [2, 0, 1], [0, 2, 1], [2, 1, 0], [1, 0, 2]])
  for (const sx of [1, -1])
    for (const sy of [1, -1])
      for (const sz of [1, -1]) {
        const even = perm.join('') === '012' || perm.join('') === '120' || perm.join('') === '201';
        if (sx * sy * sz !== (even ? 1 : -1)) continue;
        ROTATIONS.push((p) => [sx * p[perm[0]], sy * p[perm[1]], sz * p[perm[2]]]);
      }

const shape = (b: readonly P[]) => {
  const min = [0, 1, 2].map((k) => Math.min(...b.map((p) => p[k])));
  return b.map((p) => p.map((v, k) => v - min[k]).join('')).sort().join(' ');
};

/** Küpün izleyiciye ulaşan yüzey payı: (1,1,1) yönünde ışın izleme; ışın hücre sınırlarını geçtikçe bir kez bakılır. */
function share(b: readonly CubeAt[], [r, c, z]: CubeAt): number {
  const solid = new Set(b.map((p) => p.join(',')));
  const u = [0.15, 0.38, 0.62, 0.85];
  const blocked = (p: P) => {
    const cuts = [0, ...p.flatMap((v) => Array.from({ length: 7 }, (_, n) => Math.floor(v) + 1 - v + n))].sort((x, y) => x - y);
    return cuts.slice(1).some((cut, i) => cut - cuts[i] > 1e-9 && solid.has(p.map((v) => Math.floor(v + (cut + cuts[i]) / 2)).join(',')));
  };
  let seen = 0;
  for (const s of u)
    for (const t0 of u) {
      const t = t0 + 0.05;
      for (const p of [[r + s, c + t, z + 1], [r + 1, c + s, z + t], [r + s, c + 1, z + t]]) if (!blocked(p)) seen++;
    }
  return seen / 48;
}

function blockFits(q: Question, choice: Choice): boolean {
  if (q.stimulus.type !== 'cubeBlock' || choice.type !== 'cubeBlock') return false;
  const shown = q.stimulus.cubes;
  if (shown.some((c) => share(shown, c) < 0.2) || choice.cubes.some((c) => share(choice.cubes, c) < 0.2)) return false;
  const target = shape(choice.cubes);
  return ROTATIONS.some((rot) => shape(shown.map(rot)) === target);
}

export const CUBE3D_VARIANTS = ['net-to-cube', 'rolling', 'cube-block'];

export function cube3dFits(q: Question, choice: Choice): boolean {
  if (q.variant === 'net-to-cube') return netCornerFits(q, choice);
  if (q.variant === 'rolling') return rollFits(q, choice);
  return blockFits(q, choice);
}

test('24 dönme matrisi; haç açınımının bilinen köşesi', () => {
  expect(new Set(ROTATIONS.map((r) => r([1, 2, 3]).join())).size).toBe(24);
  // Haç: orta kırmızı (üst), altındaki mavi öne, sağındaki yeşil sağa katlanır → solda mavi, sağda yeşil görünür.
  const cells = [[1, 1, 'red'], [2, 1, 'blue'], [1, 2, 'green'], [0, 1, 'orange'], [1, 0, 'purple'], [1, 3, 'gray']].map(([row, col, color]) => ({ row, col, color }));
  const q = { stimulus: { type: 'colorNet', cells } } as unknown as Question;
  const cube = (top: string, left: string, right: string) => ({ type: 'colorCube', cube: { top, left, right } }) as unknown as Choice;
  expect(netCornerFits(q, cube('red', 'blue', 'green'))).toBe(true);
  expect(netCornerFits(q, cube('red', 'green', 'blue'))).toBe(false);
  expect(netCornerFits(q, cube('red', 'blue', 'orange'))).toBe(false);
});
