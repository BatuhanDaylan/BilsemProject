// Bağımsız çözücüler: grup 7 (zihinde öteleme, yer değiştirme kodu, çok aşamalı şifre).
// Üreteç kodunu içe aktarmaz; yalnızca uyaran ve seçenek verisini bağımsız denetler.
import type { Choice, ColorKey, Figure, Grid, PathDir, Stimulus } from '../../types';

const ROTATABLE_SHAPES = new Set(['arrow', 'triangle', 'stepArrow']);

const figVisualKey = (f: Figure) =>
  `${f.shape}:${f.color}:${f.strokeColor ?? ''}:${ROTATABLE_SHAPES.has(f.shape) ? f.rotation : 0}`;

export function colorGridVisualKey(grid: Grid, color: ColorKey): string {
  return `colorGrid:${color}:${grid.size}:${[...grid.lit].sort((a, b) => a - b).join(',')}`;
}

// --- 1. rotation:slide ------------------------------------------------------

const DIR_DELTA: Record<PathDir, readonly [number, number]> = {
  up: [-1, 0],
  right: [0, 1],
  down: [1, 0],
  left: [0, -1],
};

export function rotationSlideFits(
  s: Extract<Stimulus, { type: 'rotationSlide' }>,
  choice: Extract<Choice, { type: 'colorGrid' }>,
): boolean {
  const { size, lit, color, arrows } = s;
  if (size < 2 || lit.length === 0 || arrows.length === 0) return false;
  if (choice.grid.size !== size || choice.color !== color) return false;
  if (choice.grid.lit.length !== lit.length) return false;

  const maxIdx = size * size;
  if (new Set(lit).size !== lit.length || lit.some((i) => i < 0 || i >= maxIdx)) return false;
  if (new Set(choice.grid.lit).size !== choice.grid.lit.length) return false;
  if (choice.grid.lit.some((i) => i < 0 || i >= maxIdx)) return false;

  // Her ok adımında şekil ızgara içinde kalmalı
  let cells = lit.map((i): [number, number] => [Math.floor(i / size), i % size]);
  for (const dir of arrows) {
    const [dr, dc] = DIR_DELTA[dir];
    const next: [number, number][] = [];
    for (const [r, c] of cells) {
      const nr = r + dr;
      const nc = c + dc;
      if (nr < 0 || nr >= size || nc < 0 || nc >= size) return false;
      next.push([nr, nc]);
    }
    cells = next;
  }

  const expected = cells.map(([r, c]) => r * size + c).sort((a, b) => a - b);
  const actual = [...choice.grid.lit].sort((a, b) => a - b);
  return expected.every((v, i) => v === actual[i]);
}

// --- 2. cipher:swap ---------------------------------------------------------

function allNonIdentityPerms(n: number): number[][] {
  const out: number[][] = [];
  const used = new Array<boolean>(n).fill(false);
  const cur: number[] = [];
  const dfs = () => {
    if (cur.length === n) {
      if (!cur.every((v, i) => v === i)) out.push([...cur]);
      return;
    }
    for (let i = 0; i < n; i++) {
      if (used[i]) continue;
      used[i] = true;
      cur.push(i);
      dfs();
      cur.pop();
      used[i] = false;
    }
  };
  dfs();
  return out;
}

const PERMS_BY_LEN: Record<number, number[][]> = {
  3: allNonIdentityPerms(3),
  4: allNonIdentityPerms(4),
};

export function cipherSwapFits(
  s: Extract<Stimulus, { type: 'cipherSwap' }>,
  choice: Extract<Choice, { type: 'figures' }>,
): boolean {
  const { examples, query } = s;
  const n = query.length;
  const candidates = PERMS_BY_LEN[n];
  if (!candidates || examples.length === 0 || choice.figures.length !== n) return false;

  // Örnek ve soru dizilerinde tüm semboller birbirinden farklı olmalı
  const queryKeys = query.map(figVisualKey);
  if (new Set(queryKeys).size !== n) return false;

  const exPairs: { from: string[]; to: string[] }[] = [];
  for (const ex of examples) {
    if (ex.from.length !== n || ex.to.length !== n) return false;
    const fromKeys = ex.from.map(figVisualKey);
    const toKeys = ex.to.map(figVisualKey);
    if (new Set(fromKeys).size !== n || new Set(toKeys).size !== n) return false;
    exPairs.push({ from: fromKeys, to: toKeys });
  }

  // Aday kurallardan TAM BİRİ tüm örnekleri açıklamalı
  const matching = candidates.filter((perm) =>
    exPairs.every(({ from, to }) => perm.every((srcIdx, dstIdx) => from[srcIdx] === to[dstIdx])),
  );
  if (matching.length !== 1) return false;

  const rule = matching[0];
  const expected = rule.map((srcIdx) => queryKeys[srcIdx]);
  const actual = choice.figures.map(figVisualKey);
  return expected.every((k, i) => k === actual[i]);
}

