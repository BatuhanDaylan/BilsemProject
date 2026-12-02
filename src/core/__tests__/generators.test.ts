import { generateQuestion, ROTATABLE } from '../generators';
import { mulberry32 } from '../random';
import { PROCEDURAL_SKILLS, type Choice, type CipherEntry, type Figure, type Grid, type Question } from '../types';

/*
 * Üreteçlerden BAĞIMSIZ çözücü: her seçeneği boşluğa koyar ve bilinen kural ailelerinden
 * birine uyuyor mu bakar. Doğru soru = tam olarak bir seçenek uyar ve o da answerIndex'tir.
 */

type Attr = keyof Figure;
const ATTRS: Attr[] = ['shape', 'color', 'rotation'];

// Şekil dizisi: her özellik ya periyodik (periyot 1-3) ya da (dönme) sabit adımlı artar.
function sequenceFits(seq: Figure[]): boolean {
  return ATTRS.every((a) => {
    const v = seq.map((f) => f[a]);
    const periodic = [1, 2, 3].some((p) => v.every((x, i) => i < p || x === v[i - p]));
    if (periodic) return true;
    if (a !== 'rotation') return false;
    const r = v as number[];
    const step = (r[1] - r[0] + 360) % 360;
    return r.every((x, i) => i === 0 || (x - r[i - 1] + 360) % 360 === step);
  });
}

// Matris: her özellik tamamen sabit / satırca sabit / sütunca sabit / latin kare.
function matrixFits(cells: Figure[]): boolean {
  const rows = [0, 1, 2].map((r) => cells.slice(r * 3, r * 3 + 3));
  const cols = [0, 1, 2].map((c) => [cells[c], cells[c + 3], cells[c + 6]]);
  return ATTRS.every((a) => {
    const constant = (g: Figure[]) => g.every((f) => f[a] === g[0][a]);
    const distinct = (g: Figure[]) => new Set(g.map((f) => f[a])).size === 3;
    return rows.every(constant) || cols.every(constant) || (rows.every(distinct) && cols.every(distinct));
  });
}

// Izgara birleşim matrisi: her satırda 1. ⊕ 2. = 3. (OR / XOR / AND).
type GridOp = 'or' | 'xor' | 'and';

function gridEq(a: Grid, b: Grid): boolean {
  if (a.size !== b.size || a.lit.length !== b.lit.length) return false;
  const setB = new Set(b.lit);
  return a.lit.every((i) => setB.has(i));
}

function combineGrid(a: Grid, b: Grid, op: GridOp): Grid {
  const setA = new Set(a.lit);
  const setB = new Set(b.lit);
  const lit: number[] = [];
  for (let i = 0; i < a.size * a.size; i++) {
    const inA = setA.has(i);
    const inB = setB.has(i);
    if (op === 'or' ? inA || inB : op === 'xor' ? inA !== inB : inA && inB) lit.push(i);
  }
  return { size: a.size, lit };
}

function deduceGridMatrixOps(cells: (Grid | null)[]): GridOp[] {
  const completeRows: [Grid, Grid, Grid][] = [];
  for (let r = 0; r < 3; r++) {
    const a = cells[r * 3];
    const b = cells[r * 3 + 1];
    const c = cells[r * 3 + 2];
    if (a && b && c) completeRows.push([a, b, c]);
  }
  return (['or', 'xor', 'and'] as const).filter((op) =>
    completeRows.every(([a, b, c]) => gridEq(combineGrid(a, b, op), c)),
  );
}

function gridMatrixFits(cells: Grid[]): boolean {
  const rows = [0, 1, 2].map((r) => cells.slice(r * 3, r * 3 + 3));
  return (['or', 'xor', 'and'] as const).some((op) =>
    rows.every(([a, b, c]) => gridEq(combineGrid(a, b, op), c)),
  );
}

