import { allTransformKeys, mirror, nearMiss, randomPolyomino, rotate, shapeKey } from './gridShapes';
import { pick, randInt, sample, shuffle } from './random';
import type {
  Choice,
  CipherEntry,
  ColorKey,
  Figure,
  Grid,
  ProceduralSkill,
  Question,
  Rng,
  Rotation,
  ShapeKind,
  Skill,
} from './types';

const PLAIN_SHAPES: ShapeKind[] = ['circle', 'square', 'triangle', 'star', 'diamond'];
const COLORS: ColorKey[] = ['red', 'blue', 'green', 'orange', 'purple'];
const ROTATIONS: Rotation[] = [0, 90, 180, 270];
/** Yalnızca bu şekillerde döndürme gözle ayırt edilir (kare 90° dönünce aynı görünür). */
export const ROTATABLE: ShapeKind[] = ['arrow', 'triangle'];

const sameFigure = (a: Figure, b: Figure) =>
  a.shape === b.shape && a.color === b.color && a.rotation === b.rotation;
const sameGrid = (a: Grid, b: Grid) => a.size === b.size && a.lit.join() === b.lit.join();

/** Doğru şeklin tek bir özelliğini değiştirerek 3 farklı çeldirici üretir. */
function figureDistractors(rng: Rng, correct: Figure, shapes: ShapeKind[], colors: ColorKey[]): Figure[] {
  const pool: Figure[] = [];
  const add = (f: Figure) => {
    if (!sameFigure(f, correct) && !pool.some((p) => sameFigure(p, f))) pool.push(f);
  };
  const tryAll = (shapeSet: ShapeKind[], colorSet: ColorKey[]) => {
    shapeSet.forEach((shape) =>
      add({ ...correct, shape, rotation: ROTATABLE.includes(shape) ? correct.rotation : 0 }),
    );
    colorSet.forEach((color) => add({ ...correct, color }));
    if (ROTATABLE.includes(correct.shape)) ROTATIONS.forEach((rotation) => add({ ...correct, rotation }));
  };
  tryAll(shapes, colors); // önce soruda geçen değerler: daha inandırıcı
  if (pool.length < 3) tryAll(PLAIN_SHAPES, COLORS);
  return sample(rng, pool, 3);
}

function assemble<T>(
  rng: Rng,
  skill: Skill,
  difficulty: number,
  prompt: string,
  stimulus: Question['stimulus'],
  correct: T,
  distractors: T[],
  wrap: (v: T) => Choice,
): Question {
  const options = shuffle(rng, [correct, ...distractors]);
  return {
    id: `${skill}-${difficulty}-${Math.floor(rng() * 1e9)}`,
    skill,
    difficulty,
    prompt,
    stimulus,
    options: options.map(wrap),
    answerIndex: options.indexOf(correct),
  };
}

const ASK_FIGURE = 'Soru işaretinin yerine hangi şekil gelmeli?';
const ASK_ANALOGY = 'Birinci çiftteki değişikliği bul. Soru işaretine hangisi gelmeli?';

const turnRot = (r: Rotation, delta: number): Rotation =>
  ((((r + delta) % 360) + 360) % 360) as Rotation;

function analogyDistractors(
  rng: Rng,
  correct: Figure,
  preferred: Figure[],
  shapes: ShapeKind[],
  colors: ColorKey[],
): Figure[] {
  const out: Figure[] = [];
  const add = (f: Figure) => {
    if (out.length < 3 && !sameFigure(f, correct) && !out.some((p) => sameFigure(p, f))) out.push(f);
  };
  preferred.forEach(add);
  if (out.length < 3) figureDistractors(rng, correct, shapes, colors).forEach(add);
  return out;
}

