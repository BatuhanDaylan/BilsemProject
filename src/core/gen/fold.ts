import { assemble } from '../generators';
import { pick, shuffle } from '../random';
import type { FoldStep, Question, Rng } from '../types';

const PROMPT = 'Kağıt açılınca nasıl görünür?';

const H_FOLDS: readonly FoldStep[] = ['topToBottom', 'bottomToTop'];
const V_FOLDS: readonly FoldStep[] = ['leftToRight', 'rightToLeft'];
const ORTHO_SINGLE_FOLDS: readonly FoldStep[] = [...V_FOLDS, ...H_FOLDS];
const DIAG_MAIN_FOLDS: readonly FoldStep[] = ['diagMainToBL', 'diagMainToTR'];
const DIAG_ANTI_FOLDS: readonly FoldStep[] = ['diagAntiToBR', 'diagAntiToTL'];

type Coord = readonly [number, number];

export function inActiveRegion(size: number, step: FoldStep, r: number, c: number): boolean {
  const half = size / 2;
  switch (step) {
    case 'leftToRight':
      return c >= half;
    case 'rightToLeft':
      return c < half;
    case 'topToBottom':
      return r >= half;
    case 'bottomToTop':
      return r < half;
    case 'diagMainToBL':
      return r > c;
    case 'diagMainToTR':
      return r < c;
    case 'diagAntiToBR':
      return r + c > size - 1;
    case 'diagAntiToTL':
      return r + c < size - 1;
  }
}

export function reflectCell(size: number, step: FoldStep, r: number, c: number): Coord {
  switch (step) {
    case 'leftToRight':
    case 'rightToLeft':
      return [r, size - 1 - c];
    case 'topToBottom':
    case 'bottomToTop':
      return [size - 1 - r, c];
    case 'diagMainToBL':
    case 'diagMainToTR':
      return [c, r];
    case 'diagAntiToBR':
    case 'diagAntiToTL':
      return [size - 1 - c, size - 1 - r];
  }
}

export function unfoldHoles(size: number, folds: readonly FoldStep[], punches: readonly number[]): number[] {
  let active = punches.map((idx) => [Math.floor(idx / size), idx % size] as Coord);
  for (let i = folds.length - 1; i >= 0; i--) {
    const step = folds[i];
    const next: Coord[] = [...active];
    for (const [r, c] of active) {
      next.push(reflectCell(size, step, r, c));
    }
    active = next;
  }
  return [...new Set(active.map(([r, c]) => r * size + c))].sort((a, b) => a - b);
}

const holesKey = (holes: readonly number[]): string => [...holes].sort((a, b) => a - b).join(',');

function activePunchPool(size: number, folds: readonly FoldStep[]): number[] {
  const pool: number[] = [];
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (folds.every((step) => inActiveRegion(size, step, r, c))) {
        pool.push(r * size + c);
      }
    }
  }
  return pool;
}

function translateWrongFold(size: number, step: FoldStep, punches: readonly number[]): number[] {
  const half = size / 2;
  const out = new Set<number>(punches);
  for (const idx of punches) {
    const r = Math.floor(idx / size);
    const c = idx % size;
    if (step === 'leftToRight' || step === 'rightToLeft') {
      const nc = c >= half ? c - half : c + half;
      out.add(r * size + nc);
    } else if (step === 'topToBottom' || step === 'bottomToTop') {
      const nr = r >= half ? r - half : r + half;
      out.add(nr * size + c);
    }
  }
  return [...out].sort((a, b) => a - b);
}

