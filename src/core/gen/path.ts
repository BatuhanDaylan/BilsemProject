import { assemble } from '../generators';
import { pick, randInt, shuffle } from '../random';
import type { ColorKey, PathDir, PathMarker, PathStep, Question, Rng } from '../types';

/**
 * Yön Takibi: ızgarada başlangıç hücresinden ok dizisini (arrows) veya tekrarlı ok kodunu (repeat)
 * izleyerek varılan hücreyi bulma. Yol hiçbir ara adımda ızgara dışına çıkmaz.
 */

const DIRS: readonly PathDir[] = ['up', 'right', 'down', 'left'];
const DELTA: Record<PathDir, readonly [number, number]> = {
  up: [-1, 0],
  right: [0, 1],
  down: [1, 0],
  left: [0, -1],
};
const OPPOSITE: Record<PathDir, PathDir> = {
  up: 'down',
  down: 'up',
  left: 'right',
  right: 'left',
};
const MIRROR_LR: Record<PathDir, PathDir> = {
  up: 'up',
  down: 'down',
  left: 'right',
  right: 'left',
};
const MIRROR_UD: Record<PathDir, PathDir> = {
  up: 'down',
  down: 'up',
  left: 'left',
  right: 'right',
};
const PERP: Record<PathDir, readonly PathDir[]> = {
  up: ['left', 'right'],
  down: ['left', 'right'],
  left: ['up', 'down'],
  right: ['up', 'down'],
};

const COLORS: readonly ColorKey[] = ['red', 'blue', 'green', 'orange', 'purple'];
const MARKERS: readonly PathMarker[] = ['circle', 'star'];
const GRID_SIZES = [3, 3, 4, 5, 5] as const;
const MAX_TRIES = 200;

const ASK_ARROWS = 'Oklara göre ilerleyince hangi kutuya varırsın?';
const ASK_REPEAT = 'Sayı ve oklara göre ilerleyince hangi kutuya varırsın?';

function inBounds(size: number, r: number, c: number): boolean {
  return r >= 0 && r < size && c >= 0 && c < size;
}

function simulate(size: number, start: number, steps: readonly PathStep[]): number | null {
  let r = Math.floor(start / size);
  let c = start % size;
  for (const step of steps) {
    if (step.count <= 0) continue;
    const [dr, dc] = DELTA[step.dir];
    for (let k = 0; k < step.count; k++) {
      r += dr;
      c += dc;
      if (!inBounds(size, r, c)) return null;
    }
  }
  return r * size + c;
}

function maxReach(size: number, r: number, c: number, dir: PathDir): number {
  if (dir === 'up') return r;
  if (dir === 'down') return size - 1 - r;
  if (dir === 'left') return c;
  return size - 1 - c;
}

type PathSpec = { size: number; start: number; steps: PathStep[]; end: number };

function fallbackPath(d: number, mode: 'arrows' | 'repeat'): PathSpec {
  const size = GRID_SIZES[d - 1];
  if (mode === 'arrows') {
    const pattern: PathDir[] = ['right', 'down', 'right', 'down', 'right', 'down'];
    const steps: PathStep[] = pattern.slice(0, d + 1).map((dir) => ({ dir, count: 1 }));
    return { size, start: 0, steps, end: simulate(size, 0, steps)! };
  }
  const steps: PathStep[] =
    d === 3
      ? [
          { dir: 'right', count: 2 },
          { dir: 'down', count: 1 },
        ]
      : d === 4
        ? [
            { dir: 'right', count: 3 },
            { dir: 'down', count: 2 },
            { dir: 'left', count: 1 },
          ]
        : [
            { dir: 'right', count: 3 },
            { dir: 'down', count: 2 },
            { dir: 'left', count: 2 },
            { dir: 'down', count: 1 },
          ];
  return { size, start: 0, steps, end: simulate(size, 0, steps)! };
}