// --- Görsel benzeşim (A → B :: C → ?) -------------------------------------
export function generateAnalogy(rng: Rng, d: number): Question {
  let a: Figure;
  let b: Figure;
  let c: Figure;
  let correct: Figure;
  let preferred: Figure[];
  let shapes: ShapeKind[] = PLAIN_SHAPES;
  let colors: ColorKey[] = COLORS;

  if (d <= 1) {
    const [s1, s2, s3] = sample(rng, PLAIN_SHAPES, 3);
    const [c1, c2, c3] = sample(rng, COLORS, 3);
    a = { shape: s1, color: c1, rotation: 0 };
    b = { shape: s1, color: c2, rotation: 0 };
    c = { shape: s2, color: c1, rotation: 0 };
    correct = { shape: s2, color: c2, rotation: 0 };
    preferred = [
      b,
      ...shuffle<Figure>(rng, [
        { shape: s2, color: c3, rotation: 0 },
        c,
        { shape: s3, color: c2, rotation: 0 },
      ]),
    ];
  } else if (d === 2) {
    const [s1, s2, s3] = sample(rng, PLAIN_SHAPES, 3);
    const [c1, c2, c3] = sample(rng, COLORS, 3);
    a = { shape: s1, color: c1, rotation: 0 };
    b = { shape: s2, color: c1, rotation: 0 };
    c = { shape: s1, color: c2, rotation: 0 };
    correct = { shape: s2, color: c2, rotation: 0 };
    preferred = [
      b,
      ...shuffle<Figure>(rng, [
        c,
        { shape: s3, color: c2, rotation: 0 },
        { shape: s2, color: c3, rotation: 0 },
      ]),
    ];
  } else if (d === 3) {
    shapes = ROTATABLE;
    const [s1, s2] = shuffle(rng, ROTATABLE);
    const [c1, c2] = sample(rng, COLORS, 2);
    const delta = pick(rng, [90, 180] as const);
    const rA = pick(rng, ROTATIONS);
    const rC = pick(rng, ROTATIONS.filter((r) => r !== rA));
    a = { shape: s1, color: c1, rotation: rA };
    b = { shape: s1, color: c1, rotation: turnRot(rA, delta) };
    c = { shape: s2, color: c2, rotation: rC };
    correct = { shape: s2, color: c2, rotation: turnRot(rC, delta) };
    const wrongDir = delta === 180 ? 90 : -delta;
    const otherRot = delta === 180 ? 270 : 180;
    preferred = [
      { shape: s2, color: c2, rotation: turnRot(rC, wrongDir) },
      ...shuffle(rng, [{ shape: s2, color: c2, rotation: turnRot(rC, otherRot) }, c, b]),
    ];
  } else if (d === 4) {
    shapes = ROTATABLE;
    const [s1, s2] = shuffle(rng, ROTATABLE);
    const [c1, c2] = sample(rng, COLORS, 2);
    const rA = pick(rng, ROTATIONS);
    const rC = pick(rng, ROTATIONS.filter((r) => r !== rA));
    a = { shape: s1, color: c1, rotation: rA };
    b = { shape: s2, color: c2, rotation: rA };
    c = { shape: s1, color: c1, rotation: rC };
    correct = { shape: s2, color: c2, rotation: rC };
    preferred = [
      { shape: s1, color: c2, rotation: rC },
      { shape: s2, color: c1, rotation: rC },
      b,
    ];
  } else {
    shapes = ROTATABLE;
    const [s1, s2] = shuffle(rng, ROTATABLE);
    const [c1, c2] = sample(rng, COLORS, 2);
    const delta = pick(rng, [90, 180, 270] as const);
    const wrongDir = delta === 180 ? 90 : -delta;
    const rA = pick(rng, ROTATIONS);
    const rC = pick(rng, ROTATIONS.filter((r) => r !== rA));
    if (rng() < 0.5) {
      a = { shape: s1, color: c1, rotation: rA };
      b = { shape: s1, color: c2, rotation: turnRot(rA, delta) };
      c = { shape: s2, color: c1, rotation: rC };
      correct = { shape: s2, color: c2, rotation: turnRot(rC, delta) };
      preferred = [
        { shape: s2, color: c2, rotation: turnRot(rC, wrongDir) },
        ...shuffle(rng, [
          { shape: s2, color: c2, rotation: rC },
          { shape: s2, color: c1, rotation: correct.rotation },
          b,
        ]),
      ];
    } else {
      a = { shape: s1, color: c1, rotation: rA };
      b = { shape: s2, color: c1, rotation: turnRot(rA, delta) };
      c = { shape: s1, color: c2, rotation: rC };
      correct = { shape: s2, color: c2, rotation: turnRot(rC, delta) };
      preferred = [
        { shape: s2, color: c2, rotation: turnRot(rC, wrongDir) },
        ...shuffle(rng, [
          { shape: s2, color: c2, rotation: rC },
          { shape: s1, color: c2, rotation: correct.rotation },
          b,
        ]),
      ];
    }
  }

  const distractors = analogyDistractors(rng, correct, preferred, shapes, colors);
  return assemble(
    rng,
    'analogy',
    d,
    ASK_ANALOGY,
    { type: 'analogy', a, b, c },
    correct,
    distractors,
    (figure) => ({ type: 'figure', figure }),
  );
}

