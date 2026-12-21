// Küp ailesinin bağımsız çözücüsü: görünürlüğü üreteçteki üçgen hesabıyla değil, ışın izlemeyle bulur.
import type { Choice, Question } from '../../types';
import { isUnambiguousHeightMap, sumHeights } from './cubes';

type H = number[][];
const at = (h: H, r: number, c: number) => h[r]?.[c] ?? 0;
const solid = (h: H, x: number, y: number, z: number) => z >= 0 && z < at(h, Math.floor(x), Math.floor(y));

/** Küpün üç görünen yüzünden örneklenen noktaların kaçı (1,1,1) yönündeki izleyiciye ulaşıyor (0-1). */
export function seenShare(h: H, r: number, c: number, z: number): number {
  const u = [0.15, 0.38, 0.62, 0.85];
  let seen = 0;
  for (const a of u)
    for (const b0 of u) {
      const b = b0 + 0.05;
      for (const p of [[r + a, c + b, z + 1], [r + 1, c + a, z + b], [r + a, c + 1, z + b]]) {
        let free = true;
        for (let t = 0.01; t < 5 && free; t += 0.02) free = !solid(h, p[0] + t, p[1] + t, p[2] + t);
        if (free) seen++;
      }
    }
  return seen / (u.length * u.length * 3);
}

const each = (h: H): [number, number, number][] =>
  h.flatMap((row, r) => row.flatMap((v, c) => Array.from({ length: v }, (_, z) => [r, c, z] as [number, number, number])));

/** Planın 8 yönü (çizimde plan yönü yoruma açık). */
function planViews(h: H): string[] {
  const n = h.length;
  const maps: ((r: number, c: number) => number)[] = [
    (r, c) => h[r][c], (r, c) => h[r][n - 1 - c], (r, c) => h[n - 1 - r][c], (r, c) => h[n - 1 - r][n - 1 - c],
    (r, c) => h[c][r], (r, c) => h[c][n - 1 - r], (r, c) => h[n - 1 - c][r], (r, c) => h[n - 1 - c][n - 1 - r],
  ];
  return maps.map((f) => h.map((row, r) => row.map((_, c) => f(r, c)).join('')).join('/'));
}

export function cubeKindFits(q: Question, choice: Choice): boolean {
  const s = q.stimulus;
  if (q.variant === 'compare') {
    const target = Number(/tam (\d+) küpten/.exec(q.prompt)?.[1]);
    return choice.type === 'cubes' && isUnambiguousHeightMap(choice.heights) && sumHeights(choice.heights) === target;
  }
  if (s.type === 'heightPlan')
    return choice.type === 'cubes' && isUnambiguousHeightMap(choice.heights) && planViews(s.heights).includes(planViews(choice.heights)[0]);
  if (s.type !== 'cubes') return false;
  const h = s.heights;
  if (q.variant === 'height-map')
    return choice.type === 'heightPlan' && isUnambiguousHeightMap(h) && planViews(h).includes(planViews(choice.heights)[0]);
  if (choice.type !== 'number') return false;
  if (q.variant === 'color-count') {
    // Her küpün rengi görünmeli; yoksa sayı resimden çıkmaz.
    if (each(h).some(([r, c, z]) => seenShare(h, r, c, z) < 0.25 || !s.colors?.[`${r},${c},${z}`])) return false;
    const word = { red: 'kırmızı', green: 'yeşil', orange: 'turuncu', blue: 'mavi', purple: 'mor' };
    return Object.values(s.colors!).filter((k) => q.prompt.includes(word[k])).length === choice.value;
  }
  if (!isUnambiguousHeightMap(h)) return false;
  if (q.variant === 'hidden-cubes') return each(h).filter(([r, c, z]) => seenShare(h, r, c, z) === 0).length === choice.value;
  if (q.variant === 'fill-box') return s.box === h.length && s.box ** 3 - sumHeights(h) === choice.value;
  if (q.variant === 'neighbors') {
    const keys = Object.keys(s.colors ?? {});
    if (keys.length !== 1) return false;
    const [r, c, z] = keys[0].split(',').map(Number);
    if (seenShare(h, r, c, z) < 0.25) return false;
    const around = [at(h, r - 1, c) > z, at(h, r + 1, c) > z, at(h, r, c - 1) > z, at(h, r, c + 1) > z, z > 0, at(h, r, c) > z + 1];
    return around.filter(Boolean).length === choice.value;
  }
  throw new Error(`Bilinmeyen küp tipi: ${q.variant}`);
}

test('seenShare: arkada kalan küp görünmez, öndeki görünür', () => {
  expect(seenShare([[2, 1], [1, 0]], 0, 0, 0)).toBe(0);
  expect(seenShare([[2, 1], [1, 0]], 0, 0, 1)).toBeGreaterThan(0.9);
  expect(seenShare([[2, 1], [1, 0]], 1, 0, 0)).toBeGreaterThan(0.9);
});
