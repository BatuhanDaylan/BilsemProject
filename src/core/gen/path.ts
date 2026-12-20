import { assemble } from '../generators';
import { pick, randInt, shuffle } from '../random';
import type { ColorKey, Figure, PathDir, PathMarker, PathStep, PathTurnCommand, Question, Rng, Rotation } from '../types';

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

const DIR_TO_ROT: Record<PathDir, Rotation> = {
  up: 0,
  right: 90,
  down: 180,
  left: 270,
};
const TURN_RIGHT: Record<PathDir, PathDir> = {
  up: 'right',
  right: 'down',
  down: 'left',
  left: 'up',
};
const TURN_LEFT: Record<PathDir, PathDir> = {
  up: 'left',
  left: 'down',
  down: 'right',
  right: 'up',
};

const ASK_ROUTE_ARROWS = 'Başlangıçtan yıldıza giden yolun okları hangisi?';
const ASK_REVERSE_ROUTE = 'Oklara göre ilerleyip yıldıza ulaştın. Hangi kutudan başladın?';
const ASK_TURNS = 'Okun baktığı yönden başla. Komutlara göre ilerleyince hangi kutuya varırsın?';

function generateRouteArrows(rng: Rng, d: number): Question {
  const size = d <= 2 ? 3 : d <= 4 ? 4 : 5;
  const stepCount = d <= 1 ? 2 : d <= 3 ? 3 : 4;
  let cells: number[] = [];
  let dirs: PathDir[] = [];

  for (let tries = 0; tries < MAX_TRIES; tries++) {
    let r = randInt(rng, 0, size - 1);
    let c = randInt(rng, 0, size - 1);
    const visited = [r * size + c];
    const stepDirs: PathDir[] = [];
    let ok = true;
    for (let i = 0; i < stepCount; i++) {
      const valid = DIRS.filter((dir) => {
        const [dr, dc] = DELTA[dir];
        const nr = r + dr;
        const nc = c + dc;
        return inBounds(size, nr, nc) && !visited.includes(nr * size + nc);
      });
      if (valid.length === 0) {
        ok = false;
        break;
      }
      const dir = pick(rng, valid);
      const [dr, dc] = DELTA[dir];
      r += dr;
      c += dc;
      visited.push(r * size + c);
      stepDirs.push(dir);
    }
    if (ok && new Set(stepDirs).size >= 2) {
      cells = visited;
      dirs = stepDirs;
      break;
    }
  }

  if (cells.length === 0) {
    const fbDirs: PathDir[] = (['right', 'down', 'right', 'down'] as const).slice(0, stepCount);
    let r = 0;
    let c = 0;
    cells = [0];
    dirs = fbDirs;
    for (const dir of fbDirs) {
      r += DELTA[dir][0];
      c += DELTA[dir][1];
      cells.push(r * size + c);
    }
  }

  const color = pick(rng, COLORS);
  const marker: PathMarker = 'star';
  const dirKey = (arr: PathDir[]) => arr.join(',');
  const seen = new Set<string>([dirKey(dirs)]);
  const distDirs: PathDir[][] = [];
  const add = (cand: PathDir[]) => {
    const k = dirKey(cand);
    if (distDirs.length < 3 && !seen.has(k)) {
      seen.add(k);
      distDirs.push(cand);
    }
  };

  // 1. Ters yönlü yol (bitişten başlangıca)
  add([...dirs].reverse().map((dir) => OPPOSITE[dir]));
  // 2. Ters sırada aynı oklar
  add([...dirs].reverse());
  // 3. Bir oku değiştir
  for (let i = dirs.length - 1; i >= 0; i--) {
    for (const alt of shuffle(rng, DIRS.filter((x) => x !== dirs[i]))) {
      const next = [...dirs];
      next[i] = alt;
      add(next);
    }
  }

  const toFigs = (arr: PathDir[]): Figure[] =>
    arr.map((dir) => ({ shape: 'arrow', color, rotation: DIR_TO_ROT[dir] }));

  return assemble(
    rng,
    'path',
    d,
    ASK_ROUTE_ARROWS,
    { type: 'pathRoute', size, cells, color, marker },
    toFigs(dirs),
    distDirs.map(toFigs),
    (figures) => ({ type: 'figures', figures }),
    'route-arrows',
  );
}

function generateReverseRoute(rng: Rng, d: number): Question {
  const arrowD = Math.min(4, d);
  let spec: PathSpec | null = null;
  for (let attempt = 0; attempt < MAX_TRIES; attempt++) {
    spec = tryBuildArrows(rng, arrowD);
    if (spec) break;
  }
  if (!spec) spec = fallbackPath(arrowD, 'arrows');

  const marker: PathMarker = 'star';
  const color = pick(rng, COLORS);
  const { size, start, end, steps } = spec;

  // Çeldiriciler: 1) bitişten ileri gitmek (en yaygın hata), 2) bir oku ters çevirmemek, 3) yakın kutular
  const isCandidate = (cell: number | null): cell is number => cell !== null && cell !== start && cell !== end;
  const forwardFromEnd: number[] = [];
  const fwd = simulate(size, end, steps);
  if (isCandidate(fwd)) forwardFromEnd.push(fwd);

  const partialRev: number[] = [];
  const revSteps = [...steps].reverse().map((s) => ({ dir: OPPOSITE[s.dir], count: s.count }));
  for (let i = 0; i < revSteps.length; i++) {
    const alt = revSteps.map((s, idx) => (idx === i ? { ...s, dir: OPPOSITE[s.dir] } : s));
    const cell = simulate(size, end, alt);
    if (isCandidate(cell)) partialRev.push(cell);
  }

  const distractors = pickThreeDistractors(rng, size, end, start, [
    forwardFromEnd,
    shuffle(rng, partialRev),
  ]);

  return assemble(
    rng,
    'path',
    d,
    ASK_REVERSE_ROUTE,
    { type: 'path', size, start: end, steps, mode: 'reverse', marker, color },
    start,
    distractors,
    (cell) => ({ type: 'pathCell', size, cell, marker, color }),
    'reverse-route',
  );
}

