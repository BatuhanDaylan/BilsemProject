// Bağımsız çözücüler: kuşbakışı, konum hafızası, fark bulma, biçim sabitliği, negatif şekil.
// Üreteç kodunu içe aktarmaz; yalnızca uyaran + seçeneğe bakar.
import type { Cell, Choice, CompletePiece, DiffCell, Grid, Stimulus } from '../../types';

const gridKey = (g: Grid) => `${g.size}:${[...g.lit].sort((a, b) => a - b).join(',')}`;

function symmetries(g: Grid): string[] {
  const n = g.size;
  const out: string[] = [];
  for (let k = 0; k < 4; k++)
    for (const m of [false, true]) {
      const lit = g.lit.map((i) => {
        let r = Math.floor(i / n);
        let c = i % n;
        for (let t = 0; t < k; t++) [r, c] = [c, n - 1 - r];
        if (m) c = n - 1 - c;
        return r * n + c;
      });
      out.push(gridKey({ size: n, lit }));
    }
  return out;
}

/** Yukarıdan: küp olan hücreler (yönü yorumdan bağımsız: 8 simetri). Yandan: iki yandan bakış silüeti ve aynaları. */
export function topviewFits(s: Extract<Stimulus, { type: 'cubes' }>, g: Grid): boolean {
  const h = s.heights;
  const n = h.length;
  if (s.view === 'top') {
    const lit: number[] = [];
    h.forEach((row, r) => row.forEach((v, c) => v > 0 && lit.push(r * n + c)));
    return symmetries({ size: n, lit }).includes(gridKey(g));
  }
  const fromFront = h[0].map((_, c) => Math.max(...h.map((row) => row[c])));
  const fromSide = h.map((row) => Math.max(...row));
  const sil = (cols: number[]) => {
    const lit: number[] = [];
    cols.forEach((hgt, c) => {
      for (let z = 0; z < hgt; z++) lit.push((n - 1 - z) * n + c);
    });
    return gridKey({ size: n, lit });
  };
  return [fromFront, fromSide, [...fromFront].reverse(), [...fromSide].reverse()].map(sil).includes(gridKey(g));
}

/** İzometrik çizimde her dolu sütunun üst yüzü görünür mü (öndeki sütun kendisinden yüksek değil). */
export function topsVisible(h: number[][]): boolean {
  return h.every((row, r) =>
    row.every((v, c) => v === 0 || ((r + 1 >= h.length || h[r + 1][c] <= v) && (c + 1 >= row.length || row[c + 1] <= v))),
  );
}

export const spanFits = (s: Extract<Stimulus, { type: 'span' }>, c: Extract<Choice, { type: 'spanGrid' }>) =>
  c.size === s.size && c.order.join(',') === s.order.join(',');

export const spanMarkedFits = (s: Extract<Stimulus, { type: 'spanMarked' }>, c: Extract<Choice, { type: 'grid' }>) => {
  if (!s.after) return gridKey(s.grid) === gridKey(c.grid);
  // Kaybolan konum: ilk ızgarada olup ikincide olmayan tek kutu.
  const lost = s.grid.lit.filter((x) => !s.after!.lit.includes(x));
  return lost.length === 1 && c.grid.size === s.grid.size && c.grid.lit.length === 1 && c.grid.lit[0] === lost[0];
};

export const spanShapesFits = (s: Extract<Stimulus, { type: 'spanShapes' }>, c: Extract<Choice, { type: 'grid' }>) =>
  c.grid.size === s.size && c.grid.lit.length === 1 && c.grid.lit[0] === s.items[s.targetIndex].cell;

export const spanSingleFits = (
  s: Extract<Stimulus, { type: 'spanSingle' }>,
  c: Extract<Choice, { type: 'pathCell' }>,
) => c.size === s.size && c.cell === s.cell && c.marker === s.marker && c.color === s.color;

const ROTATABLE = ['arrow', 'triangle', 'stepArrow'];
const cellKey = (c: DiffCell) =>
  c ? `${c.shape}:${c.color}:${ROTATABLE.includes(c.shape) ? c.rotation : 0}:${c.scale}` : '-';

export function differenceCount(s: Extract<Stimulus, { type: 'difference' }>): number {
  return s.left.filter((c, i) => cellKey(c) !== cellKey(s.right[i])).length;
}

