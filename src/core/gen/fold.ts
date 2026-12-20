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

function translateAcrossStep(size: number, step: FoldStep, holes: readonly number[]): number[] {
  const half = size / 2;
  const out = new Set<number>(holes);
  for (const idx of holes) {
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

function rotateHolesCW(size: number, holes: readonly number[], times: number): number[] {
  const steps = ((times % 4) + 4) % 4;
  let cur = holes.map((idx) => [Math.floor(idx / size), idx % size] as Coord);
  for (let s = 0; s < steps; s++) {
    cur = cur.map(([r, c]) => [c, size - 1 - r] as Coord);
  }
  return [...new Set(cur.map(([r, c]) => r * size + c))].sort((a, b) => a - b);
}

function shiftedPunchUnfolds(
  size: number,
  folds: readonly FoldStep[],
  punches: readonly number[],
): number[][] {
  const out: number[][] = [];
  const punchSet = new Set(punches);
  for (let i = 0; i < punches.length; i++) {
    const r = Math.floor(punches[i] / size);
    const c = punches[i] % size;
    for (const [nr, nc] of [
      [r - 1, c],
      [r + 1, c],
      [r, c - 1],
      [r, c + 1],
    ] as const) {
      if (nr < 0 || nr >= size || nc < 0 || nc >= size) continue;
      const nIdx = nr * size + nc;
      if (punchSet.has(nIdx)) continue;
      if (!folds.every((step) => inActiveRegion(size, step, nr, nc))) continue;
      const nextPunches = punches.map((p, idx) => (idx === i ? nIdx : p));
      out.push(unfoldHoles(size, folds, nextPunches));
    }
  }
  return out;
}

function singleHoleShifts(size: number, correct: readonly number[]): number[][] {
  const out: number[][] = [];
  const correctSet = new Set(correct);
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
      if (!correctSet.has(nIdx)) {
        out.push([...correct.filter((x) => x !== h), nIdx].sort((a, b) => a - b));
      }
    }
  }
  return out;
}