function simulateTurns(
  size: number,
  start: number,
  startDir: PathDir,
  commands: readonly PathTurnCommand[],
): number | null {
  let r = Math.floor(start / size);
  let c = start % size;
  let dir = startDir;
  for (const cmd of commands) {
    if (cmd === 'turnRight') {
      dir = TURN_RIGHT[dir];
    } else if (cmd === 'turnLeft') {
      dir = TURN_LEFT[dir];
    } else {
      const [dr, dc] = DELTA[dir];
      r += dr;
      c += dc;
      if (!inBounds(size, r, c)) return null;
    }
  }
  return r * size + c;
}

function generateTurns(rng: Rng, d: number): Question {
  const size = d <= 2 ? 3 : d <= 4 ? 4 : 5;
  const cmdCount = d <= 2 ? 3 : d === 3 ? 4 : d === 4 ? 5 : 6;
  let start = 0;
  let startDir: PathDir = 'right';
  let commands: PathTurnCommand[] = ['forward', 'turnRight', 'forward'];
  let end = size + 1;

  for (let tries = 0; tries < MAX_TRIES; tries++) {
    let r = randInt(rng, 0, size - 1);
    let c = randInt(rng, 0, size - 1);
    const s0 = r * size + c;
    const d0 = pick(rng, DIRS);
    let dir = d0;
    const cmds: PathTurnCommand[] = [];
    let turnsUsed = 0;
    let ok = true;

    for (let i = 0; i < cmdCount; i++) {
      const prev = cmds[i - 1];
      const mustForward = i === 0 || i === cmdCount - 1 || prev === 'turnRight' || prev === 'turnLeft';
      const [dr, dc] = DELTA[dir];
      const canForward = inBounds(size, r + dr, c + dc);
      const wantTurn = !mustForward && (turnsUsed === 0 && i === cmdCount - 2 ? true : rng() < 0.45);

      if (wantTurn || !canForward) {
        if (mustForward) {
          ok = false;
          break;
        }
        const turnCmd: PathTurnCommand = rng() < 0.5 ? 'turnRight' : 'turnLeft';
        dir = turnCmd === 'turnRight' ? TURN_RIGHT[dir] : TURN_LEFT[dir];
        cmds.push(turnCmd);
        turnsUsed++;
      } else {
        r += dr;
        c += dc;
        cmds.push('forward');
      }
    }
    const e0 = r * size + c;
    if (ok && turnsUsed >= 1 && e0 !== s0) {
      start = s0;
      startDir = d0;
      commands = cmds;
      end = e0;
      break;
    }
  }

  const marker = pick(rng, MARKERS);
  const color = pick(rng, COLORS);
  const isCandidate = (cell: number | null): cell is number => cell !== null && cell !== end && cell !== start;

  const wrongTurn: number[] = [];
  for (let i = 0; i < commands.length; i++) {
    if (commands[i] === 'forward') continue;
    const flipped = commands.map((cmd, idx) =>
      idx === i ? (cmd === 'turnRight' ? 'turnLeft' : 'turnRight') : cmd,
    );
    const cell = simulateTurns(size, start, startDir, flipped);
    if (isCandidate(cell)) wrongTurn.push(cell);
  }

  const skipped: number[] = [];
  for (let i = 0; i < commands.length; i++) {
    const cell = simulateTurns(
      size,
      start,
      startDir,
      commands.filter((_, idx) => idx !== i),
    );
    if (isCandidate(cell)) skipped.push(cell);
  }

  const distractors = pickThreeDistractors(rng, size, start, end, [
    shuffle(rng, wrongTurn),
    shuffle(rng, skipped),
  ]);

  return assemble(
    rng,
    'path',
    d,
    ASK_TURNS,
    { type: 'pathTurns', size, start, startDir, commands, marker, color },
    end,
    distractors,
    (cell) => ({ type: 'pathCell', size, cell, marker, color }),
    'turns',
  );
}

export function generatePath(rng: Rng, d: number): Question {
  const roll = rng();
  if (d <= 1) {
    if (roll < 0.5) return generateRouteArrows(rng, d);
  } else if (d === 2) {
    if (roll < 0.25) return generateRouteArrows(rng, d);
    if (roll < 0.5) return generateReverseRoute(rng, d);
    if (roll < 0.75) return generateTurns(rng, d);
  } else {
    if (roll < 0.2) return generateRouteArrows(rng, d);
    if (roll < 0.4) return generateReverseRoute(rng, d);
    if (roll < 0.6) return generateTurns(rng, d);
  }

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