// --- Şekil örüntüsü -------------------------------------------------------
export function generatePattern(rng: Rng, d: number): Question {
  const shapes = sample(rng, PLAIN_SHAPES, 3);
  const colors = sample(rng, COLORS, 3);
  let len = 6;
  let missing = 5;
  let at: (i: number) => Figure;

  if (d <= 1) at = (i) => ({ shape: shapes[i % 2], color: colors[0], rotation: 0 });
  else if (d === 2) at = (i) => ({ shape: shapes[i % 3], color: colors[0], rotation: 0 });
  else if (d === 3) at = (i) => ({ shape: shapes[i % 2], color: colors[i % 3], rotation: 0 });
  else if (d === 4) {
    const shape = pick(rng, ROTATABLE);
    const start = randInt(rng, 0, 3);
    at = (i) => ({ shape, color: colors[i % 2], rotation: ROTATIONS[(start + i) % 4] });
    missing = randInt(rng, 2, 5);
  } else {
    len = 7;
    at = (i) => ({ shape: shapes[i % 3], color: colors[i % 2], rotation: 0 });
    missing = randInt(rng, 3, 6);
  }

  const items = Array.from({ length: len }, (_, i) => at(i));
  const correct = items[missing];
  const shown = items.map((f, i) => (i === missing ? null : f));
  return assemble(rng, 'pattern', d, ASK_FIGURE, { type: 'sequence', items: shown }, correct,
    figureDistractors(rng, correct, shapes, colors), (figure) => ({ type: 'figure', figure }));
}

// --- Matris tamamlama (3×3) ------------------------------------------------
const GRID_MATRIX_SIZE = 3;
const GRID_MATRIX_CELLS = Array.from({ length: GRID_MATRIX_SIZE * GRID_MATRIX_SIZE }, (_, i) => i);
const ASK_GRID_MATRIX = 'Her satırda ilk iki kutu birleşince üçüncüsü oluşuyor. Soru işaretine hangisi gelmeli?';

function makeGridMatrixRow(rng: Rng, d: number, op: 'or' | 'xor'): [Grid, Grid, Grid] {
  const nBoth = op === 'or' && d <= 3 ? 1 : randInt(rng, 1, 2);
  const nA = op === 'or' && d >= 4 ? randInt(rng, 2, 3) : randInt(rng, 1, 2);
  const rawNB = op === 'or' && d >= 4 ? randInt(rng, 2, 3) : randInt(rng, 1, 2);
  const nB = Math.min(rawNB, 7 - nA - nBoth);
  const picked = sample(rng, GRID_MATRIX_CELLS, nA + nB + nBoth);
  const onlyA = picked.slice(0, nA);
  const onlyB = picked.slice(nA, nA + nB);
  const both = picked.slice(nA + nB);
  const mk = (lit: number[]): Grid => ({ size: GRID_MATRIX_SIZE, lit: [...lit].sort((x, y) => x - y) });
  const a = mk([...onlyA, ...both]);
  const b = mk([...onlyB, ...both]);
  const c = op === 'or' ? mk([...onlyA, ...onlyB, ...both]) : mk([...onlyA, ...onlyB]);
  return [a, b, c];
}

function gridMatrixDistractors(rng: Rng, a: Grid, b: Grid, correct: Grid, opposite: Grid): Grid[] {
  const out: Grid[] = [];
  const tryAdd = (g: Grid) => {
    if (out.length < 3 && !sameGrid(g, correct) && !out.some((x) => sameGrid(x, g))) out.push(g);
  };
  tryAdd(opposite);
  tryAdd(pick(rng, [a, b]));
  const oneOff: Grid[] = [];
  if (correct.lit.length > 1) {
    for (const i of correct.lit) {
      oneOff.push({ size: correct.size, lit: correct.lit.filter((x) => x !== i) });
    }
  }
  if (correct.lit.length < GRID_MATRIX_SIZE * GRID_MATRIX_SIZE - 1) {
    for (const i of GRID_MATRIX_CELLS) {
      if (!correct.lit.includes(i)) {
        oneOff.push({ size: correct.size, lit: [...correct.lit, i].sort((x, y) => x - y) });
      }
    }
  }
  shuffle(rng, oneOff).forEach(tryAdd);
  if (out.length < 3) throw new Error('Yeterli ızgara matrisi çeldiricisi üretilemedi');
  return out;
}