function buildFoldDistractors(
  rng: Rng,
  level: number,
  size: number,
  folds: readonly FoldStep[],
  punches: readonly number[],
  correct: readonly number[],
): number[][] {
  const correctKey = holesKey(correct);
  const targetCount = correct.length;
  const onlyOriginal = [...punches].sort((a, b) => a - b);

  const sameCountPrimary: number[][] = [];
  const sameCountSecondary: number[][] = [];
  const otherCountCands: number[][] = [onlyOriginal];

  const pushCandidate = (holes: number[], primary = true) => {
    if (holes.length === targetCount) {
      if (primary) sameCountPrimary.push(holes);
      else sameCountSecondary.push(holes);
    } else if (holes.length > 0) {
      otherCountCands.push(holes);
    }
  };

  if (folds.length === 1) {
    const step = folds[0];
    const perp: FoldStep = V_FOLDS.includes(step) ? 'topToBottom' : 'leftToRight';
    // Öteleme (yansıtma yerine kaydırma) ve yanlış eksenler: aynı delik sayısında güçlü çeldiriciler
    pushCandidate(translateAcrossStep(size, step, punches));
    pushCandidate(unfoldHoles(size, [perp], punches));
    pushCandidate(unfoldHoles(size, ['diagMainToBL'], punches));
    pushCandidate(unfoldHoles(size, ['diagAntiToBR'], punches));

    const pointSym = punches.map((idx) => {
      const r = Math.floor(idx / size);
      const c = idx % size;
      return (size - 1 - r) * size + (size - 1 - c);
    });
    pushCandidate([...new Set([...punches, ...pointSym])].sort((a, b) => a - b));

    for (const c of shiftedPunchUnfolds(size, folds, punches)) pushCandidate(c);
    pushCandidate(rotateHolesCW(size, correct, 1), false);
    pushCandidate(rotateHolesCW(size, correct, 3), false);

    if (punches.length >= 2) {
      const firstReflected = unfoldHoles(size, folds, [punches[0]]);
      pushCandidate([...new Set([...firstReflected, ...punches])].sort((a, b) => a - b), false);
      const secondReflected = unfoldHoles(size, folds, [punches[1]]);
      pushCandidate([...new Set([...secondReflected, ...punches])].sort((a, b) => a - b), false);
    }
    pushCandidate(unfoldHoles(size, [step, perp], punches), false);
  } else {
    const isDiagonal = DIAG_MAIN_FOLDS.includes(folds[0]) || DIAG_ANTI_FOLDS.includes(folds[0]);
    const single0 = unfoldHoles(size, [folds[0]], punches);
    const single1 = unfoldHoles(size, [folds[1]], punches);
    pushCandidate(single1, false);
    pushCandidate(single0, false);

    if (isDiagonal) {
      // Çapraz çift katlama: dik eksenlere açma, tek katlama + kaydırma/kopya, kaymış delik açılımı
      pushCandidate(unfoldHoles(size, ['topToBottom', 'leftToRight'], punches));
      pushCandidate(translateAcrossStep(size, 'leftToRight', single0));
      pushCandidate(translateAcrossStep(size, 'topToBottom', single0));
      pushCandidate(translateAcrossStep(size, 'leftToRight', single1));
      pushCandidate(translateAcrossStep(size, 'topToBottom', single1));
      pushCandidate(
        [...new Set([...single0, ...rotateHolesCW(size, single0, 1)])].sort((a, b) => a - b),
      );
      pushCandidate(
        [...new Set([...single1, ...rotateHolesCW(size, single1, 1)])].sort((a, b) => a - b),
      );
      pushCandidate(unfoldHoles(size, ['topToBottom'], punches), false);
      pushCandidate(unfoldHoles(size, ['leftToRight'], punches), false);
    } else {
      // Dik çift katlama: bir eksende yansıtıp diğerinde öteleme, iki eksende öteleme, çapraz çift katlama
      pushCandidate(translateAcrossStep(size, folds[0], single1));
      pushCandidate(translateAcrossStep(size, folds[1], single0));
      pushCandidate(translateAcrossStep(size, folds[1], translateAcrossStep(size, folds[0], punches)));
      pushCandidate(unfoldHoles(size, ['diagMainToBL', 'diagAntiToBR'], punches));
      pushCandidate(
        [...new Set([...single0, ...rotateHolesCW(size, single0, 1)])].sort((a, b) => a - b),
      );
      pushCandidate(
        [...new Set([...single1, ...rotateHolesCW(size, single1, 1)])].sort((a, b) => a - b),
      );

      const pointSym = punches.map((idx) => {
        const r = Math.floor(idx / size);
        const c = idx % size;
        return (size - 1 - r) * size + (size - 1 - c);
      });
      pushCandidate([...new Set([...punches, ...pointSym])].sort((a, b) => a - b), false);
    }

    for (const c of shiftedPunchUnfolds(size, folds, punches)) pushCandidate(c);
    pushCandidate(rotateHolesCW(size, correct, 1), false);
    pushCandidate(rotateHolesCW(size, correct, 3), false);
  }

  // Bir deliği komşuya kaydırma (aynı delik sayısı, ince fark)
  for (const shifted of singleHoleShifts(size, correct)) {
    sameCountSecondary.push(shifted);
  }

  // Eksik tek delik yedeği
  const punchSet = new Set(punches);
  for (const h of correct) {
    if (!punchSet.has(h) && correct.length > 1) {
      otherCountCands.push(correct.filter((x) => x !== h));
    }
  }

  const out: number[][] = [];
  const seen = new Set<string>([correctKey]);
  const tryAdd = (holes: number[], limit = 3) => {
    if (out.length >= limit || holes.length === 0) return;
    const key = holesKey(holes);
    if (seen.has(key)) return;
    seen.add(key);
    out.push(holes);
  };

  // En az 2 (d=5'te 3) çeldirici doğru cevapla AYNI delik sayısında ama yanlış konumda olsun.
  const targetSameCount = targetCount >= 2 ? (level >= 5 ? 3 : 2) : 0;
  shuffle(rng, sameCountPrimary).forEach((c) => tryAdd(c, targetSameCount));
  if (out.length < targetSameCount) {
    shuffle(rng, sameCountSecondary).forEach((c) => tryAdd(c, targetSameCount));
  }

  // Aynı delik sayısında deterministik yedek (sabit RNG'de dahi garanti)
  if (out.length < targetSameCount && targetCount >= 2) {
    const correctSet = new Set(correct);
    for (const h of correct) {
      for (let i = 0; i < size * size && out.length < targetSameCount; i++) {
        if (correctSet.has(i)) continue;
        tryAdd([...correct.filter((x) => x !== h), i].sort((a, b) => a - b), targetSameCount);
      }
    }
  }

  // Kalan seçenek (d1-4'te 3. çeldirici): klasik eksik-açılım yanılgısı veya bir aynı-sayılı çeldirici daha
  if (out.length < 3) {
    const classicFirst = folds.length === 2 ? otherCountCands.slice(1, 3) : [onlyOriginal];
    shuffle(rng, classicFirst).forEach((c) => tryAdd(c, 3));
    shuffle(rng, otherCountCands).forEach((c) => tryAdd(c, 3));
  }
  if (out.length < 3) {
    shuffle(rng, sameCountPrimary).forEach((c) => tryAdd(c, 3));
    shuffle(rng, sameCountSecondary).forEach((c) => tryAdd(c, 3));
  }
  for (let i = 0; out.length < 3 && i < size * size; i++) {
    if (!correct.includes(i)) tryAdd([i], 3);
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
  const distractors = buildFoldDistractors(rng, level, size, folds, punches, correct);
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

  const roll = rng();
  if (roll < 0.16) return generateFoldHoles(rng, level);
  if (roll < 0.34) return generateFoldEdgeCut(rng, level);
  if (roll < 0.52) return generateFoldTransparent(rng, level);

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

function generateFoldHoles(rng: Rng, level: number): Question {
  const size = level <= 2 ? 4 : 6;
  const folds: FoldStep[] =
    level <= 2
      ? [pick(rng, ORTHO_SINGLE_FOLDS)]
      : level === 3
        ? rng() < 0.5
          ? [pick(rng, H_FOLDS), pick(rng, V_FOLDS)]
          : [pick(rng, V_FOLDS), pick(rng, H_FOLDS)]
        : rng() < 0.65
          ? [pick(rng, H_FOLDS), pick(rng, V_FOLDS)]
          : [pick(rng, DIAG_MAIN_FOLDS), pick(rng, DIAG_ANTI_FOLDS)];
  const pool = activePunchPool(size, folds);
  const maxP = Math.min(pool.length, level <= 1 ? 2 : 3);
  const minP = level <= 1 ? 1 : 2;
  const punchCount = Math.min(pool.length, minP + Math.floor(rng() * (maxP - minP + 1)));
  const punches = shuffle(rng, pool)
    .slice(0, Math.max(1, punchCount))
    .sort((a, b) => a - b);
  const correct = unfoldHoles(size, folds, punches).length;

  const rawCands = [
    punches.length,
    Math.floor(correct / 2),
    correct + 2,
    correct - 2,
    correct + 1,
    correct - 1,
    correct + 4,
    correct * 2,
  ];
  const distractors: number[] = [];
  for (const v of shuffle(rng, rawCands)) {
    if (distractors.length < 3 && v > 0 && v !== correct && !distractors.includes(v)) {
      distractors.push(v);
    }
  }
  for (let v = 1; distractors.length < 3; v++) {
    if (v !== correct && !distractors.includes(v)) distractors.push(v);
  }

  return assemble(
    rng,
    'fold',
    level,
    'Kağıt açılınca toplam kaç delik olur?',
    { type: 'fold', size, folds, punches },
    correct,
    distractors,
    (value) => ({ type: 'number', value }),
    'holes',
  );
}

function boundaryActivePool(size: number, folds: readonly FoldStep[]): number[] {
  const pool = activePunchPool(size, folds);
  const activeSet = new Set(pool);
  const edge = pool.filter((idx) => {
    const r = Math.floor(idx / size);
    const c = idx % size;
    if (r === 0 || r === size - 1 || c === 0 || c === size - 1) return true;
    // Katlama çizgisine komşu hücreler de kenar/kat izi kesimidir.
    return (
      !activeSet.has((r - 1) * size + c) ||
      !activeSet.has((r + 1) * size + c) ||
      !activeSet.has(r * size + (c - 1)) ||
      !activeSet.has(r * size + (c + 1))
    );
  });
  return edge.length > 0 ? edge : pool;
}

function generateFoldEdgeCut(rng: Rng, level: number): Question {
  for (let tries = 0; tries < 100; tries++) {
    const size = level <= 2 ? 4 : level === 3 ? (rng() < 0.5 ? 4 : 6) : 6;
    const folds: FoldStep[] =
      level <= 2
        ? [pick(rng, ORTHO_SINGLE_FOLDS)]
        : level === 3 && size === 6
          ? [pick(rng, ORTHO_SINGLE_FOLDS)]
          : rng() < 0.5
            ? [pick(rng, H_FOLDS), pick(rng, V_FOLDS)]
            : [pick(rng, V_FOLDS), pick(rng, H_FOLDS)];
    const cutCount = level === 1 ? 1 : level <= 3 ? (folds.length === 1 ? 2 : 1) : 2;
    const pool = boundaryActivePool(size, folds);
    if (pool.length < cutCount) continue;
    const cuts = shuffle(rng, pool)
      .slice(0, cutCount)
      .sort((a, b) => a - b);
    const correct = unfoldHoles(size, folds, cuts);
    const distractors = buildFoldDistractors(rng, level, size, folds, cuts, correct);
    if (distractors.length !== 3) continue;

    return assemble(
      rng,
      'fold',
      level,
      'Katlanan kağıdın işaretli yerleri kesiliyor. Kağıt açılınca nasıl görünür?',
      { type: 'foldCut', size, folds, cuts },
      { size, holes: [], cuts: correct },
      distractors.map((dCuts) => ({ size, holes: [], cuts: dCuts })),
      (paper) => ({ type: 'foldPaper', paper }),
      'edge-cut',
    );
  }
  const folds: FoldStep[] = ['leftToRight'];
  const cuts = [2];
  const correct = unfoldHoles(4, folds, cuts);
  const distractors = buildFoldDistractors(rng, level, 4, folds, cuts, correct);
  return assemble(
    rng,
    'fold',
    level,
    'Katlanan kağıdın işaretli yerleri kesiliyor. Kağıt açılınca nasıl görünür?',
    { type: 'foldCut', size: 4, folds, cuts },
    { size: 4, holes: [], cuts: correct },
    distractors.map((dCuts) => ({ size: 4, holes: [], cuts: dCuts })),
    (paper) => ({ type: 'foldPaper', paper }),
    'edge-cut',
  );
}

export function foldTransparentCells(size: number, fold: FoldStep, lit: readonly number[]): number[] {
  const out = new Set<number>();
  for (const idx of lit) {
    const r = Math.floor(idx / size);
    const c = idx % size;
    if (inActiveRegion(size, fold, r, c)) {
      out.add(idx);
    } else {
      const [nr, nc] = reflectCell(size, fold, r, c);
      out.add(nr * size + nc);
    }
  }
  return [...out].sort((a, b) => a - b);
}

function translateToActive(size: number, fold: FoldStep, lit: readonly number[]): number[] {
  const half = size / 2;
  const out = new Set<number>();
  for (const idx of lit) {
    const r = Math.floor(idx / size);
    const c = idx % size;
    if (inActiveRegion(size, fold, r, c)) {
      out.add(idx);
    } else if (fold === 'leftToRight' || fold === 'rightToLeft') {
      const nc = c >= half ? c - half : c + half;
      out.add(r * size + nc);
    } else {
      const nr = r >= half ? r - half : r + half;
      out.add(nr * size + c);
    }
  }
  return [...out].sort((a, b) => a - b);
}

function generateFoldTransparent(rng: Rng, level: number): Question {
  const size = level <= 3 ? 4 : 6;
  const fold = level <= 2 ? pick(rng, V_FOLDS) : pick(rng, ORTHO_SINGLE_FOLDS);
  const activePool = activePunchPool(size, [fold]);
  const activeSet = new Set(activePool);
  const foldedPool: number[] = [];
  for (let i = 0; i < size * size; i++) {
    if (!activeSet.has(i)) foldedPool.push(i);
  }

  const perSide = level <= 1 ? 2 : level <= 3 ? 2 : 3;
  let lit: number[] = [foldedPool[0], foldedPool[1], activePool[0]];
  for (let tries = 0; tries < 100; tries++) {
    const fPick = shuffle(rng, foldedPool).slice(0, perSide);
    const aPick = shuffle(rng, activePool).slice(0, Math.max(1, perSide - (level === 1 ? 1 : 0)));
    const cand = [...fPick, ...aPick].sort((a, b) => a - b);
    const res = foldTransparentCells(size, fold, cand);
    const tr = translateToActive(size, fold, cand);
    if (holesKey(res) !== holesKey(tr) && res.length > aPick.length) {
      lit = cand;
      break;
    }
  }

  const correct = foldTransparentCells(size, fold, lit);
  const keepOnly = lit.filter((i) => activeSet.has(i)).sort((a, b) => a - b);
  const reflectOnly = foldTransparentCells(
    size,
    fold,
    lit.filter((i) => !activeSet.has(i)),
  );
  const translated = translateToActive(size, fold, lit);

  const cands: number[][] = [translated, keepOnly, reflectOnly];
  // Bir hücreyi aktif bölgede kaydırılmış çeldiriciler
  const correctSet = new Set(correct);
  for (const h of correct) {
    for (const a of activePool) {
      if (!correctSet.has(a)) {
        cands.push([...correct.filter((x) => x !== h), a].sort((x, y) => x - y));
      }
    }
  }

  const distractors: number[][] = [];
  const seen = new Set<string>([holesKey(correct)]);
  const tryAdd = (arr: number[]) => {
    if (distractors.length >= 3 || arr.length === 0) return;
    const k = holesKey(arr);
    if (seen.has(k)) return;
    seen.add(k);
    distractors.push(arr);
  };
  tryAdd(translated);
  shuffle(rng, cands).forEach(tryAdd);
  for (const a of activePool) tryAdd([a]);

  return assemble(
    rng,
    'fold',
    level,
    'Saydam kağıt ok yönünde katlanınca nasıl görünür?',
    { type: 'foldTransparent', size, fold, lit },
    { size, holes: correct, activeFold: fold },
    distractors.map((holes) => ({ size, holes, activeFold: fold })),
    (paper) => ({ type: 'foldPaper', paper }),
    'transparent',
  );
}
