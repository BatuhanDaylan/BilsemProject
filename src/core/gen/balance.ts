import { assemble } from '../generators';
import { pick, sample, shuffle } from '../random';
import type { BalanceScale, ColorKey, Figure, Question, Rng, ShapeKind } from '../types';

const PROMPT = 'Sağ kefeye ne konursa terazi dengede kalır?';
const SHAPES: readonly ShapeKind[] = ['circle', 'square', 'triangle', 'star', 'diamond'];
const COLORS: readonly ColorKey[] = ['red', 'blue', 'green', 'orange', 'purple'];
const MAX_PAN_ITEMS = 5;

type QuerySpec = { left: readonly number[]; right: readonly number[] };
type BalanceTemplate = {
  weights: readonly number[];
  scales: readonly [readonly number[], readonly number[]][];
  queries: readonly QuerySpec[];
};

const TEMPLATES: Record<number, readonly BalanceTemplate[]> = {
  1: [
    {
      weights: [1, 2],
      scales: [[[0, 0], [1]]],
      queries: [
        { left: [1, 0], right: [0, 0, 0] },
        { left: [1, 1], right: [0, 0, 0, 0] },
        { left: [0, 0, 0], right: [1, 0] },
        { left: [0, 0, 0, 0], right: [1, 1] },
      ],
    },
    {
      weights: [1, 3],
      scales: [[[0, 0, 0], [1]]],
      queries: [
        { left: [1, 0], right: [0, 0, 0, 0] },
        { left: [0, 0, 0, 0], right: [1, 0] },
      ],
    },
  ],
  2: [
    {
      weights: [1, 2],
      scales: [[[1, 0], [0, 0, 0]]],
      queries: [
        { left: [1, 1], right: [0, 0, 0, 0] },
        { left: [1, 0, 0], right: [1, 1] },
        { left: [0, 0, 0, 0, 0], right: [1, 1, 0] },
      ],
    },
    {
      weights: [1, 3],
      scales: [[[0, 0, 0], [1]]],
      queries: [
        { left: [1, 0, 0], right: [0, 0, 0, 0, 0] },
        { left: [0, 0, 0, 0, 0], right: [1, 0, 0] },
      ],
    },
    {
      weights: [2, 3],
      scales: [[[0, 0, 0], [1, 1]]],
      queries: [
        { left: [1, 1, 0], right: [0, 0, 0, 0] },
        { left: [0, 0, 0, 0], right: [1, 1, 0] },
        { left: [1, 1, 1], right: [0, 0, 0, 1] },
        { left: [0, 0, 0, 1], right: [1, 1, 1] },
      ],
    },
  ],
  3: [
    {
      weights: [1, 2, 4],
      scales: [
        [[0, 0], [1]],
        [[1, 1], [2]],
      ],
      queries: [
        { left: [2], right: [0, 0, 0, 0] },
        { left: [2], right: [1, 0, 0] },
        { left: [2, 1], right: [1, 1, 1] },
        { left: [1, 1, 1], right: [2, 1] },
      ],
    },
    {
      weights: [1, 2, 3],
      scales: [
        [[0, 0], [1]],
        [[0, 1], [2]],
      ],
      queries: [
        { left: [2], right: [0, 0, 0] },
        { left: [2, 0], right: [1, 1] },
        { left: [1, 1], right: [2, 0] },
        { left: [2, 1], right: [1, 1, 0] },
      ],
    },
  ],
  4: [
    {
      weights: [1, 2, 3],
      scales: [
        [[0, 0], [1]],
        [[1, 1], [2, 0]],
      ],
      queries: [
        { left: [2, 2], right: [1, 1, 1] },
        { left: [2, 1], right: [1, 1, 0] },
        { left: [2, 0, 0], right: [1, 1, 0] },
        { left: [1, 1, 1], right: [2, 2] },
      ],
    },
    {
      weights: [1, 3, 4],
      scales: [
        [[0, 0, 0], [1]],
        [[1, 0], [2]],
      ],
      queries: [
        { left: [2], right: [0, 0, 0, 0] },
        { left: [2, 0, 0], right: [1, 1] },
        { left: [1, 1], right: [2, 0, 0] },
        { left: [2, 1], right: [1, 1, 0] },
      ],
    },
    {
      weights: [1, 2, 4],
      scales: [
        [[0, 0], [1]],
        [[1, 0, 0], [2]],
      ],
      queries: [
        { left: [2, 1], right: [1, 1, 1] },
        { left: [2, 0, 0], right: [1, 1, 1] },
        { left: [2, 0], right: [1, 1, 0] },
      ],
    },
  ],
  5: [
    {
      weights: [2, 3, 4],
      scales: [
        [[0, 0], [2]],
        [[0, 2], [1, 1]],
      ],
      queries: [
        { left: [1, 1, 0], right: [2, 2] },
        { left: [2, 2], right: [1, 1, 0] },
        { left: [1, 2], right: [0, 0, 1] },
        { left: [0, 0, 1], right: [1, 2] },
        { left: [1, 1, 2], right: [0, 2, 2] },
      ],
    },
    {
      weights: [1, 2, 3],
      scales: [
        [[0, 2], [1, 1]],
        [[0, 1], [2]],
      ],
      queries: [
        { left: [2, 2], right: [1, 1, 1] },
        { left: [1, 1, 0], right: [2, 1] },
        { left: [2, 1], right: [0, 0, 0, 1] },
        { left: [2, 0, 0], right: [1, 1, 0] },
      ],
    },
    {
      weights: [1, 3, 4],
      scales: [
        [[0, 1], [2]],
        [[0, 0, 2], [1, 1]],
      ],
      queries: [
        { left: [2, 0, 0], right: [1, 1] },
        { left: [1, 1], right: [2, 0, 0] },
        { left: [2, 1], right: [1, 1, 0] },
        { left: [2, 2], right: [1, 1, 0, 0] },
      ],
    },
    {
      weights: [1, 2, 4],
      scales: [
        [[0, 0, 2], [1, 1, 1]],
        [[0, 0], [1]],
      ],
      queries: [
        { left: [2, 0], right: [1, 1, 0] },
        { left: [2, 1], right: [1, 1, 1] },
        { left: [1, 1, 1], right: [2, 0, 0] },
      ],
    },
  ],
};