function tryBuildArrows(rng: Rng, d: number): PathSpec | null {
  const size = GRID_SIZES[d - 1];
  const arrowCount = d + 1; // d1: 2, d2: 3, d3: 4, d4: 5, d5: 6
  let r = randInt(rng, 0, size - 1);
  let c = randInt(rng, 0, size - 1);
  const start = r * size + c;
  const steps: PathStep[] = [];
  const usedDirs = new Set<PathDir>();

  for (let i = 0; i < arrowCount; i++) {
    const prev = steps[i - 1]?.dir;
    let valid = DIRS.filter((dir) => {
      if (prev && dir === OPPOSITE[prev]) return false;
      const [dr, dc] = DELTA[dir];
      return inBounds(size, r + dr, c + dc);
    });
    if (valid.length === 0) return null;
    if (i === arrowCount - 1 && usedDirs.size === 1) {
      const turning = valid.filter((dir) => !usedDirs.has(dir));
      if (turning.length > 0) valid = turning;
    }
    const dir = pick(rng, valid);
    const [dr, dc] = DELTA[dir];
    r += dr;
    c += dc;
    steps.push({ dir, count: 1 });
    usedDirs.add(dir);
  }

  const end = r * size + c;
  if (end === start || usedDirs.size < 2) return null;
  return { size, start, steps, end };
}

function tryBuildRepeat(rng: Rng, d: number): PathSpec | null {
  const size = GRID_SIZES[d - 1];
  const tokenCount = d === 3 ? 2 : d === 4 ? 3 : 4;
  const maxPerStep = d === 5 ? 4 : 3;
  const minTotal = d === 3 ? 3 : d === 4 ? 5 : 7;
  const minRepeats = d === 5 ? 2 : 1;

  let r = randInt(rng, 0, size - 1);
  let c = randInt(rng, 0, size - 1);
  const start = r * size + c;
  const steps: PathStep[] = [];

  for (let i = 0; i < tokenCount; i++) {
    const prev = steps[i - 1]?.dir;
    const pool = prev ? PERP[prev] : DIRS;
    const valid = pool.filter((dir) => maxReach(size, r, c, dir) >= 1);
    if (valid.length === 0) return null;
    const dir = pick(rng, valid);
    const limit = Math.min(maxPerStep, maxReach(size, r, c, dir));
    const count = randInt(rng, 1, limit);
    const [dr, dc] = DELTA[dir];
    r += dr * count;
    c += dc * count;
    steps.push({ dir, count });
  }

  const end = r * size + c;
  if (end === start) return null;
  const total = steps.reduce((sum, s) => sum + s.count, 0);
  const repeatSteps = steps.filter((s) => s.count >= 2).length;
  const distinctCounts = new Set(steps.map((s) => s.count)).size;
  if (total < minTotal || repeatSteps < minRepeats || distinctCounts < 2) return null;
  return { size, start, steps, end };
}

function buildArrowsDistractors(rng: Rng, spec: PathSpec): number[] {
  const { size, start, steps, end } = spec;
  const isCandidate = (cell: number | null): cell is number => cell !== null && cell !== end && cell !== start;

  // 1. Son oku yanlış yöne uygulama
  const prefix = steps.slice(0, -1);
  const lastDir = steps[steps.length - 1].dir;
  const wrongLast: number[] = [];
  for (const dir of DIRS) {
    if (dir === lastDir) continue;
    const cell = simulate(size, start, [...prefix, { dir, count: 1 }]);
    if (isCandidate(cell)) wrongLast.push(cell);
  }

  // 2. Bir oku atlama
  const skipped: number[] = [];
  for (let i = steps.length - 1; i >= 0; i--) {
    const cell = simulate(size, start, steps.filter((_, idx) => idx !== i));
    if (isCandidate(cell)) skipped.push(cell);
  }

  // 3. Ayna (sağ/sol karışık, ikincil olarak yukarı/aşağı karışık)
  const mirrored: number[] = [];
  const lr = simulate(size, start, steps.map((s) => ({ dir: MIRROR_LR[s.dir], count: s.count })));
  if (isCandidate(lr)) mirrored.push(lr);
  const ud = simulate(size, start, steps.map((s) => ({ dir: MIRROR_UD[s.dir], count: s.count })));
  if (isCandidate(ud)) mirrored.push(ud);

  return pickThreeDistractors(rng, size, start, end, [
    shuffle(rng, wrongLast),
    shuffle(rng, skipped),
    shuffle(rng, mirrored),
  ]);
}