/** Farklı 3 satır bulunamazsa null (çağıran klasik matrise döner); sonsuz döngü olmasın. */
function generateGridMatrix(rng: Rng, d: number, op: 'or' | 'xor'): Question | null {
  const rows: [Grid, Grid, Grid][] = [];
  for (let tries = 0; rows.length < 3; tries++) {
    if (tries >= 200) return null;
    const row = makeGridMatrixRow(rng, d, op);
    const dupThird = rows.some((r) => sameGrid(r[2], row[2]));
    const dupPair = rows.some((r) => sameGrid(r[0], row[0]) && sameGrid(r[1], row[1]));
    if (!dupThird && !dupPair) rows.push(row);
  }
  const [a2, b2, correct] = rows[2];
  const setA = new Set(a2.lit);
  const setB = new Set(b2.lit);
  const oppositeLit = GRID_MATRIX_CELLS.filter((i) =>
    op === 'or' ? setA.has(i) !== setB.has(i) : setA.has(i) || setB.has(i),
  );
  const opposite: Grid = { size: GRID_MATRIX_SIZE, lit: oppositeLit };
  const cells: (Grid | null)[] = [
    rows[0][0], rows[0][1], rows[0][2],
    rows[1][0], rows[1][1], rows[1][2],
    a2, b2, null,
  ];
  return assemble(
    rng,
    'matrix',
    d,
    ASK_GRID_MATRIX,
    { type: 'gridMatrix', cells },
    correct,
    gridMatrixDistractors(rng, a2, b2, correct, opposite),
    (grid) => ({ type: 'grid', grid }),
  );
}

export function generateMatrix(rng: Rng, d: number): Question {
  if (d >= 3 && rng() < 0.5) {
    const q = generateGridMatrix(rng, d, d >= 5 ? 'xor' : 'or');
    if (q) return q;
  }
  const S = sample(rng, PLAIN_SHAPES, 3);
  const C = sample(rng, COLORS, 3);
  const rules: ((r: number, c: number) => Figure)[] = [
    (r) => ({ shape: S[r], color: C[0], rotation: 0 }),
    (r, c) => ({ shape: S[r], color: C[c], rotation: 0 }),
    (r, c) => ({ shape: S[(r + c) % 3], color: C[c], rotation: 0 }),
    (r, c) => ({ shape: S[(r + c) % 3], color: C[(r + 2 * c) % 3], rotation: 0 }),
  ];
  const rule = rules[Math.min(d, 4) - 1];
  const cells = Array.from({ length: 9 }, (_, i) => rule(Math.floor(i / 3), i % 3));
  const missing = d >= 5 ? randInt(rng, 0, 8) : 8;
  const correct = cells[missing];
  const shown = cells.map((f, i) => (i === missing ? null : f));
  return assemble(rng, 'matrix', d, ASK_FIGURE, { type: 'matrix', cells: shown }, correct,
    figureDistractors(rng, correct, S, C), (figure) => ({ type: 'figure', figure }));
}