const multisetKey = (items: readonly number[]): string => [...items].sort((a, b) => a - b).join(',');

const sumWeight = (items: readonly number[], weights: readonly number[]): number =>
  items.reduce((total, idx) => total + weights[idx], 0);

function enumerateMultisets(symbolCount: number, maxLen: number): number[][] {
  const out: number[][] = [];
  const cur: number[] = [];
  const dfs = (start: number) => {
    if (cur.length > 0) out.push([...cur]);
    if (cur.length === maxLen) return;
    for (let s = start; s < symbolCount; s++) {
      cur.push(s);
      dfs(s);
      cur.pop();
    }
  };
  dfs(0);
  return out;
}

function validAssignments(scales: readonly [readonly number[], readonly number[]][], k: number): number[][] {
  const results: number[][] = [];
  const cur = new Array<number>(k);
  const dfs = (pos: number) => {
    if (pos === k) {
      if (scales.every(([l, r]) => sumWeight(l, cur) === sumWeight(r, cur))) {
        results.push([...cur]);
      }
      return;
    }
    for (let w = 1; w <= 4; w++) {
      cur[pos] = w;
      dfs(pos + 1);
    }
  };
  dfs(0);
  return results;
}

function buildDistractors(
  rng: Rng,
  template: BalanceTemplate,
  query: QuerySpec,
  assignments: readonly number[][],
): number[][] | null {
  const k = template.weights.length;
  const targetWeight = sumWeight(query.left, template.weights);
  const correctKey = multisetKey(query.right);
  const queryKey = multisetKey(query.left);

  const allCandidates = enumerateMultisets(k, MAX_PAN_ITEMS).filter((cand) => {
    const key = multisetKey(cand);
    if (key === correctKey || key === queryKey) return false;
    const leftW = query.left;
    return assignments.every((w) => sumWeight(cand, w) !== sumWeight(leftW, w));
  });

  const near = allCandidates.filter(
    (cand) =>
      Math.abs(sumWeight(cand, template.weights) - targetWeight) <= 2 &&
      Math.abs(cand.length - query.right.length) <= 1,
  );
  const mid = allCandidates.filter((cand) => Math.abs(sumWeight(cand, template.weights) - targetWeight) <= 3);

  const chosen: number[][] = [];
  const seen = new Set<string>();
  const tryAdd = (cand: number[]) => {
    if (chosen.length >= 3) return;
    const key = multisetKey(cand);
    if (seen.has(key)) return;
    seen.add(key);
    chosen.push(cand);
  };

  shuffle(rng, near).forEach(tryAdd);
  if (chosen.length < 3) shuffle(rng, mid).forEach(tryAdd);
  if (chosen.length < 3) shuffle(rng, allCandidates).forEach(tryAdd);
  return chosen.length === 3 ? chosen : null;
}