// Sayı: aritmetik / periyot-2 farklar / sabit ikinci fark / tam sayı oranlı / Fibonacci.
function numbersFit(n: number[]): boolean {
  const diffs = n.slice(1).map((x, i) => x - n[i]);
  const second = diffs.slice(1).map((x, i) => x - diffs[i]);
  const allEq = (v: number[]) => v.every((x) => x === v[0]);
  const alt = diffs.every((x, i) => i < 2 || x === diffs[i - 2]);
  const ratio = n[1] / n[0];
  const geo = Number.isInteger(ratio) && ratio > 1 && n.every((x, i) => i === 0 || x === n[i - 1] * ratio);
  const fib = n.every((x, i) => i < 2 || x === n[i - 1] + n[i - 2]);
  return allEq(diffs) || alt || allEq(second) || geo || fib;
}

// Şekil ızgarası: kaydırmadan bağımsız karşılaştır (çocuğun gözünde kaydırılmış şekil aynıdır).
const cellsOf = (g: Grid) => g.lit.map((i) => [Math.floor(i / g.size), i % g.size]);
const normalize = (cells: number[][]) => {
  const r0 = Math.min(...cells.map((x) => x[0]));
  const c0 = Math.min(...cells.map((x) => x[1]));
  return cells.map(([r, c]) => `${r - r0},${c - c0}`).sort().join(' ');
};
const turn = (cells: number[][], n: number) => cells.map(([r, c]) => [c, n - 1 - r]);
const flip = (cells: number[][], n: number) => cells.map(([r, c]) => [r, n - 1 - c]);
function rotationsOf(g: Grid): string[] {
  const out: string[] = [];
  let cur = cellsOf(g);
  for (let k = 0; k < 4; k++, cur = turn(cur, g.size)) out.push(normalize(cur));
  return out;
}

// Görsel benzeşim: şekil ve renk sabit kalır veya A→B ile C→D aynı dönüşümü yapar; açı farkı korunur.
function analogyStepFits(a: Figure, b: Figure, c: Figure, d: Figure): boolean {
  const shapeOk = a.shape === b.shape ? d.shape === c.shape : c.shape === a.shape && d.shape === b.shape;
  const colorOk = a.color === b.color ? d.color === c.color : c.color === a.color && d.color === b.color;
  const delta = (b.rotation - a.rotation + 360) % 360;
  const rotOk = (d.rotation - c.rotation + 360) % 360 === delta;
  return shapeOk && colorOk && rotOk;
}

// Hem yatay (A→B :: C→D) hem dikey (A→C :: B→D) okumada kural tutarlılığı aranır.
const analogyFits = (a: Figure, b: Figure, c: Figure, d: Figure) =>
  analogyStepFits(a, b, c, d) || analogyStepFits(a, c, b, d);

// Şifreleme: her şekil anahtarda tek eşleşme vermeli; eşleşen rakamlar birleştirildiğinde hedef sayı oluşmalı.
function cipherDecode(key: CipherEntry[], matchColor: boolean, figures: Figure[]): number | null {
  const digits: number[] = [];
  for (const f of figures) {
    const matches = key.filter((e) =>
      matchColor
        ? e.figure.shape === f.shape && e.figure.color === f.color && e.figure.rotation === f.rotation
        : e.figure.shape === f.shape,
    );
    if (matches.length !== 1) return null;
    digits.push(matches[0].digit);
  }
  return Number(digits.join(''));
}

function cipherFits(
  key: CipherEntry[],
  matchColor: boolean,
  query: { kind: 'figures'; figures: Figure[] } | { kind: 'number'; value: number },
  choice: Choice,
): boolean {
  if (query.kind === 'figures' && choice.type === 'number') {
    return cipherDecode(key, matchColor, query.figures) === choice.value;
  }
  if (query.kind === 'number' && choice.type === 'figures') {
    return (
      choice.figures.length === String(query.value).length &&
      cipherDecode(key, matchColor, choice.figures) === query.value
    );
  }
  return false;
}