// --- 3. cipher:multi-step ---------------------------------------------------

export function cipherMultiStepFits(
  s: Extract<Stimulus, { type: 'cipherMultiStep' }>,
  choice: Choice,
): boolean {
  if (choice.type !== 'figures') return false;
  const { step1, step2, query } = s;
  if (step1.length < 2 || step1.length !== step2.length) return false;
  if (choice.figures.length !== query.length) return false;

  const s1FigMap = new Map<string, number>();
  const s1Digits = new Set<number>();
  for (const entry of step1) {
    if (!Number.isInteger(entry.digit) || entry.digit < 1 || entry.digit > 9) return false;
    const k = figVisualKey(entry.figure);
    if (s1FigMap.has(k) || s1Digits.has(entry.digit)) return false;
    s1FigMap.set(k, entry.digit);
    s1Digits.add(entry.digit);
  }

  const s2Map = new Map<number, string>();
  const s2TargetKeys = new Set<string>();
  for (const entry of step2) {
    if (!s1Digits.has(entry.digit) || s2Map.has(entry.digit)) return false;
    const tk = figVisualKey(entry.figure);
    if (s2TargetKeys.has(tk)) return false;
    s2Map.set(entry.digit, tk);
    s2TargetKeys.add(tk);
  }

  for (let i = 0; i < query.length; i++) {
    const dig = s1FigMap.get(figVisualKey(query[i]));
    if (dig === undefined) return false;
    const targetKey = s2Map.get(dig);
    if (targetKey === undefined) return false;
    if (figVisualKey(choice.figures[i]) !== targetKey) return false;
  }
  return true;
}

if (typeof test === 'function') {
  test('group7 çözücüleri elle kurulmuş örnekleri doğrular', () => {
    expect(
      rotationSlideFits(
        { type: 'rotationSlide', size: 4, lit: [0, 1], color: 'blue', arrows: ['right', 'down'] },
        { type: 'colorGrid', grid: { size: 4, lit: [5, 6] }, color: 'blue' },
      ),
    ).toBe(true);
    expect(
      rotationSlideFits(
        { type: 'rotationSlide', size: 4, lit: [0, 1], color: 'blue', arrows: ['right', 'down'] },
        { type: 'colorGrid', grid: { size: 4, lit: [4, 5] }, color: 'blue' },
      ),
    ).toBe(false);

    const a: Figure = { shape: 'circle', color: 'red', rotation: 0 };
    const b: Figure = { shape: 'square', color: 'blue', rotation: 0 };
    const c: Figure = { shape: 'triangle', color: 'green', rotation: 0 };
    expect(
      cipherSwapFits(
        { type: 'cipherSwap', examples: [{ from: [a, b, c], to: [c, a, b] }], query: [b, c, a] },
        { type: 'figures', figures: [a, b, c] },
      ),
    ).toBe(true);
    expect(
      cipherSwapFits(
        { type: 'cipherSwap', examples: [{ from: [a, b, c], to: [c, a, b] }], query: [b, c, a] },
        { type: 'figures', figures: [c, b, a] },
      ),
    ).toBe(false);

    const arrowUp: Figure = { shape: 'arrow', color: 'blue', rotation: 0 };
    const arrowRight: Figure = { shape: 'arrow', color: 'blue', rotation: 90 };
    expect(
      cipherMultiStepFits(
        {
          type: 'cipherMultiStep',
          step1: [
            { figure: a, digit: 2 },
            { figure: b, digit: 5 },
          ],
          step2: [
            { digit: 5, figure: arrowRight },
            { digit: 2, figure: arrowUp },
          ],
          query: [a, b],
        },
        { type: 'figures', figures: [arrowUp, arrowRight] },
      ),
    ).toBe(true);
    expect(
      cipherMultiStepFits(
        {
          type: 'cipherMultiStep',
          step1: [
            { figure: a, digit: 2 },
            { figure: b, digit: 5 },
          ],
          step2: [
            { digit: 5, figure: arrowRight },
            { digit: 2, figure: arrowUp },
          ],
          query: [a, b],
        },
        { type: 'number', value: 25 },
      ),
    ).toBe(false);
  });
}