function buildRepeatDistractors(rng: Rng, spec: PathSpec): number[] {
  const { size, start, steps, end } = spec;
  const isCandidate = (cell: number | null): cell is number => cell !== null && cell !== end && cell !== start;

  // 1. Sayıyı 1 eksik/fazla uygulama
  const offByOne: number[] = [];
  for (let i = 0; i < steps.length; i++) {
    for (const delta of [-1, 1]) {
      const nextCount = steps[i].count + delta;
      if (nextCount < 0) continue;
      const modified = steps.map((s, idx) => (idx === i ? { ...s, count: nextCount } : s));
      const cell = simulate(size, start, modified);
      if (isCandidate(cell)) offByOne.push(cell);
    }
  }

  // 2. Sırayı karıştırma (tekrar sayılarını farklı oklarla eşleme)
  const swapped: number[] = [];
  for (let i = 0; i < steps.length; i++) {
    for (let j = i + 1; j < steps.length; j++) {
      if (steps[i].count === steps[j].count) continue;
      const modified = steps.map((s, idx) =>
        idx === i ? { ...s, count: steps[j].count } : idx === j ? { ...s, count: steps[i].count } : s,
      );
      const cell = simulate(size, start, modified);
      if (isCandidate(cell)) swapped.push(cell);
    }
  }
  const revCounts = [...steps].reverse().map((s) => s.count);
  const revCell = simulate(size, start, steps.map((s, idx) => ({ dir: s.dir, count: revCounts[idx] })));
  if (isCandidate(revCell)) swapped.push(revCell);

  // 3. Yön hatası / ayna (ikincil çeldirici)
  const wrongDir: number[] = [];
  const lr = simulate(size, start, steps.map((s) => ({ dir: MIRROR_LR[s.dir], count: s.count })));
  if (isCandidate(lr)) wrongDir.push(lr);
  const ud = simulate(size, start, steps.map((s) => ({ dir: MIRROR_UD[s.dir], count: s.count })));
  if (isCandidate(ud)) wrongDir.push(ud);
  const last = steps[steps.length - 1];
  for (const dir of DIRS) {
    if (dir === last.dir) continue;
    const cell = simulate(size, start, [...steps.slice(0, -1), { dir, count: last.count }]);
    if (isCandidate(cell)) wrongDir.push(cell);
  }

  return pickThreeDistractors(rng, size, start, end, [
    shuffle(rng, offByOne),
    shuffle(rng, swapped),
    shuffle(rng, wrongDir),
  ]);
}

function pickThreeDistractors(
  rng: Rng,
  size: number,
  start: number,
  end: number,
  buckets: readonly (readonly number[])[],
): number[] {
  const seen = new Set<number>([end]);
  const out: number[] = [];
  const add = (cell: number) => {
    if (out.length < 3 && !seen.has(cell)) {
      seen.add(cell);
      out.push(cell);
    }
  };

  // Önce her çeldirici türünden birer tane al, sonra kalan havuzdan doldur.
  for (const b of buckets) {
    if (b.length > 0) add(b[0]);
  }
  for (const b of buckets) {
    for (const c of b) add(c);
  }

  // Yetmezse hedefe yakın komşu hücreler (başlangıç hariç), son çare ızgaradaki kalan hücreler.
  const er = Math.floor(end / size);
  const ec = end % size;
  const near: number[] = [];
  const rest: number[] = [];
  for (let cell = 0; cell < size * size; cell++) {
    if (cell === end || cell === start) continue;
    const dist = Math.abs(Math.floor(cell / size) - er) + Math.abs((cell % size) - ec);
    if (dist <= 2) near.push(cell);
    else rest.push(cell);
  }
  for (const c of shuffle(rng, near)) add(c);
  for (const c of shuffle(rng, rest)) add(c);
  if (out.length < 3) add(start);
  return out;
}

export function generatePath(rng: Rng, d: number): Question {
  const mode: 'arrows' | 'repeat' =
    d <= 2 ? 'arrows' : rng() < (d === 3 ? 0.5 : d === 4 ? 0.45 : 0.4) ? 'arrows' : 'repeat';

  let spec: PathSpec | null = null;
  for (let attempt = 0; attempt < MAX_TRIES; attempt++) {
    spec = mode === 'arrows' ? tryBuildArrows(rng, d) : tryBuildRepeat(rng, d);
    if (spec) break;
  }
  if (!spec) spec = fallbackPath(d, mode);

  const marker = pick(rng, MARKERS);
  const color = pick(rng, COLORS);
  const distractors = mode === 'arrows' ? buildArrowsDistractors(rng, spec) : buildRepeatDistractors(rng, spec);

  return assemble(
    rng,
    'path',
    d,
    mode === 'arrows' ? ASK_ARROWS : ASK_REPEAT,
    {
      type: 'path',
      size: spec.size,
      start: spec.start,
      steps: spec.steps,
      mode,
      marker,
      color,
    },
    spec.end,
    distractors,
    (cell) => ({ type: 'pathCell', size: spec.size, cell, marker, color }),
    mode,
  );
}
