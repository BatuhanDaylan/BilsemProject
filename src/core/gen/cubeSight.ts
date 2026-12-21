import type { CubeAt } from '../types';

/**
 * İzometrik küp çiziminde (CubesView) hangi küpün ne kadarı görünür. Bakış yönü (1,1,1): her küp ekranda 6 üçgen
 * kaplar (üst, sol, sağ yüz × 2); aynı üçgene düşen küplerden öndeki (r+c+z büyük olan) görünür.
 */

export const cubeKey = ([r, c, z]: CubeAt) => `${r},${c},${z}`;

export const cubesOf = (heights: readonly (readonly number[])[]): CubeAt[] =>
  heights.flatMap((row, r) => row.flatMap((h, c) => Array.from({ length: h }, (_, z) => [r, c, z] as CubeAt)));

const triangles = ([r, c, z]: CubeAt): string[] => {
  const a = r - z;
  const b = c - z;
  return [`${a - 1},${b - 1}+`, `${a - 1},${b - 1}-`, `${a},${b}+`, `${a},${b - 1}-`, `${a},${b}-`, `${a - 1},${b}+`];
};

/** Çizimin kendisi: hangi üçgende hangi yüz türü görünüyor (kaydırmadan bağımsız). Aynı anahtar = aynı resim. */
export function drawingKey(cubes: readonly CubeAt[]): string {
  const front = new Map<string, { a: number; b: number; half: string; kind: number; depth: number }>();
  for (const [r, c, z] of cubes) {
    const a = r - z;
    const b = c - z;
    const parts: [number, number, string, number][] = [
      [a - 1, b - 1, '+', 0], [a - 1, b - 1, '-', 0], [a, b, '+', 1], [a, b - 1, '-', 1], [a, b, '-', 2], [a - 1, b, '+', 2],
    ];
    for (const [x, y, half, kind] of parts) {
      const cur = front.get(`${x},${y}${half}`);
      if (!cur || r + c + z > cur.depth) front.set(`${x},${y}${half}`, { a: x, b: y, half, kind, depth: r + c + z });
    }
  }
  const all = [...front.values()];
  const a0 = Math.min(...all.map((t) => t.a));
  const b0 = Math.min(...all.map((t) => t.b));
  return all.map((t) => `${t.a - a0},${t.b - b0}${t.half}${t.kind}`).sort().join(' ');
}

/** Her küpün görünen üçgen sayısı (0 = hiç görünmüyor, 6 = üç yüzü de tam görünüyor). */
export function visibleParts(cubes: readonly CubeAt[]): Map<string, number> {
  const front = new Map<string, CubeAt>();
  for (const cube of cubes)
    for (const t of triangles(cube)) {
      const cur = front.get(t);
      if (!cur || cube[0] + cube[1] + cube[2] > cur[0] + cur[1] + cur[2]) front.set(t, cube);
    }
  const out = new Map(cubes.map((c) => [cubeKey(c), 0]));
  for (const c of front.values()) out.set(cubeKey(c), out.get(cubeKey(c))! + 1);
  return out;
}

/** Her küp en az bir yüz kadar görünüyor ve görünmeden eklenebilecek küp yok (resimden sayı kesin çıkar). */
export function fullyReadable(heights: readonly (readonly number[])[]): boolean {
  const cubes = cubesOf(heights);
  if ([...visibleParts(cubes).values()].some((n) => n < 2)) return false;
  return heights.every((row, r) =>
    row.every((h, c) => {
      const extra: CubeAt = [r, c, h];
      return visibleParts([...cubes, extra]).get(cubeKey(extra))! > 0;
    }),
  );
}