function buildFromTemplate(rng: Rng, level: number, template: BalanceTemplate, query: QuerySpec): Question | null {
  const k = template.weights.length;
  const assignments = validAssignments(template.scales, k);
  if (assignments.length === 0) return null;

  const w0 = assignments[0];
  const proportional = assignments.every((w) => w.every((val, i) => val * w0[0] === w0[i] * w[0]));
  if (!proportional) return null;
  if (!assignments.every((w) => sumWeight(query.left, w) === sumWeight(query.right, w))) return null;

  const distractors = buildDistractors(rng, template, query, assignments);
  if (!distractors) return null;

  const pickedShapes = sample(rng, SHAPES, k);
  const pickedColors = sample(rng, COLORS, k);
  const palette: Figure[] = pickedShapes.map((shape, i) => ({
    shape,
    color: pickedColors[i],
    rotation: 0,
  }));

  const toFigs = (indices: readonly number[]): Figure[] =>
    [...indices].sort((a, b) => a - b).map((idx) => palette[idx]);

  const scales: BalanceScale[] = shuffle(rng, template.scales).map(([left, right]) =>
    rng() < 0.5 ? { left: toFigs(left), right: toFigs(right) } : { left: toFigs(right), right: toFigs(left) },
  );

  const queryLeft = toFigs(query.left);
  const correct = toFigs(query.right);
  const distractorFigs = distractors.map(toFigs);

  return assemble(
    rng,
    'balance',
    level,
    PROMPT,
    { type: 'balance', scales, queryLeft },
    correct,
    distractorFigs,
    (items) => ({ type: 'balancePan', items }),
    template.scales.length === 1 ? 'single-scale' : 'double-scale',
  );
}

const PROMPT_EQUATION = 'Şekillerin sayı değerini bul. Soru işaretine hangi sayı gelmeli?';

function generateBalanceEquation(rng: Rng, level: number): Question {
  const k = level <= 1 ? 1 : level <= 3 ? 2 : 3;
  const pickedShapes = sample(rng, SHAPES, k);
  const pickedColors = sample(rng, COLORS, k);
  const figs: Figure[] = pickedShapes.map((shape, i) => ({
    shape,
    color: pickedColors[i],
    rotation: 0,
  }));
  const vals = sample(rng, level <= 2 ? [1, 2, 3, 4, 5, 6] : [2, 3, 4, 5, 6, 7], k);

  let equations: { left: Figure[]; total: number }[];
  let query: Figure[];
  let correct: number;

  if (level <= 1) {
    const mult = rng() < 0.5 ? 2 : 3;
    equations = [{ left: Array.from({ length: mult }, () => figs[0]), total: mult * vals[0] }];
    query = [figs[0]];
    correct = vals[0];
  } else if (level === 2) {
    equations = [
      { left: [figs[0], figs[0]], total: 2 * vals[0] },
      { left: [figs[0], figs[1]], total: vals[0] + vals[1] },
    ];
    query = [figs[1]];
    correct = vals[1];
  } else if (level === 3) {
    equations = [
      { left: [figs[0], figs[0]], total: 2 * vals[0] },
      { left: [figs[0], figs[1]], total: vals[0] + vals[1] },
    ];
    query = [figs[1], figs[1]];
    correct = 2 * vals[1];
  } else if (level === 4) {
    equations = [
      { left: [figs[0], figs[0]], total: 2 * vals[0] },
      { left: [figs[0], figs[1]], total: vals[0] + vals[1] },
      { left: [figs[1], figs[2]], total: vals[1] + vals[2] },
    ];
    query = [figs[2]];
    correct = vals[2];
  } else {
    equations = [
      { left: [figs[0], figs[0], figs[0]], total: 3 * vals[0] },
      { left: [figs[0], figs[1]], total: vals[0] + vals[1] },
      { left: [figs[1], figs[2]], total: vals[1] + vals[2] },
    ];
    query = [figs[0], figs[2]];
    correct = vals[0] + vals[2];
  }

  const distractors: number[] = [];
  const add = (v: number) => {
    if (distractors.length < 3 && v > 0 && v !== correct && !distractors.includes(v)) distractors.push(v);
  };
  shuffle(rng, [correct + 1, correct - 1, correct + 2, correct - 2, correct + 3, correct - 3]).forEach(add);
  for (let delta = 1; distractors.length < 3; delta++) {
    add(correct + delta);
    add(correct - delta);
  }

  return assemble(
    rng,
    'balance',
    level,
    PROMPT_EQUATION,
    { type: 'balanceEquation', equations, query },
    correct,
    distractors,
    (value) => ({ type: 'number', value }),
    'equation',
  );
}

/** Figürsel Eşitlik: dengedeki terazilerden gizli ağırlıkları çıkarıp soruyu dengeleyen grubu bul. */
export function generateBalance(rng: Rng, d: number): Question {
  const level = Math.max(1, Math.min(5, Math.round(d)));
  if (rng() < 0.3) return generateBalanceEquation(rng, level);
  const pool = TEMPLATES[level];

  for (let tries = 0; tries < 200; tries++) {
    const template = pick(rng, pool);
    const query = pick(rng, template.queries);
    const q = buildFromTemplate(rng, level, template, query);
    if (q) return q;
  }

  const fallback = pool[0];
  return buildFromTemplate(rng, level, fallback, fallback.queries[0])!;
}
