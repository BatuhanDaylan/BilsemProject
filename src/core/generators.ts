import { allTransformKeys, mirror, nearMiss, randomPolyomino, rotate, shapeKey } from './gridShapes';
import { pick, randInt, sample, shuffle } from './random';
import type { Choice, ColorKey, Figure, Grid, ProceduralSkill, Question, Rng, Rotation, ShapeKind, Skill } from './types';

const PLAIN_SHAPES: ShapeKind[] = ['circle', 'square', 'triangle', 'star', 'diamond'];
const COLORS: ColorKey[] = ['red', 'blue', 'green', 'orange', 'purple'];
const ROTATIONS: Rotation[] = [0, 90, 180, 270];
/** Yalnızca bu şekillerde döndürme gözle ayırt edilir (kare 90° dönünce aynı görünür). */
export const ROTATABLE: ShapeKind[] = ['arrow', 'triangle'];

const sameFigure = (a: Figure, b: Figure) =>
  a.shape === b.shape && a.color === b.color && a.rotation === b.rotation;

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
export function generateMatrix(rng: Rng, d: number): Question {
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
const sameGrid = (a: Grid, b: Grid) => a.size === b.size && a.lit.join() === b.lit.join();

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

const GENERATORS: Record<ProceduralSkill, (rng: Rng, d: number) => Question> = {
  pattern: generatePattern,
  matrix: generateMatrix,
  number: generateNumber,
  memory: generateMemory,
  mirror: generateMirror,
  rotation: generateRotation,
  analogy: generateAnalogy,
};

export const generateQuestion = (rng: Rng, skill: ProceduralSkill, difficulty: number) =>
  GENERATORS[skill](rng, Math.max(1, Math.min(5, Math.round(difficulty))));