// --- Sayı örüntüsü ----------------------------------------------------------
export function generateNumber(rng: Rng, d: number): Question {
  let items: number[];
  if (d <= 1) {
    const k = randInt(rng, 1, 3), s = randInt(rng, 1, 10);
    items = Array.from({ length: 5 }, (_, i) => s + k * i);
  } else if (d === 2) {
    const k = randInt(rng, 2, 5) * (rng() < 0.5 ? -1 : 1), s = randInt(rng, 25, 40);
    items = Array.from({ length: 5 }, (_, i) => s + k * i);
  } else if (d === 3) {
    const a = randInt(rng, 1, 5);
    let b = randInt(rng, 1, 5);
    if (b === a) b = a + 1;
    items = [randInt(rng, 1, 10)];
    for (let i = 1; i < 6; i++) items.push(items[i - 1] + (i % 2 ? a : b));
  } else if (d === 4) {
    if (rng() < 0.5) {
      const s = randInt(rng, 1, 3);
      items = Array.from({ length: 5 }, (_, i) => s * 2 ** i);
    } else {
      const d0 = randInt(rng, 1, 3);
      // Başlangıç ≥3: 2,3,5,8 (s=2,d0=1) Fibonacci'ye de uyar → iki doğru cevap olurdu.
      items = [randInt(rng, 3, 10)];
      for (let i = 1; i < 5; i++) items.push(items[i - 1] + d0 + i - 1);
    }
  } else {
    items = [randInt(rng, 1, 4), randInt(rng, 1, 4)];
    for (let i = 2; i < 6; i++) items.push(items[i - 1] + items[i - 2]);
  }

  const missing = d >= 5 ? randInt(rng, 3, items.length - 1) : items.length - 1;
  const correct = items[missing];
  const pool = [...new Set([1, -1, 2, -2, 3, -3, 5, -5].map((x) => correct + x))].filter((x) => x > 0);
  const shown = items.map((n, i) => (i === missing ? null : n));
  return assemble(rng, 'number', d, 'Soru işaretinin yerine hangi sayı gelmeli?',
    { type: 'numbers', items: shown }, correct, sample(rng, pool, 3), (value) => ({ type: 'number', value }));
}

// --- Görsel bellek ----------------------------------------------------------
export function generateMemory(rng: Rng, d: number): Question {
  const size = d <= 3 ? 3 : 4;
  const count = [3, 4, 5, 5, 6][d - 1];
  const memorizeMs = [4000, 4000, 3000, 4000, 3000][d - 1]; // tam saniye: geri sayım yarım saniyede yanıltmasın
  const cells = Array.from({ length: size * size }, (_, i) => i);
  const lit = sample(rng, cells, count).sort((a, b) => a - b);
  const correct: Grid = { size, lit };

  // Çeldirici: boyalı bir hücreyi boş bir hücreye kaydır.
  const distractors: Grid[] = [];
  while (distractors.length < 3) {
    const from = pick(rng, lit);
    const to = pick(rng, cells.filter((c) => !lit.includes(c)));
    const g: Grid = { size, lit: [...lit.filter((c) => c !== from), to].sort((a, b) => a - b) };
    if (!distractors.some((x) => sameGrid(x, g))) distractors.push(g);
  }
  return assemble(rng, 'memory', d, 'Az önce hangi kutular boyalıydı?',
    { type: 'memory', grid: correct, memorizeMs }, correct, distractors, (grid) => ({ type: 'grid', grid }));
}

// --- Ayna simetrisi ve zihinsel döndürme (şekil ızgarası) -------------------
const shapeSize = (d: number) => (d <= 2 ? 3 : d <= 4 ? 4 : 5);
const shapeCount = (d: number) => [3, 4, 5, 6, 7][d - 1];

/**
 * Şekil çeldiricileri: konumdan bağımsız (shapeKey) hepsi farklı, hiçbiri `forbidden` içinde değil.
 * `forbidden` = doğru sayılabilecek şekiller (ör. başka bir döndürme açısı).
 */
function shapeDistractors(rng: Rng, correct: Grid, forbidden: Set<string>, preferred: Grid[], fallback: () => Grid): Grid[] {
  const out: Grid[] = [];
  const seen = new Set([shapeKey(correct), ...forbidden]);
  const tryAdd = (g: Grid) => {
    const k = shapeKey(g);
    if (out.length >= 3 || seen.has(k)) return;
    seen.add(k);
    out.push(g);
  };
  shuffle(rng, preferred).forEach(tryAdd);
  for (let guard = 0; out.length < 3 && guard < 500; guard++) tryAdd(fallback());
  if (out.length < 3) throw new Error('Yeterli çeldirici üretilemedi');
  return out;
}

