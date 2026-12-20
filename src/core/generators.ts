import { generateComplete } from './gen/complete';
import { generateSubgrid } from './gen/subgrid';
import { generateOdd } from './gen/odd';
import { generateShadow } from './gen/shadow';
import { generateAssemble } from './gen/assemble';
import { generateBalance } from './gen/balance';
import { generateCubes } from './gen/cubes';
import { generateRelation } from './gen/relation';
import { generateFold } from './gen/fold';
import { generateClosure } from './gen/closure';
import { generatePuzzle } from './gen/puzzle';
import { generateHidden } from './gen/hidden';
import { generateCount } from './gen/count';
import { generateTopview } from './gen/topview';
import { generateSpan } from './gen/span';
import { generateDifference } from './gen/difference';
import { generateConstancy } from './gen/constancy';
import { generateNegative } from './gen/negative';
import { generateCubenet } from './gen/cubenet';
import { generatePath } from './gen/path';
import { allTransformKeys, mirror, nearMiss, randomPolyomino, rotate, shapeKey } from './gridShapes';
import { pick, randInt, sample, shuffle } from './random';
import type {
  AsymmetricPiece,
  Choice,
  CipherEntry,
  ColorKey,
  CompoundShape,
  Corner,
  DotCluster,
  Figure,
  Grid,
  OverlapFigure,
  OverlapPolygon,
  PartStrip,
  ProceduralSkill,
  Question,
  Rng,
  Rotation,
  ShapeKind,
  Skill,
  SliceCircle,
} from './types';

const PLAIN_SHAPES: ShapeKind[] = ['circle', 'square', 'triangle', 'star', 'diamond'];
const POLYGONS: readonly ShapeKind[] = ['triangle', 'square', 'pentagon', 'hexagon'];
const SWAP_SHAPES: readonly ShapeKind[] = ['circle', 'square', 'triangle', 'star', 'diamond', 'pentagon', 'hexagon'];
const ASYMMETRIC_PIECES: readonly AsymmetricPiece[] = ['rightTri', 'step', 'flag', 'bevel'];
const COLORS: ColorKey[] = ['red', 'blue', 'green', 'orange', 'purple'];
const ROTATIONS: Rotation[] = [0, 90, 180, 270];
/** Yalnızca bu şekillerde döndürme gözle ayırt edilir (kare 90° dönünce aynı görünür). */
export const ROTATABLE: ShapeKind[] = ['arrow', 'triangle', 'stepArrow'];

const normRot = (f: Figure): Rotation => (ROTATABLE.includes(f.shape) ? f.rotation : 0);
const sameFigure = (a: Figure, b: Figure) =>
  a.shape === b.shape &&
  a.color === b.color &&
  a.strokeColor === b.strokeColor &&
  normRot(a) === normRot(b);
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