const normCells = (cells: Cell[]) => {
  const r0 = Math.min(...cells.map(([r]) => r));
  const c0 = Math.min(...cells.map(([, c]) => c));
  return cells
    .map(([r, c]) => `${r - r0}.${c - c0}`)
    .sort()
    .join(',');
};

/** Aynı şekil: 4 döndürmeden biri (ayna HARİÇ); ölçek önemsiz. */
export function constancyFits(target: Cell[], option: Cell[]): boolean {
  let cur = option;
  for (let k = 0; k < 4; k++) {
    if (normCells(cur) === normCells(target)) return true;
    cur = cur.map(([r, c]) => [c, -r] as Cell);
  }
  return false;
}

export const scaledShapeKey = (c: Extract<Choice, { type: 'scaledShape' }>) => `scaled:${normCells(c.cells)}:${c.scale}`;

export function negativeFits(g: Grid, option: Grid): boolean {
  const inverse = Array.from({ length: g.size * g.size }, (_, i) => i).filter((i) => !g.lit.includes(i));
  return gridKey({ size: g.size, lit: inverse }) === gridKey(option);
}

export function negativeCutoutFits(
  s: Extract<Stimulus, { type: 'negativeCutout' }>,
  piece: CompletePiece,
): boolean {
  if (piece.color !== s.color) return false;
  const normIdx = (cols: number, indices: readonly number[]) => {
    const coords = indices.map((i) => [Math.floor(i / cols), i % cols] as const);
    const minR = Math.min(...coords.map(([r]) => r));
    const minC = Math.min(...coords.map(([, c]) => c));
    return coords
      .map(([r, c]) => `${r - minR},${c - minC}`)
      .sort()
      .join(';');
  };
  return normIdx(s.size, s.cutout) === normIdx(piece.cols, piece.cells);
}

export function negativeHalfFits(s: Extract<Stimulus, { type: 'negativeHalf' }>, option: Grid): boolean {
  const n = s.grid.size;
  const mid = n / 2;
  const litSet = new Set(s.grid.lit);
  const expected: number[] = [];
  for (let i = 0; i < n * n; i++) {
    const r = Math.floor(i / n);
    const c = i % n;
    const inHalf =
      s.half === 'left' ? c < mid : s.half === 'right' ? c >= mid : s.half === 'top' ? r < mid : r >= mid;
    const isLit = litSet.has(i);
    if (inHalf ? !isLit : isLit) expected.push(i);
  }
  return gridKey({ size: n, lit: expected }) === gridKey(option);
}

export function constancyEmbeddedFits(target: Cell[], option: Grid): boolean {
  const set = new Set(option.lit);
  const n = option.size;
  const r0 = Math.min(...target.map(([r]) => r));
  const c0 = Math.min(...target.map(([, c]) => c));
  const normT = target.map(([r, c]) => [r - r0, c - c0] as const);
  const maxR = Math.max(...normT.map(([r]) => r));
  const maxC = Math.max(...normT.map(([, c]) => c));
  for (let dr = 0; dr <= n - 1 - maxR; dr++) {
    for (let dc = 0; dc <= n - 1 - maxC; dc++) {
      if (normT.every(([r, c]) => set.has((r + dr) * n + (c + dc)))) return true;
    }
  }
  return false;
}

test('yeni tür çözücüleri elle kurulmuş örneklerde doğru', () => {
  const h = [
    [2, 1],
    [1, 0],
  ];
  expect(topviewFits({ type: 'cubes', heights: h, view: 'top' }, { size: 2, lit: [0, 1, 2] })).toBe(true);
  expect(topviewFits({ type: 'cubes', heights: h, view: 'top' }, { size: 2, lit: [0, 1, 2, 3] })).toBe(false);
  expect(topviewFits({ type: 'cubes', heights: h, view: 'side' }, { size: 2, lit: [2, 3, 0] })).toBe(true);
  expect(topsVisible([[1, 2]])).toBe(false);
  expect(constancyFits([[0, 0], [1, 0], [1, 1]], [[0, 0], [0, 1], [1, 0]])).toBe(true);
  expect(constancyFits([[0, 0], [1, 0], [2, 0], [2, 1]], [[0, 0], [1, 0], [2, 0], [2, -1]])).toBe(false); // ayna
  expect(negativeFits({ size: 2, lit: [0] }, { size: 2, lit: [1, 2, 3] })).toBe(true);
});