function fits(q: Question, choice: Choice): boolean {
  const s = q.stimulus;
  if (s.type === 'sequence' && choice.type === 'figure')
    return sequenceFits(s.items.map((f) => f ?? choice.figure));
  if (s.type === 'matrix' && choice.type === 'figure') return matrixFits(s.cells.map((f) => f ?? choice.figure));
  if (s.type === 'gridMatrix' && choice.type === 'grid')
    return gridMatrixFits(s.cells.map((g) => g ?? choice.grid));
  if (s.type === 'numbers' && choice.type === 'number') return numbersFit(s.items.map((x) => x ?? choice.value));
  if (s.type === 'memory' && choice.type === 'grid')
    return choice.grid.size === s.grid.size && choice.grid.lit.join() === s.grid.lit.join();
  if (s.type === 'shape' && choice.type === 'grid') {
    const option = normalize(cellsOf(choice.grid));
    if (q.skill === 'mirror') return option === normalize(flip(cellsOf(s.grid), s.grid.size));
    return rotationsOf(s.grid).includes(option); // döndürme: herhangi bir açı doğru sayılır
  }
  if (s.type === 'analogy' && choice.type === 'figure') return analogyFits(s.a, s.b, s.c, choice.figure);
  if (s.type === 'cipher') return cipherFits(s.key, s.matchColor, s.query, choice);
  throw new Error(`Uyumsuz seçenek: ${s.type}/${choice.type}`);
}

describe.each(PROCEDURAL_SKILLS)('%s üreteci', (skill) => {
  test.each([1, 2, 3, 4, 5])('zorluk %i: 200 tohumda tek doğru cevap', (d) => {
    for (let seed = 1; seed <= 200; seed++) {
      const q = generateQuestion(mulberry32(seed), skill, d);
      expect(q.options).toHaveLength(4);
      expect(new Set(q.options.map((o) => JSON.stringify(o))).size).toBe(4);
      const fitting = q.options.map((o, i) => (fits(q, o) ? i : -1)).filter((i) => i >= 0);
      if (fitting.length !== 1 || fitting[0] !== q.answerIndex) {
        throw new Error(`tohum ${seed}: uyan seçenekler ${fitting}, cevap ${q.answerIndex}\n${JSON.stringify(q)}`);
      }
    }
  });
});

test('aynı tohum aynı soruyu üretir', () => {
  expect(generateQuestion(mulberry32(7), 'matrix', 3)).toEqual(generateQuestion(mulberry32(7), 'matrix', 3));
});

test('sayı sorularında seçenekler pozitif', () => {
  for (let seed = 1; seed <= 200; seed++)
    for (const d of [1, 2, 3, 4, 5]) {
      const q = generateQuestion(mulberry32(seed), 'number', d);
      q.options.forEach((o) => o.type === 'number' && expect(o.value).toBeGreaterThan(0));
    }
});

test('görsel bellek: ezber süresi tam saniye (geri sayım yanıltmasın)', () => {
  for (let seed = 1; seed <= 10; seed++) {
    for (const d of [1, 2, 3, 4, 5]) {
      const q = generateQuestion(mulberry32(seed), 'memory', d);
      expect(q.stimulus.type).toBe('memory');
      if (q.stimulus.type === 'memory') {
        expect(q.stimulus.memorizeMs).toBeGreaterThan(0);
        expect(q.stimulus.memorizeMs % 1000).toBe(0);
      }
    }
  }
});

test('görsel benzeşim: görsel ayrım, dönmeyen şekil koruması ve yatay/dikey tutarlılık', () => {
  const visualKey = (f: Figure) => `${f.shape}:${f.color}:${ROTATABLE.includes(f.shape) ? f.rotation : 0}`;
  for (let seed = 1; seed <= 200; seed++) {
    for (const d of [1, 2, 3, 4, 5]) {
      const q = generateQuestion(mulberry32(seed), 'analogy', d);
      expect(q.stimulus.type).toBe('analogy');
      if (q.stimulus.type !== 'analogy') continue;

      const { a, b, c } = q.stimulus;
      const optionFigures = q.options.map((o) => {
        if (o.type !== 'figure') throw new Error('Analogy seçeneği figure olmalı');
        return o.figure;
      });
      const correct = optionFigures[q.answerIndex];

      for (const f of [a, b, c, ...optionFigures]) {
        if (!ROTATABLE.includes(f.shape)) expect(f.rotation).toBe(0);
      }
      expect(new Set(optionFigures.map(visualKey)).size).toBe(4);
      expect(new Set([a, b, c, correct].map(visualKey)).size).toBe(4);
      expect(analogyStepFits(a, b, c, correct)).toBe(true);
      expect(analogyStepFits(a, c, b, correct)).toBe(true);
    }
  }
});

