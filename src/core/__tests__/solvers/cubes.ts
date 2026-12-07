export function sumHeights(heights: number[][]): number {
  let total = 0;
  for (const row of heights) {
    for (const v of row) total += v;
  }
  return total;
}

/** İzleyiciden uzaklaştıkça yükseklik azalmaz; havada/gizli belirsizlik oluşturmayan geçerli harita mı? */
export function isUnambiguousHeightMap(heights: number[][]): boolean {
  if (heights.length < 2 || heights.length > 3) return false;
  const cols = heights[0]?.length ?? 0;
  if (cols < 2 || cols > 3) return false;
  if (!heights.every((row) => row.length === cols)) return false;
  if (heights[0][0] < 1) return false;

  for (let r = 0; r < heights.length; r++) {
    for (let c = 0; c < cols; c++) {
      const v = heights[r][c];
      if (!Number.isInteger(v) || v < 0 || v > 3) return false;
      if (r > 0 && heights[r - 1][c] < v) return false;
      if (c > 0 && heights[r][c - 1] < v) return false;
    }
  }
  return true;
}

export function cubesFits(heights: number[][], value: number): boolean {
  return isUnambiguousHeightMap(heights) && sumHeights(heights) === value;
}

test('cubesFits çözücüsü belirsiz olmayan haritada toplamı doğrular', () => {
  expect(
    cubesFits(
      [
        [3, 2],
        [1, 0],
      ],
      6,
    ),
  ).toBe(true);
  expect(
    cubesFits(
      [
        [1, 2],
        [1, 0],
      ],
      4,
    ),
  ).toBe(false);
});
