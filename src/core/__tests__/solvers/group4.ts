// Bağımsız çözücüler: grup 4 (resimli bellek, döndürme çeşitleri, nesne sayma).
// Üreteç kodunu içe aktarmaz; yalnızca uyaran ve seçeneklere bakar.
import type { Choice, EmojiItem, Grid, Question, Stimulus } from '../../types';

const lookOf = (item: EmojiItem): string => item.image ?? item.emoji;

const HALF_TURN_SYM_LETTERS = new Set(['N', 'S', 'Z']);
const CHIRAL_LETTERS = new Set(['F', 'G', 'J', 'L', 'P', 'R', 'Z', 'N', 'S']);

export function emojiSequenceVisualKey(items: EmojiItem[]): string {
  return `emojiSeq:${items.map(lookOf).join('|')}`;
}

export function rotatedLetterVisualKey(c: Extract<Choice, { type: 'rotatedLetter' }>): string {
  const effRot = HALF_TURN_SYM_LETTERS.has(c.letter) ? c.rotation % 180 : c.rotation;
  return `rotatedLetter:${c.letter}:${effRot}:${c.mirrored ? 1 : 0}:${c.color}`;
}

export function memoryItemsFits(
  s: Extract<Stimulus, { type: 'memoryItems' }>,
  c: Extract<Choice, { type: 'emoji' }>,
): boolean {
  const target = lookOf(c.item);
  if (!s.after) {
    return s.items.some((x) => lookOf(x) === target);
  }
  const afterSet = new Set(s.after.map(lookOf));
  const missing = s.items.filter((x) => !afterSet.has(lookOf(x)));
  return missing.length === 1 && lookOf(missing[0]) === target;
}

export function memorySequenceFits(
  s: Extract<Stimulus, { type: 'memorySequence' }>,
  c: Extract<Choice, { type: 'emojiSequence' }>,
): boolean {
  if (s.items.length !== c.items.length) return false;
  return s.items.every((item, i) => lookOf(item) === lookOf(c.items[i]));
}

export function memoryPairsFits(
  s: Extract<Stimulus, { type: 'memoryPairs' }>,
  c: Extract<Choice, { type: 'emoji' }>,
): boolean {
  const qLook = lookOf(s.query);
  const cLook = lookOf(c.item);
  return s.pairs.some(
    ([a, b]) => (lookOf(a) === qLook && lookOf(b) === cLook) || (lookOf(b) === qLook && lookOf(a) === cLook),
  );
}

// Izgara döndürme/ayna yardımcıları (üreteçten tamamen bağımsız).
const cellsOf = (g: Grid): [number, number][] =>
  g.lit.map((i) => [Math.floor(i / g.size), i % g.size]);

const normKey = (cells: [number, number][]): string => {
  const r0 = Math.min(...cells.map(([r]) => r));
  const c0 = Math.min(...cells.map(([, c]) => c));
  return cells
    .map(([r, c]) => `${r - r0},${c - c0}`)
    .sort()
    .join(' ');
};

const rotCells = (cells: [number, number][], n: number, times: number): [number, number][] => {
  let cur = cells;
  const k = ((times % 4) + 4) % 4;
  for (let t = 0; t < k; t++) cur = cur.map(([r, c]) => [c, n - 1 - r]);
  return cur;
};

const mirrorCells = (cells: [number, number][], n: number): [number, number][] =>
  cells.map(([r, c]) => [r, n - 1 - c]);

const rotationClass = (g: Grid): string => {
  const base = cellsOf(g);
  const keys = [0, 1, 2, 3].map((k) => normKey(rotCells(base, g.size, k)));
  keys.sort();
  return keys[0];
};

const mirrorClass = (g: Grid): string => {
  const base = mirrorCells(cellsOf(g), g.size);
  const keys = [0, 1, 2, 3].map((k) => normKey(rotCells(base, g.size, k)));
  keys.sort();
  return keys[0];
};

export function rotationOddMirrorFits(q: Question, choice: Extract<Choice, { type: 'grid' }>): boolean {
  const grids = q.options.map((o) => (o.type === 'grid' ? o.grid : null));
  if (grids.some((g) => g === null) || grids.length !== 4) return false;
  const idx = q.options.indexOf(choice);
  if (idx < 0) return false;
  const typed = grids as Grid[];
  const odd = typed[idx];
  const rest = typed.filter((_, i) => i !== idx);
  const commonClass = rotationClass(rest[0]);
  if (!rest.every((g) => rotationClass(g) === commonClass)) return false;
  return rotationClass(odd) !== commonClass && mirrorClass(odd) === commonClass;
}