test('şifreleme: anahtar 1-9 tekrarsız, zorluk kuralları ve görsel ayrım', () => {
  let sawMatchColorTrue = false;
  let sawMatchColorFalse = false;

  for (let seed = 1; seed <= 200; seed++) {
    for (const d of [1, 2, 3, 4, 5]) {
      const q = generateQuestion(mulberry32(seed), 'cipher', d);
      expect(q.stimulus.type).toBe('cipher');
      if (q.stimulus.type !== 'cipher') continue;

      const { key, matchColor, query } = q.stimulus;
      const digits = key.map((e) => e.digit);
      expect(new Set(digits).size).toBe(key.length);
      digits.forEach((digit) => {
        expect(Number.isInteger(digit)).toBe(true);
        expect(digit).toBeGreaterThanOrEqual(1);
        expect(digit).toBeLessThanOrEqual(9);
      });

      const keyIds = key.map((e) => (matchColor ? `${e.figure.shape}:${e.figure.color}` : e.figure.shape));
      expect(new Set(keyIds).size).toBe(key.length);

      if (d === 1) {
        expect(key).toHaveLength(3);
        expect(matchColor).toBe(false);
        expect(query.kind).toBe('figures');
        if (query.kind === 'figures') expect(query.figures).toHaveLength(2);
      } else if (d === 2) {
        expect([3, 4]).toContain(key.length);
        expect(matchColor).toBe(false);
        expect(query.kind).toBe('figures');
        if (query.kind === 'figures') expect(query.figures).toHaveLength(3);
      } else if (d === 3) {
        expect(key).toHaveLength(4);
        expect(matchColor).toBe(false);
        expect(query.kind).toBe('figures');
        if (query.kind === 'figures') {
          expect([3, 4]).toContain(query.figures.length);
          for (const f of query.figures) {
            const match = key.find((e) => e.figure.shape === f.shape)!;
            expect(f.color).not.toBe(match.figure.color);
          }
        }
      } else if (d === 4) {
        expect(key).toHaveLength(4);
        expect(matchColor).toBe(false);
        expect(query.kind).toBe('number');
        const decoded = q.options.map((o) => {
          if (o.type !== 'figures') throw new Error('Zorluk 4 seçeneği figures olmalı');
          expect(o.figures).toHaveLength(3);
          return cipherDecode(key, false, o.figures);
        });
        expect(new Set(decoded).size).toBe(4);
      } else {
        expect(key).toHaveLength(5);
        expect(query.kind).toBe('figures');
        if (query.kind === 'figures') expect(query.figures).toHaveLength(4);
        if (matchColor) {
          sawMatchColorTrue = true;
          const shapeCounts = new Map<string, number>();
          key.forEach((e) => shapeCounts.set(e.figure.shape, (shapeCounts.get(e.figure.shape) ?? 0) + 1));
          expect([...shapeCounts.values()].some((count) => count >= 2)).toBe(true);
          if (query.kind === 'figures') {
            expect(query.figures.some((f) => (shapeCounts.get(f.shape) ?? 0) >= 2)).toBe(true);
          }
        } else {
          sawMatchColorFalse = true;
        }
      }
    }
  }

  expect(sawMatchColorTrue).toBe(true);
  expect(sawMatchColorFalse).toBe(true);
});