export function generateMirror(rng: Rng, d: number): Question {
  let p: Grid;
  do p = randomPolyomino(rng, shapeSize(d), shapeCount(d));
  while (shapeKey(mirror(p)) === shapeKey(p)); // sol-sağ simetrik şeklin aynası kendisidir
  const correct = mirror(p);
  // Şeklin kendisi iyi bir çeldirici; ama döndürülmüş/başka eksende yansımış halleri tartışmalı olur.
  const forbidden = allTransformKeys(p);
  forbidden.delete(shapeKey(p));
  const distractors = shapeDistractors(rng, correct, forbidden, [p], () => nearMiss(rng, pick(rng, [correct, p])));
  return assemble(rng, 'mirror', d, 'Ayna sağ tarafta. Şeklin aynadaki görüntüsü hangisi?',
    { type: 'shape', grid: p, mirrorLine: true }, correct, distractors, (grid) => ({ type: 'grid', grid }));
}

export function generateRotation(rng: Rng, d: number): Question {
  // 3 hücreli şekiller (I, L) hep aynalı-simetrik → en az 4 hücre.
  const count = Math.max(4, shapeCount(d));
  for (;;) {
    const p = randomPolyomino(rng, shapeSize(d), count);
    const rotations = new Set([0, 1, 2, 3].map((k) => shapeKey(rotate(p, k))));
    const turns = [1, 2, 3].filter((k) => shapeKey(rotate(p, k)) !== shapeKey(p));
    // Aynalı hali bir döndürmeye eşitse (simetrik şekil) aynalı çeldirici de "doğru" olurdu.
    const chiral = [0, 1, 2, 3].every((k) => !rotations.has(shapeKey(rotate(mirror(p), k))));
    if (chiral && turns.length) return rotationQuestion(rng, d, p, rotations, turns);
  }
}

function rotationQuestion(rng: Rng, d: number, p: Grid, rotations: Set<string>, turns: number[]): Question {
  const correct = rotate(p, pick(rng, turns));
  const mirrors = d >= 3 ? [0, 1, 2, 3].map((k) => rotate(mirror(p), k)) : []; // zor: ayna görüntüsü tuzağı
  const distractors = shapeDistractors(rng, correct, rotations, mirrors, () => nearMiss(rng, correct));
  return assemble(rng, 'rotation', d, 'Hangisi bu şeklin döndürülmüş hali?',
    { type: 'shape', grid: p }, correct, distractors, (grid) => ({ type: 'grid', grid }));
}

// --- Şifreleme (şekil-sayı anahtarı) ---------------------------------------
const CIPHER_DIGITS = [1, 2, 3, 4, 5, 6, 7, 8, 9] as const;
const ASK_CIPHER_FORWARD = 'Anahtara bak. Bu şifre hangi sayıyı gösteriyor?';
const ASK_CIPHER_IGNORE_COLOR = 'Anahtara bak. Renk önemli değil, yalnızca şekle bak. Şifre hangi sayı?';
const ASK_CIPHER_REVERSE = 'Anahtara bak. Bu sayının şifresi hangisi?';
const ASK_CIPHER_MATCH_COLOR = 'Anahtara bak. Hem şekil hem renk önemli! Şifre hangi sayı?';

const digitsToNumber = (digits: number[]) => Number(digits.join(''));

function buildCipherKey(rng: Rng, figures: Figure[]): CipherEntry[] {
  const digits = sample(rng, CIPHER_DIGITS, figures.length);
  return figures.map((figure, i) => ({ figure, digit: digits[i] }));
}

function buildDistinctKey(rng: Rng, count: number): CipherEntry[] {
  const shapes = sample(rng, PLAIN_SHAPES, count);
  const colors = sample(rng, COLORS, count);
  return buildCipherKey(
    rng,
    shapes.map((shape, i) => ({ shape, color: colors[i], rotation: 0 })),
  );
}

/**
 * İlk ve son eleman farklı seçilir: palindrom olmaz, ters çevirme ve komşu takas her zaman
 * geçerli çeldirici adayı üretir.
 */
function pickCipherSequence(
  rng: Rng,
  key: CipherEntry[],
  len: number,
  firstPool: CipherEntry[] = key,
): CipherEntry[] {
  const first = pick(rng, firstPool);
  const last = pick(rng, key.filter((e) => e !== first));
  if (len <= 2) return [first, last];
  const middles: CipherEntry[] = [];
  for (let i = 1; i < len - 1; i++) {
    if (len === 3 && key.length >= 3 && rng() < 0.7) {
      middles.push(pick(rng, key.filter((e) => e !== first && e !== last)));
    } else {
      middles.push(pick(rng, key));
    }
  }
  return [first, ...middles, last];
}