export function assemble<T>(
  rng: Rng,
  skill: Skill,
  difficulty: number,
  prompt: string,
  stimulus: Question['stimulus'],
  correct: T,
  distractors: T[],
  wrap: (v: T) => Choice,
  variant: string,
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
    variant,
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
type AnalogySpec = {
  a: Figure;
  b: Figure;
  c: Figure;
  correct: Figure;
  preferred: Figure[];
  shapes: ShapeKind[];
  colors: ColorKey[];
};

function makeCompoundSidesColor(rng: Rng, d: number): AnalogySpec {
  const [iA, iC] = sample(rng, [0, 1, 2] as const, 2);
  const [c1, c2] = sample(rng, COLORS, 2);
  const a: Figure = { shape: POLYGONS[iA], color: c1, rotation: 0 };
  const b: Figure = { shape: POLYGONS[iA + 1], color: c2, rotation: 0 };
  const c: Figure = { shape: POLYGONS[iC], color: c1, rotation: 0 };
  const correct: Figure = { shape: POLYGONS[iC + 1], color: c2, rotation: 0 };
  const none = c;
  const onlySides: Figure = { shape: POLYGONS[iC + 1], color: c1, rotation: 0 };
  const onlyColor: Figure = { shape: POLYGONS[iC], color: c2, rotation: 0 };
  const wrongPoly = pick(
    rng,
    POLYGONS.filter((_, idx) => idx !== iC && idx !== iC + 1),
  );
  const wrongParam: Figure = { shape: wrongPoly, color: c2, rotation: 0 };
  const preferred = d === 3 ? [none, onlySides, onlyColor] : [onlySides, onlyColor, rng() < 0.5 ? none : wrongParam];
  return { a, b, c, correct, preferred, shapes: [...POLYGONS], colors: COLORS };
}

function makeCompoundRotColor(rng: Rng, d: number): AnalogySpec {
  const [s1, s2] = sample(rng, ROTATABLE, 2);
  const [c1, c2] = sample(rng, COLORS, 2);
  const delta = d === 3 ? pick(rng, [90, 180] as const) : pick(rng, [90, 180, 270] as const);
  const wrongDir = delta === 180 ? 90 : -delta;
  const rA = pick(rng, ROTATIONS);
  const rC = pick(
    rng,
    ROTATIONS.filter((r) => r !== rA),
  );
  const a: Figure = { shape: s1, color: c1, rotation: rA };
  const b: Figure = { shape: s1, color: c2, rotation: turnRot(rA, delta) };
  const c: Figure = { shape: s2, color: c1, rotation: rC };
  const correct: Figure = { shape: s2, color: c2, rotation: turnRot(rC, delta) };
  const none = c;
  const onlyRot: Figure = { shape: s2, color: c1, rotation: correct.rotation };
  const onlyColor: Figure = { shape: s2, color: c2, rotation: rC };
  const wrongParam: Figure = { shape: s2, color: c2, rotation: turnRot(rC, wrongDir) };
  const preferred = d === 3 ? [none, onlyRot, onlyColor] : [onlyRot, onlyColor, rng() < 0.5 ? none : wrongParam];
  return { a, b, c, correct, preferred, shapes: ROTATABLE, colors: COLORS };
}

const OVERLAP_POLYGONS: readonly OverlapPolygon[] = ['diamond', 'rect', 'hexagon', 'pentagon'];

function generateOverlapAnalogy(rng: Rng, d: number): Question {
  const [s1, s2] = sample(rng, OVERLAP_POLYGONS, 2);
  const [c1, c2, c3] = sample(rng, COLORS, 3);
  if (d >= 5) {
    const a: OverlapFigure = { shape: s1, color: c1, fill: 'diff' };
    const b: OverlapFigure = { shape: s1, color: c2, fill: 'intersect' };
    const c: OverlapFigure = { shape: s2, color: c1, fill: 'diff' };
    const correct: OverlapFigure = { shape: s2, color: c2, fill: 'intersect' };
    const distractors: OverlapFigure[] = [
      { shape: s2, color: c1, fill: 'intersect' },
      { shape: s2, color: c2, fill: 'diff' },
      { shape: s1, color: c2, fill: 'intersect' },
    ];
    return assemble(
      rng,
      'analogy',
      d,
      ASK_ANALOGY,
      { type: 'overlapAnalogy', a, b, c },
      correct,
      distractors,
      (figure) => ({ type: 'overlapFigure', figure }),
      'overlap',
    );
  }
  const a: OverlapFigure = { shape: s1, color: c1, fill: 'diff' };
  const b: OverlapFigure = { shape: s1, color: c1, fill: 'intersect' };
  const c: OverlapFigure = { shape: s2, color: c2, fill: 'diff' };
  const correct: OverlapFigure = { shape: s2, color: c2, fill: 'intersect' };
  const distractors: OverlapFigure[] = [
    c,
    { shape: s2, color: rng() < 0.7 ? c1 : c3, fill: 'intersect' },
    { shape: s1, color: c2, fill: 'intersect' },
  ];
  return assemble(
    rng,
    'analogy',
    d,
    ASK_ANALOGY,
    { type: 'overlapAnalogy', a, b, c },
    correct,
    distractors,
    (figure) => ({ type: 'overlapFigure', figure }),
    'overlap',
  );
}

export function generateAnalogy(rng: Rng, d: number): Question {
  if (d >= 2 && rng() < (d === 2 ? 1 / 3 : 0.25)) return generateOverlapAnalogy(rng, d);

  let a: Figure;
  let b: Figure;
  let c: Figure;
  let correct: Figure;
  let preferred: Figure[];
  let shapes: ShapeKind[] = PLAIN_SHAPES;
  let colors: ColorKey[] = COLORS;
  let variant = 'compound';

  if (d <= 2 && rng() < 0.5) {
    variant = 'color-swap';
    const [s1, s2] = sample(rng, SWAP_SHAPES, 2);
    const [c1, c2, c3, c4, c5] = shuffle(rng, COLORS);
    a = { shape: s1, color: c1, strokeColor: c2, rotation: 0 };
    b = { shape: s1, color: c2, strokeColor: c1, rotation: 0 };
    c = { shape: s2, color: c3, strokeColor: c4, rotation: 0 };
    correct = { shape: s2, color: c4, strokeColor: c3, rotation: 0 };
    preferred = [
      c,
      { shape: s2, color: c2, strokeColor: c1, rotation: 0 },
      ...shuffle<Figure>(rng, [b, { shape: s2, color: c4, strokeColor: c5, rotation: 0 }]),
    ];
    shapes = [...SWAP_SHAPES];
  } else if (d <= 1) {
    variant = 'color';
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
    variant = 'shape';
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
    const roll = rng();
    if (roll < 1 / 3) {
      variant = 'rotate';
      shapes = ROTATABLE;
      const [s1, s2] = shuffle(rng, ROTATABLE).slice(0, 2);
      const [c1, c2] = sample(rng, COLORS, 2);
      const delta = pick(rng, [90, 180] as const);
      const rA = pick(rng, ROTATIONS);
      const rC = pick(
        rng,
        ROTATIONS.filter((r) => r !== rA),
      );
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
    } else {
      ({ a, b, c, correct, preferred, shapes, colors } =
        roll < 2 / 3 ? makeCompoundRotColor(rng, d) : makeCompoundSidesColor(rng, d));
    }
  } else if (d === 4) {
    const roll = rng();
    if (roll < 1 / 3) {
      shapes = ROTATABLE;
      const [s1, s2] = shuffle(rng, ROTATABLE).slice(0, 2);
      const [c1, c2] = sample(rng, COLORS, 2);
      const rA = pick(rng, ROTATIONS);
      const rC = pick(
        rng,
        ROTATIONS.filter((r) => r !== rA),
      );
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
      ({ a, b, c, correct, preferred, shapes, colors } =
        roll < 2 / 3 ? makeCompoundRotColor(rng, d) : makeCompoundSidesColor(rng, d));
    }
  } else {
    const roll = rng();
    if (roll < 1 / 3) {
      shapes = ROTATABLE;
      const [s1, s2] = shuffle(rng, ROTATABLE).slice(0, 2);
      const [c1, c2] = sample(rng, COLORS, 2);
      const delta = pick(rng, [90, 180, 270] as const);
      const wrongDir = delta === 180 ? 90 : -delta;
      const rA = pick(rng, ROTATIONS);
      const rC = pick(
        rng,
        ROTATIONS.filter((r) => r !== rA),
      );
      if (rng() < 0.5) {
        a = { shape: s1, color: c1, rotation: rA };
        b = { shape: s1, color: c2, rotation: turnRot(rA, delta) };
        c = { shape: s2, color: c1, rotation: rC };
        correct = { shape: s2, color: c2, rotation: turnRot(rC, delta) };
        preferred = [
          { shape: s2, color: c2, rotation: rC },
          { shape: s2, color: c1, rotation: correct.rotation },
          rng() < 0.5 ? { shape: s2, color: c2, rotation: turnRot(rC, wrongDir) } : c,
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
    } else {
      ({ a, b, c, correct, preferred, shapes, colors } =
        roll < 2 / 3 ? makeCompoundRotColor(rng, d) : makeCompoundSidesColor(rng, d));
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
    variant,
  );
}

// --- Şekil örüntüsü -------------------------------------------------------
type BlockTemplate = 'AB' | 'ABC' | 'AABB' | 'AAB' | 'ABB' | 'AAABBB' | 'AABBCC';

const BLOCK_CONFIG: Record<BlockTemplate, { idx: number[]; len: number; missing: number }> = {
  AB: { idx: [0, 1], len: 6, missing: 5 },
  ABC: { idx: [0, 1, 2], len: 6, missing: 5 },
  AABB: { idx: [0, 0, 1, 1], len: 7, missing: 6 },
  AAB: { idx: [0, 0, 1], len: 8, missing: 7 },
  ABB: { idx: [0, 1, 1], len: 8, missing: 7 },
  // Boşluk, grup uzunlukları tam bir döngüyle kesinleştikten sonra gelir: AAABB?A hem "3A 3B" hem "3A 2B" okunabiliyordu.
  AAABBB: { idx: [0, 0, 0, 1, 1, 1], len: 9, missing: 8 },
  AABBCC: { idx: [0, 0, 1, 1, 2, 2], len: 9, missing: 8 },
};

function makeBlockPattern(rng: Rng, d: number, template: BlockTemplate): Question {
  const { idx, len, missing } = BLOCK_CONFIG[template];
  const shapes = sample(rng, PLAIN_SHAPES, 3);
  const colors = sample(rng, COLORS, 3);
  const elemCount = Math.max(...idx) + 1;
  const elems: Figure[] = Array.from({ length: elemCount }, (_, k) => ({
    shape: shapes[k],
    color: colors[k],
    rotation: 0,
  }));
  const items = Array.from({ length: len }, (_, i) => elems[idx[i % idx.length]]);
  const correct = items[missing];
  const shown = items.map((f, i) => (i === missing ? null : f));
  const others = elems.filter((f) => !sameFigure(f, correct));
  const near = [
    ...colors.map((color) => ({ shape: correct.shape, color, rotation: 0 as Rotation })),
    ...shapes.map((shape) => ({ shape, color: correct.color, rotation: 0 as Rotation })),
  ];
  const distractors = analogyDistractors(rng, correct, [...others, ...shuffle(rng, near)], shapes, colors);
  const variant = template === 'AB' || template === 'ABC' ? 'cycle' : 'block';
  return assemble(rng, 'pattern', d, ASK_FIGURE, { type: 'sequence', items: shown }, correct, distractors, (figure) => ({
    type: 'figure',
    figure,
  }), variant);
}

function makeAsymmetricRotationPattern(rng: Rng, d: number): Question {
  const shape: ShapeKind = 'stepArrow';
  const color = pick(rng, COLORS);
  const start = randInt(rng, 0, 3);
  const len = 5;
  const step = d === 3 ? 3 : 1; // d2: +90° saat yönü, d3: -90° saat yönünün tersi, d4+: ortada ?
  const missing = d >= 4 ? randInt(rng, 2, 4) : 4;
  const items = Array.from({ length: len }, (_, i) => ({
    shape,
    color,
    rotation: ROTATIONS[(start + i * step) % 4],
  }));
  const correct = items[missing];
  const shown = items.map((f, i) => (i === missing ? null : f));
  const distractors = ROTATIONS.filter((r) => r !== correct.rotation).map((rotation) => ({
    shape,
    color,
    rotation,
  }));
  return assemble(rng, 'pattern', d, ASK_FIGURE, { type: 'sequence', items: shown }, correct, distractors, (figure) => ({
    type: 'figure',
    figure,
  }), 'rotate');
}

function makePartRemovalPattern(rng: Rng, d: number): Question {
  const rows = d >= 5 && rng() < 0.5 ? 3 : 4;
  const total = rows * 2;
  const all = Array.from({ length: total }, (_, i) => i);
  const [c1, c2] = sample(rng, COLORS, 2);
  const orders =
    rows === 3
      ? [
          [0, 1, 2, 3],
          [5, 4, 3, 2],
        ]
      : d === 3
        ? [
            [0, 2, 4, 6],
            [1, 3, 5, 7],
          ]
        : d === 4
          ? [
              [0, 2, 4, 6],
              [6, 4, 2, 0],
              [1, 3, 5, 7],
              [7, 5, 3, 1],
            ]
          : [
              [0, 2, 4, 6],
              [6, 4, 2, 0],
              [1, 3, 5, 7],
              [7, 5, 3, 1],
              [0, 1, 2, 3],
              [7, 6, 5, 4],
            ];
  const order = pick(rng, orders);
  const items: PartStrip[] = Array.from({ length: 5 }, (_, step) => {
    const hidden = new Set(order.slice(0, step));
    return {
      rows,
      colors: [c1, c2],
      visible: all.filter((id) => !hidden.has(id)),
    };
  });
  const missing = d >= 5 && rng() < 0.4 ? 3 : 4;
  const correct = items[missing];
  const shown = items.map((s, i) => (i === missing ? null : s));

  let distractors: PartStrip[];
  if (missing === 4) {
    const prev = items[3];
    const extraIdx = pick(rng, correct.visible);
    const extra: PartStrip = {
      rows,
      colors: [c1, c2],
      visible: correct.visible.filter((x) => x !== extraIdx),
    };
    const wrongPiece: PartStrip = {
      rows,
      colors: [c1, c2],
      visible: items[3].visible.filter((x) => x !== extraIdx),
    };
    const colorSwap: PartStrip = { rows, colors: [c2, c1], visible: [...correct.visible] };
    distractors = [prev, extra, rng() < 0.5 ? wrongPiece : colorSwap];
  } else {
    const prev = items[2];
    const next = items[4];
    const wrongPiece: PartStrip = {
      rows,
      colors: [c1, c2],
      visible: items[2].visible.filter((x) => x !== order[3]),
    };
    distractors = [prev, next, wrongPiece];
  }

  return assemble(
    rng,
    'pattern',
    d,
    ASK_FIGURE,
    { type: 'partSequence', items: shown },
    correct,
    distractors,
    (strip) => ({ type: 'partStrip', strip }),
    'part-removal',
  );
}

function makeCountStepPattern(rng: Rng, d: number): Question {
  const rows = d >= 4 ? 5 : 4;
  const total = rows * 2;
  const step = d >= 4 ? 2 : 1;
  const start = d <= 2 ? 1 : d === 3 ? randInt(rng, 1, 3) : pick(rng, [1, 2] as const);
  const reverse = d >= 3 && rng() < 0.5;
  const order = Array.from({ length: total }, (_, i) => (reverse ? total - 1 - i : i));
  const [c1, c2] = sample(rng, COLORS, 2);
  const mk = (count: number): PartStrip => ({
    rows,
    colors: [c1, c2],
    visible: order.slice(0, count).sort((a, b) => a - b),
  });
  const items: PartStrip[] = Array.from({ length: 5 }, (_, i) => mk(start + i * step));
  const missing = d >= 5 ? 3 : 4;
  const correctCount = start + missing * step;
  const correct = items[missing];
  const shown = items.map((s, i) => (i === missing ? null : s));

  const countCandidates = [
    correctCount - 1,
    correctCount + 1,
    correctCount - 2,
    correctCount + 2,
    correctCount - 3,
    correctCount + 3,
  ].filter((n) => n >= 1 && n <= total && n !== correctCount);
  const distCounts: number[] = [];
  for (const n of countCandidates) {
    if (distCounts.length < 3 && !distCounts.includes(n)) distCounts.push(n);
  }
  const distractors = distCounts.map(mk);

  return assemble(
    rng,
    'pattern',
    d,
    ASK_FIGURE,
    { type: 'partSequence', items: shown },
    correct,
    distractors,
    (strip) => ({ type: 'partStrip', strip }),
    'count-step',
  );
}

export function generatePattern(rng: Rng, d: number): Question {
  if (d <= 1 && rng() < 0.5) return makeBlockPattern(rng, d, 'AB');
  if (d === 2) {
    const roll = rng();
    if (roll < 0.25) return makeBlockPattern(rng, d, 'AABB');
    if (roll < 0.5) return makeAsymmetricRotationPattern(rng, d);
    if (roll < 0.75) return makeCountStepPattern(rng, d);
  } else if (d === 3) {
    const roll = rng();
    if (roll < 0.2) {
      const t = rng();
      const tmpl: BlockTemplate = t < 0.35 ? 'ABC' : t < 0.65 ? 'AAB' : t < 0.9 ? 'ABB' : 'AAABBB';
      return makeBlockPattern(rng, d, tmpl);
    }
    if (roll < 0.4) return makeAsymmetricRotationPattern(rng, d);
    if (roll < 0.6) return makePartRemovalPattern(rng, d);
    if (roll < 0.8) return makeCountStepPattern(rng, d);
  } else if (d === 4) {
    const roll = rng();
    if (roll < 0.2) return makeBlockPattern(rng, d, 'AAABBB');
    if (roll < 0.4) return makeAsymmetricRotationPattern(rng, d);
    if (roll < 0.6) return makePartRemovalPattern(rng, d);
    if (roll < 0.8) return makeCountStepPattern(rng, d);
  } else if (d >= 5) {
    const roll = rng();
    if (roll < 0.2) return makeBlockPattern(rng, d, 'AABBCC');
    if (roll < 0.4) return makeBlockPattern(rng, d, 'AAABBB');
    if (roll < 0.6) return makePartRemovalPattern(rng, d);
    if (roll < 0.8) return makeCountStepPattern(rng, d);
  }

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
  const variant = d <= 2 ? 'cycle' : d === 4 ? 'rotate' : 'shape-color';
  return assemble(rng, 'pattern', d, ASK_FIGURE, { type: 'sequence', items: shown }, correct,
    figureDistractors(rng, correct, shapes, colors), (figure) => ({ type: 'figure', figure }), variant);
}

// --- Matris tamamlama (3×3) ------------------------------------------------
const GRID_MATRIX_SIZE = 3;
const GRID_MATRIX_CELLS = Array.from({ length: GRID_MATRIX_SIZE * GRID_MATRIX_SIZE }, (_, i) => i);
const ASK_GRID_MATRIX = 'Her satırda ilk iki kutu birleşince üçüncüsü oluşuyor. Soru işaretine hangisi gelmeli?';
// XOR'da kural söylenmez (çocuk bulur) ama "birleşince" de denmez: OR'a yönlendirip yanlış seçeneği doğru gösteriyordu.
const ASK_GRID_MATRIX_XOR = 'Her satırda üçüncü kutu, ilk iki kutudan bir kurala göre oluşuyor. Soru işaretine hangisi gelmeli?';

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
    op === 'xor' ? ASK_GRID_MATRIX_XOR : ASK_GRID_MATRIX,
    { type: 'gridMatrix', cells },
    correct,
    gridMatrixDistractors(rng, a2, b2, correct, opposite),
    (grid) => ({ type: 'grid', grid }),
    op === 'xor' ? 'xor' : 'overlap',
  );
}

function generateDotMatrix(rng: Rng, d: number): Question {
  const startCorner = randInt(rng, 0, 3) as Corner;
  if (d >= 5) {
    const palette = sample(rng, COLORS, 3);
    const drCorner = pick(rng, [1, 3] as const);
    const cells: DotCluster[] = Array.from({ length: 9 }, (_, i) => {
      const r = Math.floor(i / 3);
      const c = i % 3;
      return {
        count: 1 + r + c,
        corner: ((startCorner + r * drCorner + c) % 4) as Corner,
        color: palette[(r + c) % 3],
      };
    });
    const missing = 8;
    const correct = cells[missing];
    const shown = cells.map((cell, i) => (i === missing ? null : cell));
    const wrongColor1: DotCluster = { count: correct.count, corner: correct.corner, color: palette[0] };
    const wrongColor2: DotCluster = { count: correct.count, corner: correct.corner, color: palette[2] };
    const wrongCorner: DotCluster = {
      count: correct.count,
      corner: ((correct.corner + 1) % 4) as Corner,
      color: correct.color,
    };
    const wrongCount: DotCluster = { count: 4, corner: correct.corner, color: correct.color };
    const tableRepeat = pick(rng, [cells[7], cells[5], cells[4]]);
    return assemble(
      rng,
      'matrix',
      d,
      ASK_FIGURE,
      { type: 'dotMatrix', cells: shown },
      correct,
      [wrongColor1, wrongColor2, wrongCorner, wrongCount, tableRepeat],
      (cluster) => ({ type: 'dotCluster', cluster }),
      'dots',
    );
  }
  const color = pick(rng, COLORS);
  const cells: DotCluster[] = Array.from({ length: 9 }, (_, i) => {
    const r = Math.floor(i / 3);
    const c = i % 3;
    return {
      count: 1 + r + c,
      corner: ((startCorner + r + c) % 4) as Corner,
      color,
    };
  });
  const missing = 8;
  const correct = cells[missing];
  const shown = cells.map((cell, i) => (i === missing ? null : cell));
  const wrongCorner1: DotCluster = { count: 5, corner: ((startCorner + 1) % 4) as Corner, color };
  const wrongCorner2: DotCluster = {
    count: 5,
    corner: ((startCorner + pick(rng, [2, 3] as const)) % 4) as Corner,
    color,
  };
  const wrongCount1: DotCluster = { count: 4, corner: startCorner, color };
  const wrongCount2: DotCluster = { count: pick(rng, [3, 6] as const), corner: startCorner, color };
  const tableRepeat = pick(rng, [
    { count: 4, corner: ((startCorner + 3) % 4) as Corner, color },
    { count: 3, corner: ((startCorner + 2) % 4) as Corner, color },
    { count: 2, corner: ((startCorner + 1) % 4) as Corner, color },
  ]);
  return assemble(
    rng,
    'matrix',
    d,
    ASK_FIGURE,
    { type: 'dotMatrix', cells: shown },
    correct,
    [wrongCorner1, wrongCorner2, wrongCount1, wrongCount2, tableRepeat],
    (cluster) => ({ type: 'dotCluster', cluster }),
    'dots',
  );
}

const SLICE_COUNTS_4_FULL: readonly [number, number, number][] = [
  [1, 1, 2],
  [2, 1, 1],
  [1, 2, 1],
];
const SLICE_COUNTS_6_FULL: readonly [number, number, number][] = [
  [1, 1, 2],
  [1, 2, 1],
  [2, 1, 1],
  [1, 2, 2],
  [2, 1, 2],
  [2, 2, 1],
  [2, 2, 2],
  [3, 1, 1],
  [1, 3, 1],
  [3, 2, 1],
  [2, 3, 1],
];

function generateSliceMatrix(rng: Rng, d: number): Question | null {
  const slices: 4 | 6 = d === 3 ? 4 : 6;
  const allIdx = Array.from({ length: slices }, (_, i) => i);
  const toMask = (bits: number[]) => bits.reduce((m, i) => m | (1 << i), 0);

  const makeSliceRow = (minUnion: number): [number, number, number] => {
    const countsPool: readonly [number, number, number][] =
      slices === 4
        ? minUnion >= 4
          ? SLICE_COUNTS_4_FULL
          : [[1, 1, 1]]
        : minUnion >= 4
          ? SLICE_COUNTS_6_FULL
          : [...SLICE_COUNTS_6_FULL, [1, 1, 1]];
    const [nA, nB, nBoth] = pick(rng, countsPool);
    const picked = sample(rng, allIdx, nA + nB + nBoth);
    const onlyA = picked.slice(0, nA);
    const onlyB = picked.slice(nA, nA + nB);
    const both = picked.slice(nA + nB);
    const m0 = toMask([...onlyA, ...both]);
    const m1 = toMask([...onlyB, ...both]);
    return [m0, m1, m0 | m1];
  };

  const reqs = slices === 4 ? (rng() < 0.5 ? [3, 4, 4] : [4, 3, 4]) : [3, 4, 4];
  const rows: [number, number, number][] = [];
  for (let tries = 0; rows.length < 3; tries++) {
    if (tries >= 200) return null;
    const row = makeSliceRow(reqs[rows.length]);
    const [m0, m1, m2] = row;
    const dupPair = rows.some((r) => (r[0] === m0 && r[1] === m1) || (r[0] === m1 && r[1] === m0));
    const dupThird = slices === 6 && rows.some((r) => r[2] === m2);
    if (!dupPair && !dupThird) rows.push(row);
  }

  const rowColors = sample(rng, COLORS, 3);
  const cells: (SliceCircle | null)[] = Array.from({ length: 9 }, (_, i) => {
    if (i === 8) return null;
    const r = Math.floor(i / 3);
    const c = i % 3;
    return { slices, mask: rows[r][c], color: rowColors[r] };
  });

  const targetColor = rowColors[2];
  const [aMask, bMask, correctMask] = rows[2];
  const leftMask = aMask;
  const andTrapMask = rng() < 0.5 ? 0 : aMask & bMask;
  const xorMask = aMask ^ bMask;
  const used = new Set([leftMask, andTrapMask, xorMask]);
  const oneMissing: number[] = [];
  for (let i = 0; i < slices; i++) {
    if ((correctMask & (1 << i)) === 0) continue;
    const cand = correctMask & ~(1 << i);
    if (!used.has(cand)) oneMissing.push(cand);
  }
  if (oneMissing.length < 2) return null;
  const [miss1, miss2] = sample(rng, oneMissing, 2);

  const mk = (mask: number): SliceCircle => ({ slices, mask, color: targetColor });
  return assemble(
    rng,
    'matrix',
    d,
    ASK_FIGURE,
    { type: 'sliceMatrix', cells },
    mk(correctMask),
    [mk(leftMask), mk(andTrapMask), mk(xorMask), mk(miss1), mk(miss2)],
    (circle) => ({ type: 'sliceCircle', circle }),
    'slice',
  );
}

function arcSliceMask(slices: 4 | 6, start: number, count: number): number {
  let mask = 0;
  for (let i = 0; i < count; i++) mask |= 1 << ((start + i) % slices);
  return mask;
}

function generateCountStepMatrix(rng: Rng, d: number): Question {
  const slices = 6 as const;
  const startOffset = d <= 3 ? 0 : randInt(rng, 0, slices - 1);
  const base = d <= 3 ? 1 : pick(rng, [1, 2] as const);
  const palette = sample(rng, COLORS, 3);
  const latin = d >= 5;
  const colorAt = (r: number, c: number) => (latin ? palette[(r + c) % 3] : palette[r]);

  const cells: SliceCircle[] = Array.from({ length: 9 }, (_, i) => {
    const r = Math.floor(i / 3);
    const c = i % 3;
    return { slices, mask: arcSliceMask(slices, startOffset, base + r + c), color: colorAt(r, c) };
  });

  const missing = d >= 5 ? pick(rng, [4, 5, 7, 8] as const) : 8;
  const missR = Math.floor(missing / 3);
  const missC = missing % 3;
  const correctCount = base + missR + missC;
  const correct = cells[missing];
  const shown = cells.map((cell, i) => (i === missing ? null : cell));

  const otherCounts = [1, 2, 3, 4, 5, 6].filter((n) => n !== correctCount);
  let distractors: SliceCircle[];
  if (latin) {
    const wrongColor: SliceCircle = {
      slices,
      mask: correct.mask,
      color: palette[(missR + missC + 1) % 3],
    };
    const preferredCounts = [
      ...[correctCount - 1, correctCount + 1].filter((n) => n >= 1 && n <= 6),
      ...shuffle(
        rng,
        otherCounts.filter((n) => Math.abs(n - correctCount) > 1),
      ),
    ];
    distractors = [
      wrongColor,
      ...preferredCounts.slice(0, 4).map((cnt) => ({
        slices,
        mask: arcSliceMask(slices, startOffset, cnt),
        color: correct.color,
      })),
    ];
  } else {
    distractors = otherCounts.map((cnt) => ({
      slices,
      mask: arcSliceMask(slices, startOffset, cnt),
      color: correct.color,
    }));
  }

  return assemble(
    rng,
    'matrix',
    d,
    ASK_FIGURE,
    { type: 'sliceMatrix', cells: shown },
    correct,
    distractors,
    (circle) => ({ type: 'sliceCircle', circle }),
    'count-step',
  );
}

export function generateMatrix(rng: Rng, d: number): Question {
  if (d === 3) {
    const roll = rng();
    if (roll < 0.25) {
      const q = generateGridMatrix(rng, d, 'or');
      if (q) return q;
    } else if (roll < 0.5) {
      const q = generateSliceMatrix(rng, d);
      if (q) return q;
    } else if (roll < 0.75) {
      return generateCountStepMatrix(rng, d);
    }
  } else if (d >= 4) {
    const roll = rng();
    if (roll < 0.2) {
      const q = generateGridMatrix(rng, d, d >= 5 ? 'xor' : 'or');
      if (q) return q;
    } else if (roll < 0.4) {
      const q = generateSliceMatrix(rng, d);
      if (q) return q;
    } else if (roll < 0.6) {
      return generateDotMatrix(rng, d);
    } else if (roll < 0.8) {
      return generateCountStepMatrix(rng, d);
    }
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
    figureDistractors(rng, correct, S, C), (figure) => ({ type: 'figure', figure }), d <= 2 ? 'row-col' : 'latin');
}

// --- Sayı örüntüsü ----------------------------------------------------------
export function generateNumber(rng: Rng, d: number): Question {
  let items: number[];
  let variant: string;
  if (d <= 1) {
    const k = randInt(rng, 1, 3), s = randInt(rng, 1, 10);
    items = Array.from({ length: 5 }, (_, i) => s + k * i);
    variant = 'add';
  } else if (d === 2) {
    const k = randInt(rng, 2, 5) * (rng() < 0.5 ? -1 : 1), s = randInt(rng, 25, 40);
    items = Array.from({ length: 5 }, (_, i) => s + k * i);
    variant = k < 0 ? 'sub' : 'add';
  } else if (d === 3) {
    if (rng() < 0.5) {
      const a = randInt(rng, 1, 5);
      let b = randInt(rng, 1, 5);
      if (b === a) b = a + 1;
      items = [randInt(rng, 1, 10)];
      for (let i = 1; i < 6; i++) items.push(items[i - 1] + (i % 2 ? a : b));
      variant = 'alternating';
    } else {
      const de = randInt(rng, 1, 3);
      const doStep = pick(rng, [4, 5, 10] as const);
      const e0 = randInt(rng, 1, 5);
      const o0 = randInt(rng, 10, 20);
      items = [e0, o0, e0 + de, o0 + doStep, e0 + 2 * de, o0 + 2 * doStep];
      variant = 'interleaved';
    }
  } else if (d === 4) {
    const roll = rng();
    if (roll < 1 / 3) {
      const s = randInt(rng, 1, 3);
      items = Array.from({ length: 5 }, (_, i) => s * 2 ** i);
      variant = 'double';
    } else if (roll < 2 / 3) {
      const d0 = randInt(rng, 1, 3);
      // Başlangıç ≥3: 2,3,5,8 (s=2,d0=1) Fibonacci'ye de uyar → iki doğru cevap olurdu.
      items = [randInt(rng, 3, 10)];
      for (let i = 1; i < 5; i++) items.push(items[i - 1] + d0 + i - 1);
      variant = 'growing-step';
    } else {
      const c = pick(rng, [1, 2, -1] as const);
      const s = c < 0 ? randInt(rng, 2, 4) : randInt(rng, 1, 3);
      items = [s];
      for (let i = 1; i < 5; i++) items.push(items[i - 1] * 2 + c);
      variant = 'two-op';
    }
  } else {
    const roll = rng();
    if (roll < 1 / 3) {
      items = [randInt(rng, 1, 4), randInt(rng, 1, 4)];
      for (let i = 2; i < 6; i++) items.push(items[i - 1] + items[i - 2]);
      variant = 'fibonacci';
    } else if (roll < 2 / 3) {
      const spec = pick(rng, [
        { m: 2, c: -2, s: randInt(rng, 4, 5) },
        { m: 2, c: -1, s: randInt(rng, 2, 4) },
        { m: 2, c: 3, s: randInt(rng, 1, 2) },
        { m: 3, c: 1, s: 1 },
        { m: 3, c: -1, s: 2 },
      ]);
      items = [spec.s];
      for (let i = 1; i < 5; i++) items.push(items[i - 1] * spec.m + spec.c);
      variant = 'two-op';
    } else {
      const de = randInt(rng, 2, 4);
      const dec = rng() < 0.5;
      const doStep = dec ? -randInt(rng, 2, 5) : pick(rng, [3, 4, 5, 6, 7].filter((x) => x !== de));
      const e0 = randInt(rng, 2, 8);
      const o0 = dec ? randInt(rng, 30, 45) : randInt(rng, 20, 30);
      items = [e0, o0, e0 + de, o0 + doStep, e0 + 2 * de, o0 + 2 * doStep];
      variant = 'interleaved';
    }
  }

  const missing = d >= 5 ? randInt(rng, 3, items.length - 1) : items.length - 1;
  const correct = items[missing];
  const shown = items.map((n, i) => (i === missing ? null : n));
  const shownSet = new Set(shown.filter((n): n is number => n !== null));
  const prev = items[missing - 1];
  const next = missing < items.length - 1 ? items[missing + 1] : null;
  const increasing = correct > prev;
  const prevDiff = items[missing - 1] - items[missing - 2];

  const smartRaw: number[] = [];
  if (variant === 'add' || variant === 'sub') {
    const k = items[1] - items[0];
    smartRaw.push(prev + k + 1, prev + k - 1, prev + k + 2, prev + k - 2, prev + 2 * k);
  } else if (variant === 'interleaved') {
    const parity = missing % 2;
    const ownStep = items[parity + 2] - items[parity];
    const otherStep = items[1 - parity + 2] - items[1 - parity];
    smartRaw.push(
      correct + ownStep,
      correct - ownStep,
      prev + otherStep,
      correct + 1,
      correct - 1,
      correct + 2,
      correct - 2,
      correct + 3,
      correct - 3,
    );
  } else if (variant === 'alternating' || variant === 'double' || variant === 'growing-step') {
    smartRaw.push(prev + prevDiff, correct + 1, correct - 1, correct + 2, correct - 2, correct + 3, correct - 3);
  } else {
    smartRaw.push(prev + prevDiff, prev * 2, correct + 1, correct - 1, correct + 2, correct - 2, correct + 3, correct - 3);
  }

  const isValidDir = (v: number) =>
    v > 0 &&
    v !== correct &&
    !shownSet.has(v) &&
    (variant === 'interleaved' || (increasing ? v > prev : v < prev));

  const distractors: number[] = [];
  const tryAdd = (v: number) => {
    if (distractors.length < 3 && isValidDir(v) && !distractors.includes(v)) distractors.push(v);
  };

  const fallbackOffsets = [1, -1, 2, -2, 3, -3, 4, -4, 5, -5, 6, -6, 7, -7, 8, -8, 9, 10, 11, 12];
  const candidates = [...shuffle(rng, smartRaw), ...fallbackOffsets.map((dx) => correct + dx)];

  if (next !== null && variant !== 'interleaved') {
    candidates.filter((v) => v < next).forEach(tryAdd);
  }
  candidates.forEach(tryAdd);
  for (let step = 1; distractors.length < 3 && step <= 30; step++) {
    if (variant === 'interleaved') {
      tryAdd(correct + step);
      tryAdd(correct - step);
    } else {
      tryAdd(increasing ? prev + step : prev - step);
    }
  }

  return assemble(rng, 'number', d, 'Soru işaretinin yerine hangi sayı gelmeli?',
    { type: 'numbers', items: shown }, correct, distractors, (value) => ({ type: 'number', value }), variant);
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
    { type: 'memory', grid: correct, memorizeMs }, correct, distractors, (grid) => ({ type: 'grid', grid }), 'grid-recall');
}

// --- Ayna simetrisi ve zihinsel döndürme (şekil ızgarası) -------------------
const shapeSize = (d: number) => (d <= 2 ? 3 : d <= 4 ? 4 : 5);
const shapeCount = (d: number) => [3, 4, 5, 6, 7][d - 1];

function allNearMisses(g: Grid): Grid[] {
  const out: Grid[] = [];
  const n = g.size;
  for (const from of g.lit) {
    const rest = g.lit.filter((i) => i !== from);
    for (const i of rest) {
      const r = Math.floor(i / n);
      const c = i % n;
      const adj = [
        [r - 1, c],
        [r + 1, c],
        [r, c - 1],
        [r, c + 1],
      ]
        .filter(([y, x]) => y >= 0 && x >= 0 && y < n && x < n)
        .map(([y, x]) => y * n + x);
      for (const to of adj) {
        if (!g.lit.includes(to)) {
          out.push({ size: n, lit: [...rest, to].sort((a, b) => a - b) });
        }
      }
    }
  }
  return out;
}

function isConnected(g: Grid): boolean {
  if (g.lit.length <= 1) return true;
  const n = g.size;
  const set = new Set(g.lit);
  const seen = new Set<number>([g.lit[0]]);
  const stack = [g.lit[0]];
  while (stack.length > 0) {
    const cur = stack.pop()!;
    const r = Math.floor(cur / n);
    const c = cur % n;
    for (const [nr, nc] of [
      [r - 1, c],
      [r + 1, c],
      [r, c - 1],
      [r, c + 1],
    ]) {
      if (nr >= 0 && nr < n && nc >= 0 && nc < n) {
        const idx = nr * n + nc;
        if (set.has(idx) && !seen.has(idx)) {
          seen.add(idx);
          stack.push(idx);
        }
      }
    }
  }
  return seen.size === g.lit.length;
}

function hasDegreeThree(g: Grid): boolean {
  const n = g.size;
  const set = new Set(g.lit);
  for (const idx of g.lit) {
    const r = Math.floor(idx / n);
    const c = idx % n;
    let deg = 0;
    if (r > 0 && set.has((r - 1) * n + c)) deg++;
    if (r + 1 < n && set.has((r + 1) * n + c)) deg++;
    if (c > 0 && set.has(r * n + c - 1)) deg++;
    if (c + 1 < n && set.has(r * n + c + 1)) deg++;
    if (deg >= 3) return true;
  }
  return false;
}

function isSquare2x2(g: Grid): boolean {
  if (g.lit.length !== 4) return false;
  const n = g.size;
  const rows = g.lit.map((i) => Math.floor(i / n));
  const cols = g.lit.map((i) => i % n);
  return Math.max(...rows) - Math.min(...rows) === 1 && Math.max(...cols) - Math.min(...cols) === 1;
}

/** Sabit veya şanssız RNG durumunda deterministik asimetrik L-polimino üretir. */
function fallbackAsymmetricPolyomino(size: number, count: number): Grid {
  const cells: number[] = [];
  for (let r = 0; r < size && cells.length < count - 1; r++) cells.push(r * size);
  for (let c = 1; c < size && cells.length < count; c++) cells.push(c);
  if (cells.length < count) {
    for (let i = 0; i < size * size && cells.length < count; i++) {
      if (!cells.includes(i)) cells.push(i);
    }
  }
  return { size, lit: cells.sort((a, b) => a - b) };
}

/** Sabit veya şanssız RNG durumunda deterministik kiral L-polimino üretir (iki kol uzunluğu farklı). */
function fallbackChiralPolyomino(size: number, count: number): Grid {
  const cells: number[] = [];
  for (let r = 0; r < size; r++) cells.push(r * size);
  for (let c = 1; c < size && cells.length < count; c++) cells.push((size - 1) * size + c);
  return { size, lit: cells.sort((a, b) => a - b) };
}

/**
 * Şekil çeldiricileri: konumdan bağımsız (shapeKey) hepsi farklı, hiçbiri `forbidden` içinde değil.
 * `forbidden` = doğru sayılabilecek şekiller (ör. başka bir döndürme açısı).
 */
function shapeDistractors(
  rng: Rng,
  correct: Grid,
  forbidden: Set<string>,
  preferred: Grid[],
  fallback: () => Grid,
  requireConnected = false,
): Grid[] {
  const out: Grid[] = [];
  const seen = new Set([shapeKey(correct), ...forbidden]);
  const tryAdd = (g: Grid) => {
    const k = shapeKey(g);
    if (out.length >= 3 || seen.has(k)) return;
    if (requireConnected && (!isConnected(g) || g.lit.length !== correct.lit.length)) return;
    seen.add(k);
    out.push(g);
  };
  shuffle(rng, preferred).forEach(tryAdd);
  for (let guard = 0; out.length < 3 && guard < 200; guard++) tryAdd(fallback());
  if (out.length < 3) {
    for (const seed of [correct, ...preferred]) {
      for (const cand of allNearMisses(seed)) {
        tryAdd(cand);
        if (out.length >= 3) break;
      }
      if (out.length >= 3) break;
    }
  }
  if (out.length < 3) throw new Error('Yeterli çeldirici üretilemedi');
  return out;
}

function generateCompoundMirror(rng: Rng, d: number): Question {
  const layerCount = d >= 5 ? 3 : 2;
  const pieces = sample(rng, ASYMMETRIC_PIECES, layerCount);
  const colors = sample(rng, COLORS, layerCount);
  const base: CompoundShape = {
    layers: pieces.map((piece, i) => ({
      piece,
      color: colors[i],
      flipX: rng() < 0.5,
      flipY: rng() < 0.5,
    })),
  };
  const mirrorH = (s: CompoundShape): CompoundShape => ({
    layers: s.layers.map((l) => ({ ...l, flipX: !l.flipX })),
  });
  const flipV = (s: CompoundShape): CompoundShape => ({
    layers: [...s.layers].reverse().map((l) => ({ ...l, flipY: !l.flipY })),
  });
  const partialH = (s: CompoundShape, flipped: number[]): CompoundShape => {
    const set = new Set(flipped);
    return {
      layers: s.layers.map((l, i) => (set.has(i) ? { ...l, flipX: !l.flipX } : l)),
    };
  };
  const correct = mirrorH(base);
  let distractors: CompoundShape[];
  if (layerCount === 2) {
    distractors = [partialH(base, [0]), partialH(base, [1]), flipV(base)];
  } else {
    // d5: üst (ve alt) katman doğru yansıtılmış ama orta katman yansıtılmamış çeldirici mutlaka bulunur;
    // ikinci kısmi çeldiricide de 2 katman doğru, 1 katman yanlış olur.
    distractors = [
      partialH(base, [0, 2]),
      rng() < 0.5 ? partialH(base, [0, 1]) : partialH(base, [1, 2]),
      flipV(base),
    ];
  }
  return assemble(
    rng,
    'mirror',
    d,
    'Ayna sağ tarafta. Şeklin aynadaki görüntüsü hangisi?',
    { type: 'compoundShape', shape: base, mirrorLine: true },
    correct,
    distractors,
    (shape) => ({ type: 'compoundShape', shape }),
    'compound',
  );
}

export function generateMirror(rng: Rng, d: number): Question {
  if (d >= 4 && rng() < 0.5) return generateCompoundMirror(rng, d);
  const size = shapeSize(d);
  const count = shapeCount(d);
  let p = randomPolyomino(rng, size, count);
  for (let tries = 0; tries < 200 && shapeKey(mirror(p)) === shapeKey(p); tries++) {
    p = randomPolyomino(rng, size, count);
  }
  if (shapeKey(mirror(p)) === shapeKey(p)) {
    p = fallbackAsymmetricPolyomino(size, count);
  }
  const correct = mirror(p);
  // Şeklin kendisi iyi bir çeldirici; ama döndürülmüş/başka eksende yansımış halleri tartışmalı olur.
  const forbidden = allTransformKeys(p);
  forbidden.delete(shapeKey(p));
  const origKey = shapeKey(p);

  const nearAll = allNearMisses(correct);
  const nearConnected = shuffle(rng, nearAll.filter(isConnected));
  const nearRest = shuffle(rng, nearAll.filter((g) => !isConnected(g)));

  const distractors: Grid[] = [];
  const seen = new Set([shapeKey(correct), ...forbidden]);
  const tryAddNear = (g: Grid) => {
    const k = shapeKey(g);
    if (distractors.length >= 2 || seen.has(k) || k === origKey) return;
    seen.add(k);
    distractors.push(g);
  };
  nearConnected.forEach(tryAddNear);
  nearRest.forEach(tryAddNear);

  // 3. çeldirici: en fazla 1 adet yansıtılmamış orijinal (d>=4'te yarı olasılıkla 3. de doğruya yakın)
  const wantOriginal = d <= 3 || rng() < 0.5;
  const tryAddAny = (g: Grid) => {
    const k = shapeKey(g);
    if (distractors.length >= 3 || seen.has(k)) return;
    seen.add(k);
    distractors.push(g);
  };
  if (wantOriginal) tryAddAny(p);
  nearConnected.forEach(tryAddAny);
  nearRest.forEach(tryAddAny);
  if (!wantOriginal) tryAddAny(p);
  for (let guard = 0; distractors.length < 3 && guard < 200; guard++) {
    tryAddAny(nearMiss(rng, correct));
  }
  if (distractors.length < 3) {
    for (const cand of allNearMisses(p)) {
      tryAddAny(cand);
      if (distractors.length >= 3) break;
    }
  }
  if (distractors.length < 3) throw new Error('Yeterli ayna çeldiricisi üretilemedi');

  return assemble(rng, 'mirror', d, 'Ayna sağ tarafta. Şeklin aynadaki görüntüsü hangisi?',
    { type: 'shape', grid: p, mirrorLine: true }, correct, distractors, (grid) => ({ type: 'grid', grid }), 'grid');
}

export function generateRotation(rng: Rng, d: number): Question {
  // 3 hücreli şekiller (I, L) hep aynalı-simetrik → en az 4 hücre.
  const size = shapeSize(d);
  const count = Math.max(4, shapeCount(d));
  for (let tries = 0; tries < 200; tries++) {
    const p = randomPolyomino(rng, size, count);
    const rotations = new Set([0, 1, 2, 3].map((k) => shapeKey(rotate(p, k))));
    const turns = [1, 2, 3].filter((k) => shapeKey(rotate(p, k)) !== shapeKey(p));
    // Aynalı hali bir döndürmeye eşitse (simetrik şekil) aynalı çeldirici de "doğru" olurdu.
    const chiral = [0, 1, 2, 3].every((k) => !rotations.has(shapeKey(rotate(mirror(p), k))));
    if (chiral && turns.length) return rotationQuestion(rng, d, p, rotations, turns);
  }
  const p = fallbackChiralPolyomino(size, count);
  const rotations = new Set([0, 1, 2, 3].map((k) => shapeKey(rotate(p, k))));
  const turns = [1, 2, 3].filter((k) => shapeKey(rotate(p, k)) !== shapeKey(p));
  return rotationQuestion(rng, d, p, rotations, turns);
}

function rotationQuestion(rng: Rng, d: number, p: Grid, rotations: Set<string>, turns: number[]): Question {
  const correct = rotate(p, pick(rng, turns));
  const mirrors = [0, 1, 2, 3].map((k) => rotate(mirror(p), k));
  const connectedNear = allNearMisses(correct).filter(isConnected);
  const cleanNear = connectedNear.filter((g) => !hasDegreeThree(g) && !isSquare2x2(g));

  const distractors: Grid[] = [];
  const seen = new Set([shapeKey(correct), ...rotations]);
  const tryAdd = (g: Grid) => {
    if (distractors.length >= 3) return;
    if (g.lit.length !== correct.lit.length || !isConnected(g)) return;
    const k = shapeKey(g);
    if (seen.has(k)) return;
    seen.add(k);
    distractors.push(g);
  };

  shuffle(rng, mirrors).forEach(tryAdd);
  shuffle(rng, cleanNear).forEach(tryAdd);
  shuffle(rng, connectedNear).forEach(tryAdd);
  for (let guard = 0; distractors.length < 3 && guard < 200; guard++) {
    tryAdd(randomPolyomino(rng, p.size, p.lit.length));
  }
  if (distractors.length < 3) {
    const rest = shapeDistractors(rng, correct, seen, [], () => randomPolyomino(rng, p.size, p.lit.length), true);
    rest.forEach(tryAdd);
  }

  return assemble(rng, 'rotation', d, 'Hangisi bu şeklin döndürülmüş hali?',
    { type: 'shape', grid: p }, correct, distractors, (grid) => ({ type: 'grid', grid }), 'grid-rotate');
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
      'reverse',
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
  const variant = matchColor ? 'match-color' : prompt === ASK_CIPHER_IGNORE_COLOR ? 'ignore-color' : 'forward';
  return assemble(
    rng,
    'cipher',
    d,
    prompt,
    { type: 'cipher', key, matchColor, query: { kind: 'figures', figures } },
    correct,
    distractors,
    (value) => ({ type: 'number', value }),
    variant,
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
  subgrid: generateSubgrid,
  complete: generateComplete,
  odd: generateOdd,
  shadow: generateShadow,
  assemble: generateAssemble,
  cubes: generateCubes,
  relation: generateRelation,
  balance: generateBalance,
  fold: generateFold,
  closure: generateClosure,
  puzzle: generatePuzzle,
  hidden: generateHidden,
  count: generateCount,
  topview: generateTopview,
  span: generateSpan,
  difference: generateDifference,
  constancy: generateConstancy,
  negative: generateNegative,
  cubenet: generateCubenet,
  path: generatePath,
};

export const generateQuestion = (rng: Rng, skill: ProceduralSkill, difficulty: number) =>
  GENERATORS[skill](rng, Math.max(1, Math.min(5, Math.round(difficulty))));