test('matris ızgara birleşim (OR/XOR): kural çıkarımı, zorluk dağılımı ve belirsizlik koruması', () => {
  const counts: Record<number, { matrix: number; gridMatrix: number }> = {
    3: { matrix: 0, gridMatrix: 0 },
    4: { matrix: 0, gridMatrix: 0 },
    5: { matrix: 0, gridMatrix: 0 },
  };

  for (let seed = 1; seed <= 200; seed++) {
    for (const d of [1, 2, 3, 4, 5]) {
      const q = generateQuestion(mulberry32(seed), 'matrix', d);
      if (d <= 2) {
        expect(q.stimulus.type).toBe('matrix');
        continue;
      }

      if (q.stimulus.type === 'matrix') {
        counts[d].matrix++;
        continue;
      }

      expect(q.stimulus.type).toBe('gridMatrix');
      if (q.stimulus.type !== 'gridMatrix') continue;
      counts[d].gridMatrix++;

      const { cells } = q.stimulus;
      expect(cells).toHaveLength(9);
      expect(cells[8]).toBeNull();
      for (let i = 0; i < 8; i++) {
        expect(cells[i]).not.toBeNull();
        expect(cells[i]!.size).toBe(3);
      }

      // Yalnızca tam satırlardan (0 ve 1. satır) tek kural çıkarılabilmeli (belirsiz olmamalı).
      const deduced = deduceGridMatrixOps(cells);
      expect(deduced).toEqual([d === 5 ? 'xor' : 'or']);
      const op = deduced[0];

      // En az bir tam satırda ve ayrıca 3. satırda ortak boyalı kutu olmalı (OR ve XOR ayrışsın).
      const hasOverlap = (a: Grid, b: Grid) => {
        const setB = new Set(b.lit);
        return a.lit.some((idx) => setB.has(idx));
      };
      const completeRowHasOverlap = [0, 1].some((r) => hasOverlap(cells[r * 3]!, cells[r * 3 + 1]!));
      expect(completeRowHasOverlap).toBe(true);
      expect(hasOverlap(cells[6]!, cells[7]!)).toBe(true);

      const expected = combineGrid(cells[6]!, cells[7]!, op);
      const optionGrids = q.options.map((o) => {
        if (o.type !== 'grid') throw new Error('gridMatrix seçeneği grid olmalı');
        expect(o.grid.size).toBe(3);
        expect(o.grid.lit.length).toBeGreaterThan(0);
        const sorted = [...o.grid.lit].sort((x, y) => x - y);
        expect(o.grid.lit).toEqual(sorted);
        expect(new Set(o.grid.lit).size).toBe(o.grid.lit.length);
        o.grid.lit.forEach((idx) => {
          expect(idx).toBeGreaterThanOrEqual(0);
          expect(idx).toBeLessThan(9);
        });
        return o.grid;
      });

      // 4 seçenek birbirinden farklı olmalı ve yalnızca answerIndex doğruyu göstermeli.
      for (let i = 0; i < optionGrids.length; i++) {
        for (let j = i + 1; j < optionGrids.length; j++) {
          expect(gridEq(optionGrids[i], optionGrids[j])).toBe(false);
        }
      }
      const matchingIndices = optionGrids.map((g, i) => (gridEq(g, expected) ? i : -1)).filter((i) => i >= 0);
      expect(matchingIndices).toEqual([q.answerIndex]);

      // Karşıt kural sonucu (OR vs XOR) doğru cevaptan farklı olmalı ve çeldiriciler arasında yer almalı.
      const opposite = combineGrid(cells[6]!, cells[7]!, op === 'or' ? 'xor' : 'or');
      expect(gridEq(opposite, expected)).toBe(false);
      expect(optionGrids.some((g) => gridEq(g, opposite))).toBe(true);

      if (d === 5) {
        expect(q.prompt).not.toMatch(/silin/i);
      }
    }
  }

  for (const d of [3, 4, 5]) {
    expect(counts[d].matrix).toBeGreaterThan(0);
    expect(counts[d].gridMatrix).toBeGreaterThan(0);
  }
});

test('matris üreteci kötü RNG ile de sonlanır (ızgara matrisi bulunamazsa klasik matrise döner)', () => {
  // Hep 0.1: ızgara matrisi seçilir ama her satır aynı çıkar → sınırsız döngü olmamalı.
  const stuck = () => 0.1;
  for (const d of [3, 4, 5]) expect(generateQuestion(stuck, 'matrix', d).skill).toBe('matrix');
});