function cipherNumberDistractors(rng: Rng, key: CipherEntry[], seq: CipherEntry[], matchColor: boolean): number[] {
  const correctDigits = seq.map((e) => e.digit);
  const correct = digitsToNumber(correctDigits);

  const orderCands: number[] = [digitsToNumber([...correctDigits].reverse())];
  for (let i = 0; i < correctDigits.length - 1; i++) {
    if (correctDigits[i] === correctDigits[i + 1]) continue;
    const swapped = [...correctDigits];
    [swapped[i], swapped[i + 1]] = [swapped[i + 1], swapped[i]];
    orderCands.push(digitsToNumber(swapped));
  }

  const neighborCands: number[] = [];
  for (let i = 0; i < seq.length; i++) {
    const replaceWith = (digit: number) => {
      const next = [...correctDigits];
      next[i] = digit;
      neighborCands.push(digitsToNumber(next));
    };
    if (matchColor) {
      key
        .filter((e) => e.figure.shape === seq[i].figure.shape && e.figure.color !== seq[i].figure.color)
        .forEach((e) => replaceWith(e.digit));
    }
    const pos = key.indexOf(seq[i]);
    if (pos > 0) replaceWith(key[pos - 1].digit);
    if (pos >= 0 && pos < key.length - 1) replaceWith(key[pos + 1].digit);
  }

  const out: number[] = [];
  const tryAdd = (n: number) => {
    if (out.length < 3 && n !== correct && !out.includes(n)) out.push(n);
  };

  tryAdd(orderCands[0]);
  shuffle(rng, neighborCands).forEach((n) => {
    if (out.length < 2) tryAdd(n);
  });
  shuffle(rng, [...orderCands, ...neighborCands]).forEach(tryAdd);

  if (out.length < 3) {
    const keyFallbacks: number[] = [];
    for (let i = 0; i < seq.length; i++) {
      for (const entry of key) {
        if (entry.digit === correctDigits[i]) continue;
        const next = [...correctDigits];
        next[i] = entry.digit;
        keyFallbacks.push(digitsToNumber(next));
      }
    }
    shuffle(rng, keyFallbacks).forEach(tryAdd);
  }

  for (let i = 0; out.length < 3 && i < correctDigits.length; i++) {
    for (const delta of [1, -1]) {
      const d = Math.max(1, Math.min(9, correctDigits[i] + delta));
      if (d !== correctDigits[i]) {
        const next = [...correctDigits];
        next[i] = d;
        tryAdd(digitsToNumber(next));
      }
    }
  }

  if (out.length < 3) throw new Error('Yeterli şifreleme çeldiricisi üretilemedi');
  return out;
}

function cipherFigureDistractors(rng: Rng, key: CipherEntry[], seq: CipherEntry[]): Figure[][] {
  const seqKey = (arr: CipherEntry[]) => arr.map((e) => e.digit).join(',');
  const correctKey = seqKey(seq);

  const orderCands: CipherEntry[][] = [[...seq].reverse()];
  for (let i = 0; i < seq.length - 1; i++) {
    if (seq[i] === seq[i + 1]) continue;
    const swapped = [...seq];
    [swapped[i], swapped[i + 1]] = [swapped[i + 1], swapped[i]];
    orderCands.push(swapped);
  }

  const neighborCands: CipherEntry[][] = [];
  for (let i = 0; i < seq.length; i++) {
    const pos = key.indexOf(seq[i]);
    if (pos > 0) {
      const next = [...seq];
      next[i] = key[pos - 1];
      neighborCands.push(next);
    }
    if (pos >= 0 && pos < key.length - 1) {
      const next = [...seq];
      next[i] = key[pos + 1];
      neighborCands.push(next);
    }
  }

  const out: CipherEntry[][] = [];
  const seen = new Set<string>([correctKey]);
  const tryAdd = (cand: CipherEntry[]) => {
    const k = seqKey(cand);
    if (out.length >= 3 || seen.has(k)) return;
    seen.add(k);
    out.push(cand);
  };

  shuffle(rng, orderCands).forEach((c) => {
    if (out.length < 1) tryAdd(c);
  });
  shuffle(rng, neighborCands).forEach((c) => {
    if (out.length < 2) tryAdd(c);
  });
  shuffle(rng, [...orderCands, ...neighborCands]).forEach(tryAdd);

  if (out.length < 3) {
    const fallbacks: CipherEntry[][] = [];
    for (let i = 0; i < seq.length; i++) {
      for (const entry of key) {
        if (entry === seq[i]) continue;
        const next = [...seq];
        next[i] = entry;
        fallbacks.push(next);
      }
    }
    shuffle(rng, fallbacks).forEach(tryAdd);
  }

  if (out.length < 3) throw new Error('Yeterli şekil dizisi çeldiricisi üretilemedi');
  return out.map((arr) => arr.map((e) => e.figure));
}