function buildFoldDistractors(
  rng: Rng,
  size: number,
  folds: readonly FoldStep[],
  punches: readonly number[],
  correct: readonly number[],
): number[][] {
  const correctKey = holesKey(correct);
  const onlyOriginal = [...punches].sort((a, b) => a - b);

  const candidates: number[][] = [onlyOriginal];

  // 1. Bir yansıma eksik veya kaydırılmış
  if (folds.length === 2) {
    candidates.push(unfoldHoles(size, [folds[1]], punches));
    candidates.push(unfoldHoles(size, [folds[0]], punches));
  } else if (punches.length >= 2) {
    const firstReflected = unfoldHoles(size, folds, [punches[0]]);
    candidates.push([...new Set([...firstReflected, ...punches])].sort((a, b) => a - b));
    const secondReflected = unfoldHoles(size, folds, [punches[1]]);
    candidates.push([...new Set([...secondReflected, ...punches])].sort((a, b) => a - b));
  } else {
    candidates.push(translateWrongFold(size, folds[0], punches));
  }

  // 2. Yanlış eksende yansıtılmış
  if (folds.length === 1) {
    const step = folds[0];
    const perp: FoldStep = V_FOLDS.includes(step) ? 'topToBottom' : 'leftToRight';
    candidates.push(unfoldHoles(size, [perp], punches));
    candidates.push(unfoldHoles(size, ['diagMainToBL'], punches));
    candidates.push(unfoldHoles(size, ['diagAntiToBR'], punches));
    candidates.push(unfoldHoles(size, [step, perp], punches));
  } else {
    const isDiagonal = DIAG_MAIN_FOLDS.includes(folds[0]) || DIAG_ANTI_FOLDS.includes(folds[0]);
    if (isDiagonal) {
      candidates.push(unfoldHoles(size, ['topToBottom', 'leftToRight'], punches));
      candidates.push(unfoldHoles(size, ['topToBottom'], punches));
      candidates.push(unfoldHoles(size, ['leftToRight'], punches));
    } else {
      // 180° nokta simetrisi (yalnız çapraz köşe, iki ara yansıma eksik)
      const pointSym = punches.map((idx) => {
        const r = Math.floor(idx / size);
        const c = idx % size;
        return (size - 1 - r) * size + (size - 1 - c);
      });
      candidates.push([...new Set([...punches, ...pointSym])].sort((a, b) => a - b));
      candidates.push(unfoldHoles(size, ['diagMainToBL'], punches));
      candidates.push(unfoldHoles(size, ['diagAntiToBR'], punches));
    }
  }

  // 3. Eksik tek delik veya komşuya kaymış delik yedekleri
  const punchSet = new Set(punches);
  for (const h of correct) {
    if (!punchSet.has(h) && correct.length > 1) {
      candidates.push(correct.filter((x) => x !== h));
    }
  }
  for (const h of correct) {
    const r = Math.floor(h / size);
    const c = h % size;
    for (const [nr, nc] of [
      [r - 1, c],
      [r + 1, c],
      [r, c - 1],
      [r, c + 1],
    ] as const) {
      if (nr < 0 || nr >= size || nc < 0 || nc >= size) continue;
      const nIdx = nr * size + nc;
      if (!correct.includes(nIdx)) {
        candidates.push([...correct.filter((x) => x !== h), nIdx].sort((a, b) => a - b));
      }
    }
  }

  const out: number[][] = [];
  const seen = new Set<string>([correctKey]);
  const tryAdd = (holes: number[]) => {
    if (out.length >= 3 || holes.length === 0) return;
    const key = holesKey(holes);
    if (seen.has(key)) return;
    seen.add(key);
    out.push(holes);
  };

  // Önce temel kavram yanılgıları (orijinal, eksik yansıma, yanlış eksen), sonra kalanlar
  tryAdd(onlyOriginal);
  const coreCands = candidates.slice(1, 6);
  shuffle(rng, coreCands).forEach(tryAdd);
  if (out.length < 3) shuffle(rng, candidates.slice(6)).forEach(tryAdd);

  for (let i = 0; out.length < 3 && i < size * size; i++) {
    if (!correct.includes(i)) tryAdd([i]);
  }
  return out;
}

function buildFoldQuestion(
  rng: Rng,
  level: number,
  size: number,
  folds: FoldStep[],
  punchCount: number,
): Question | null {
  const pool = activePunchPool(size, folds);
  if (pool.length < punchCount) return null;
  const punches = shuffle(rng, pool)
    .slice(0, punchCount)
    .sort((a, b) => a - b);
  const correct = unfoldHoles(size, folds, punches);
  const distractors = buildFoldDistractors(rng, size, folds, punches, correct);
  if (distractors.length !== 3) return null;

  const variant =
    folds.length === 1
      ? 'single-fold'
      : DIAG_MAIN_FOLDS.includes(folds[0]) || DIAG_ANTI_FOLDS.includes(folds[0])
        ? 'diagonal-fold'
        : 'double-fold';

  return assemble(
    rng,
    'fold',
    level,
    PROMPT,
    { type: 'fold', size, folds, punches },
    { size, holes: correct },
    distractors.map((holes) => ({ size, holes })),
    (paper) => ({ type: 'foldPaper', paper }),
    variant,
  );
}

/** Kağıt Katlama: katlanan ve delinen kare kağıdın açılmış halini bul. */
export function generateFold(rng: Rng, d: number): Question {
  const level = Math.max(1, Math.min(5, Math.round(d)));

  for (let tries = 0; tries < 200; tries++) {
    let size: number;
    let folds: FoldStep[];
    let punchCount: number;

    if (level === 1) {
      size = 4;
      folds = [pick(rng, ORTHO_SINGLE_FOLDS)];
      punchCount = 1;
    } else if (level === 2) {
      size = 4;
      folds = [pick(rng, ORTHO_SINGLE_FOLDS)];
      punchCount = 2;
    } else if (level === 3) {
      size = 6;
      folds = [pick(rng, ORTHO_SINGLE_FOLDS)];
      punchCount = 2;
    } else if (level === 4) {
      size = rng() < 0.5 ? 4 : 6;
      const h = pick(rng, H_FOLDS);
      const v = pick(rng, V_FOLDS);
      folds = rng() < 0.5 ? [h, v] : [v, h];
      punchCount = 1;
    } else if (rng() < 0.5) {
      size = 6;
      const h = pick(rng, H_FOLDS);
      const v = pick(rng, V_FOLDS);
      folds = rng() < 0.5 ? [h, v] : [v, h];
      punchCount = 2;
    } else {
      size = rng() < 0.5 ? 4 : 6;
      const m = pick(rng, DIAG_MAIN_FOLDS);
      const a = pick(rng, DIAG_ANTI_FOLDS);
      folds = rng() < 0.5 ? [m, a] : [a, m];
      punchCount = 1;
    }

    const q = buildFoldQuestion(rng, level, size, folds, punchCount);
    if (q) return q;
  }

  const fallbackFolds: FoldStep[] = level <= 3 ? ['leftToRight'] : ['leftToRight', 'topToBottom'];
  const fallbackSize = level >= 3 ? 6 : 4;
  return buildFoldQuestion(rng, level, fallbackSize, fallbackFolds, 1)!;
}