export function rotationMirrorLetterFits(
  q: Question,
  choice: Extract<Choice, { type: 'rotatedLetter' }>,
): boolean {
  const items = q.options.map((o) => (o.type === 'rotatedLetter' ? o : null));
  if (items.some((x) => x === null) || items.length !== 4) return false;
  const typed = items as Extract<Choice, { type: 'rotatedLetter' }>[];
  if (!typed.every((x) => CHIRAL_LETTERS.has(x.letter))) return false;
  const mirroredOnes = typed.filter((x) => x.mirrored);
  return mirroredOnes.length === 1 && choice.mirrored;
}

export function gridSequenceFits(
  s: Extract<Stimulus, { type: 'gridSequence' }>,
  choice: Extract<Choice, { type: 'grid' }>,
): boolean {
  const full = s.items.map((g) => g ?? choice.grid);
  if (full.length !== 4) return false;
  const n = full[0].size;
  if (!full.every((g) => g.size === n)) return false;
  const keys = full.map((g) => normKey(cellsOf(g)));
  if (new Set(keys).size !== 4) return false;
  return ([1, 3] as const).some((dir) =>
    full.every(
      (g, i) => i === 0 || normKey(rotCells(cellsOf(full[i - 1]), n, dir)) === normKey(cellsOf(g)),
    ),
  );
}

export function gridAnalogyFits(
  s: Extract<Stimulus, { type: 'gridAnalogy' }>,
  choice: Extract<Choice, { type: 'grid' }>,
): boolean {
  const n = s.a.size;
  if (s.b.size !== n || s.c.size !== n || choice.grid.size !== n) return false;
  const aCells = cellsOf(s.a);
  const bKey = normKey(cellsOf(s.b));
  const matchingDeltas = ([1, 2, 3] as const).filter(
    (delta) => normKey(rotCells(aCells, n, delta)) === bKey,
  );
  if (matchingDeltas.length !== 1) return false;
  const delta = matchingDeltas[0];
  return normKey(rotCells(cellsOf(s.c), n, delta)) === normKey(cellsOf(choice.grid));
}

export function countObjectsFits(
  s: Extract<Stimulus, { type: 'countObjects' }>,
  value: number,
): boolean {
  const target = lookOf(s.target);
  const actual = s.cells.filter((cell) => lookOf(cell.item) === target).length;
  return actual === value;
}

if (typeof test === 'function') {
  test('group4 çözücüleri elle kurulmuş örnekleri doğrular', () => {
    const a: EmojiItem = { emoji: '🍎', label: 'Elma' };
    const b: EmojiItem = { emoji: '🍌', label: 'Muz' };
    const c: EmojiItem = { emoji: '🐟', label: 'Balık' };
    expect(memoryItemsFits({ type: 'memoryItems', items: [a, b], memorizeMs: 4000 }, { type: 'emoji', item: a })).toBe(
      true,
    );
    expect(
      memoryItemsFits(
        { type: 'memoryItems', items: [a, b, c], after: [a, c], memorizeMs: 5000 },
        { type: 'emoji', item: b },
      ),
    ).toBe(true);
    expect(
      memorySequenceFits(
        { type: 'memorySequence', items: [a, b, c], memorizeMs: 5000 },
        { type: 'emojiSequence', items: [a, c, b] },
      ),
    ).toBe(false);
    expect(
      memoryPairsFits(
        { type: 'memoryPairs', pairs: [[a, b]], query: a, memorizeMs: 6000 },
        { type: 'emoji', item: b },
      ),
    ).toBe(true);
    expect(
      countObjectsFits(
        {
          type: 'countObjects',
          target: a,
          rows: 1,
          cols: 3,
          cells: [
            { item: a, dx: 0, dy: 0 },
            { item: b, dx: 0, dy: 0 },
            { item: a, dx: 0, dy: 0 },
          ],
        },
        2,
      ),
    ).toBe(true);
    // N, S, Z 180° döndürme-simetrik: 0° ve 180° aynı görünüm anahtarına sahip olmalı.
    expect(
      rotatedLetterVisualKey({ type: 'rotatedLetter', letter: 'N', rotation: 0, mirrored: false, color: 'blue' }),
    ).toBe(
      rotatedLetterVisualKey({ type: 'rotatedLetter', letter: 'N', rotation: 180, mirrored: false, color: 'blue' }),
    );
    expect(
      rotatedLetterVisualKey({ type: 'rotatedLetter', letter: 'F', rotation: 0, mirrored: false, color: 'blue' }),
    ).not.toBe(
      rotatedLetterVisualKey({ type: 'rotatedLetter', letter: 'F', rotation: 180, mirrored: false, color: 'blue' }),
    );
  });
}