export function generateCipher(rng: Rng, d: number): Question {
  if (d === 4) {
    const key = buildDistinctKey(rng, 4);
    const seq = pickCipherSequence(rng, key, 3);
    const value = digitsToNumber(seq.map((e) => e.digit));
    const correct = seq.map((e) => e.figure);
    const distractors = cipherFigureDistractors(rng, key, seq);
    return assemble(
      rng,
      'cipher',
      d,
      ASK_CIPHER_REVERSE,
      { type: 'cipher', key, matchColor: false, query: { kind: 'number', value } },
      correct,
      distractors,
      (figures) => ({ type: 'figures', figures }),
    );
  }

  let key: CipherEntry[];
  let seq: CipherEntry[];
  let figures: Figure[];
  let matchColor = false;
  let prompt = ASK_CIPHER_FORWARD;

  if (d <= 1) {
    key = buildDistinctKey(rng, 3);
    seq = pickCipherSequence(rng, key, 2);
    figures = seq.map((e) => e.figure);
  } else if (d === 2) {
    key = buildDistinctKey(rng, rng() < 0.5 ? 3 : 4);
    seq = pickCipherSequence(rng, key, 3);
    figures = seq.map((e) => e.figure);
  } else if (d === 3) {
    key = buildDistinctKey(rng, 4);
    seq = pickCipherSequence(rng, key, rng() < 0.5 ? 3 : 4);
    figures = seq.map((e) => ({
      ...e.figure,
      color: pick(rng, COLORS.filter((c) => c !== e.figure.color)),
    }));
    prompt = ASK_CIPHER_IGNORE_COLOR;
  } else if (rng() < 0.5) {
    const [s1, s2, s3] = sample(rng, PLAIN_SHAPES, 3);
    const [c1, c2, c3] = sample(rng, COLORS, 3);
    const keyFigs = shuffle<Figure>(rng, [
      { shape: s1, color: c1, rotation: 0 },
      { shape: s1, color: c2, rotation: 0 },
      { shape: s2, color: c1, rotation: 0 },
      { shape: s2, color: c2, rotation: 0 },
      { shape: s3, color: c3, rotation: 0 },
    ]);
    key = buildCipherKey(rng, keyFigs);
    const sharedEntries = key.filter((e) => e.figure.shape === s1 || e.figure.shape === s2);
    seq = pickCipherSequence(rng, key, 4, sharedEntries);
    figures = seq.map((e) => e.figure);
    matchColor = true;
    prompt = ASK_CIPHER_MATCH_COLOR;
  } else {
    key = buildDistinctKey(rng, 5);
    seq = pickCipherSequence(rng, key, 4);
    figures = seq.map((e) => e.figure);
  }

  const correct = digitsToNumber(seq.map((e) => e.digit));
  const distractors = cipherNumberDistractors(rng, key, seq, matchColor);
  return assemble(
    rng,
    'cipher',
    d,
    prompt,
    { type: 'cipher', key, matchColor, query: { kind: 'figures', figures } },
    correct,
    distractors,
    (value) => ({ type: 'number', value }),
  );
}

const GENERATORS: Record<ProceduralSkill, (rng: Rng, d: number) => Question> = {
  pattern: generatePattern,
  matrix: generateMatrix,
  number: generateNumber,
  memory: generateMemory,
  mirror: generateMirror,
  rotation: generateRotation,
  analogy: generateAnalogy,
  cipher: generateCipher,
};

export const generateQuestion = (rng: Rng, skill: ProceduralSkill, difficulty: number) =>
  GENERATORS[skill](rng, Math.max(1, Math.min(5, Math.round(difficulty))));
