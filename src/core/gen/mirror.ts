import { assemble } from '../generators';
import { mirror as mirrorH, randomPolyomino, shapeKey } from '../gridShapes';
import { pick, randInt, shuffle } from '../random';
import type { Grid, Question, Rng, Rotation } from '../types';
import { ASYMMETRIC_PICTURE_POOL } from './picturePool';

const toCells = (g: Grid): [number, number][] =>
  g.lit.map((i) => [Math.floor(i / g.size), i % g.size]);

const fromCells = (size: number, cells: [number, number][]): Grid => ({
  size,
  lit: [...new Set(cells.map(([r, c]) => r * size + c))].sort((a, b) => a - b),
});

export const flipV = (g: Grid): Grid =>
  fromCells(
    g.size,
    toCells(g).map(([r, c]) => [g.size - 1 - r, c]),
  );

export const flipBoth = (g: Grid): Grid =>
  fromCells(
    g.size,
    toCells(g).map(([r, c]) => [g.size - 1 - r, g.size - 1 - c]),
  );

export const flipDiagMain = (g: Grid): Grid =>
  fromCells(
    g.size,
    toCells(g).map(([r, c]) => [c, r]),
  );

export const flipDiagAnti = (g: Grid): Grid =>
  fromCells(
    g.size,
    toCells(g).map(([r, c]) => [g.size - 1 - c, g.size - 1 - r]),
  );

function isConnectedGrid(g: Grid): boolean {
  if (g.lit.length <= 1) return g.lit.length === 1;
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

function allNearMissGrids(g: Grid): Grid[] {
  const out: Grid[] = [];
  const n = g.size;
  for (const from of g.lit) {
    const rest = g.lit.filter((i) => i !== from);
    for (const i of rest) {
      const r = Math.floor(i / n);
      const c = i % n;
      for (const [nr, nc] of [
        [r - 1, c],
        [r + 1, c],
        [r, c - 1],
        [r, c + 1],
      ]) {
        if (nr >= 0 && nr < n && nc >= 0 && nc < n) {
          const to = nr * n + nc;
          if (!g.lit.includes(to)) {
            out.push({ size: n, lit: [...rest, to].sort((a, b) => a - b) });
          }
        }
      }
    }
  }
  return out;
}

/** Deterministik asimetrik (tüm eksenlerde farklı) yedek polimino. */
function fallbackPoly(size: number, count: number): Grid {
  const base: [number, number][] =
    size === 3
      ? [
          [0, 0],
          [1, 0],
          [2, 0],
          [2, 1],
          [1, 2],
        ]
      : [
          [0, 0],
          [1, 0],
          [2, 0],
          [2, 1],
          [3, 1],
          [3, 2],
          [1, 1],
        ];
  const cells = base.slice(0, Math.max(4, Math.min(count, base.length)));
  return fromCells(size, cells);
}

function pickGridDistractors(
  rng: Rng,
  correct: Grid,
  preferred: Grid[],
  forbiddenKeys: Set<string>,
): Grid[] {
  const out: Grid[] = [];
  const seen = new Set<string>([shapeKey(correct), ...forbiddenKeys]);
  const tryAdd = (g: Grid) => {
    if (out.length >= 3 || g.lit.length === 0) return;
    const k = shapeKey(g);
    if (seen.has(k)) return;
    seen.add(k);
    out.push(g);
  };

  for (const g of preferred) tryAdd(g);
  const near = allNearMissGrids(correct);
  shuffle(rng, near.filter(isConnectedGrid)).forEach(tryAdd);
  shuffle(rng, near).forEach(tryAdd);
  for (let t = 0; out.length < 3 && t < 120; t++) {
    tryAdd(randomPolyomino(rng, correct.size, correct.lit.length));
  }
  // Deterministik yedek (sabit RNG için)
  for (let i = 0; out.length < 3 && i < correct.size * correct.size; i++) {
    if (!correct.lit.includes(i)) {
      tryAdd({ size: correct.size, lit: [...correct.lit.slice(1), i].sort((a, b) => a - b) });
    }
  }
  for (let i = 0; out.length < 3 && i < correct.size * correct.size; i++) {
    tryAdd({ size: correct.size, lit: [i] });
  }
  return out;
}

export function generateMirrorDiagonal(rng: Rng, d: number): Question {
  const size = d <= 2 ? 3 : d <= 4 ? 4 : 5;
  const count = [4, 4, 5, 6, 7][Math.max(0, Math.min(4, d - 1))];
  const axis: 'diagMain' | 'diagAnti' = rng() < 0.5 ? 'diagMain' : 'diagAnti';
  const reflect = axis === 'diagMain' ? flipDiagMain : flipDiagAnti;

  let p = randomPolyomino(rng, size, count);
  for (let t = 0; t < 200 && shapeKey(reflect(p)) === shapeKey(p); t++) {
    p = randomPolyomino(rng, size, count);
  }
  if (shapeKey(reflect(p)) === shapeKey(p)) {
    p = fallbackPoly(size, count);
  }
  const correct = reflect(p);
  const preferred = shuffle(rng, [p, mirrorH(p), flipV(p)]);
  const distractors = pickGridDistractors(rng, correct, preferred, new Set());
  return assemble(
    rng,
    'mirror',
    d,
    'Çapraz aynadaki görüntüsü hangisi?',
    { type: 'mirrorGrid', grid: p, axis },
    correct,
    distractors,
    (grid) => ({ type: 'grid', grid }),
    'diagonal',
  );
}

export function generateMirrorWater(rng: Rng, d: number): Question {
  const size = d <= 2 ? 3 : d <= 4 ? 4 : 5;
  const count = [3, 4, 5, 6, 7][Math.max(0, Math.min(4, d - 1))];

  let p = randomPolyomino(rng, size, count);
  for (let t = 0; t < 200 && shapeKey(flipV(p)) === shapeKey(p); t++) {
    p = randomPolyomino(rng, size, count);
  }
  if (shapeKey(flipV(p)) === shapeKey(p)) {
    p = fallbackPoly(size, count);
  }
  const correct = flipV(p);
  const preferred = shuffle(rng, [p, mirrorH(p), flipBoth(p)]);
  const distractors = pickGridDistractors(rng, correct, preferred, new Set());
  return assemble(
    rng,
    'mirror',
    d,
    'Şeklin sudaki yansıması hangisi?',
    { type: 'mirrorGrid', grid: p, axis: 'water' },
    correct,
    distractors,
    (grid) => ({ type: 'grid', grid }),
    'water',
  );
}

export function generateMirrorDouble(rng: Rng, d: number): Question {
  const size = d <= 3 ? 3 : d === 4 ? 4 : 5;
  const count = [4, 4, 5, 6, 7][Math.max(0, Math.min(4, d - 1))];

  const good = (g: Grid) => {
    const k0 = shapeKey(g);
    const kH = shapeKey(mirrorH(g));
    const kV = shapeKey(flipV(g));
    const kB = shapeKey(flipBoth(g));
    return kB !== k0 && kB !== kH && kB !== kV;
  };

  let p = randomPolyomino(rng, size, count);
  for (let t = 0; t < 200 && !good(p); t++) {
    p = randomPolyomino(rng, size, count);
  }
  if (!good(p)) {
    p = fallbackPoly(size, count);
  }
  const correct = flipBoth(p);
  const preferred = d >= 5 ? [mirrorH(p), flipV(p)] : [mirrorH(p), flipV(p), p];
  const distractors = pickGridDistractors(rng, correct, preferred, new Set());
  return assemble(
    rng,
    'mirror',
    d,
    'Önce sağdaki, sonra alttaki aynada yansırsa hangisi olur?',
    { type: 'mirrorGrid', grid: p, axis: 'double' },
    correct,
    distractors,
    (grid) => ({ type: 'grid', grid }),
    'double',
  );
}

const pad2 = (n: number) => String(n).padStart(2, '0');
export const formatClock = (hour: number, minute: number) => `${pad2(hour)}:${pad2(minute)}`;

export function mirrorClockTime(hour: number, minute: number): { hour: number; minute: number } {
  const total = (hour % 12) * 60 + minute;
  const m = (720 - total) % 720;
  return { hour: Math.floor(m / 60) || 12, minute: m % 60 };
}

export function generateMirrorClock(rng: Rng, d: number): Question {
  const minutesPool =
    d <= 1
      ? [0]
      : d === 2
        ? [0, 30]
        : d <= 4
          ? [0, 15, 30, 45]
          : [0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55];

  let hour = 3;
  let minute = 0;
  for (let t = 0; t < 100; t++) {
    const h = randInt(rng, 1, 12);
    const min = pick(rng, minutesPool);
    const m = mirrorClockTime(h, min);
    if (m.hour !== h || m.minute !== min) {
      hour = h;
      minute = min;
      break;
    }
  }

  const mir = mirrorClockTime(hour, minute);
  const correct = formatClock(mir.hour, mir.minute);
  const shiftH = (h: number, delta: number) => ((((h - 1 + delta) % 12) + 12) % 12) + 1;

  const raw: string[] = [
    formatClock(shiftH(mir.hour, 1), mir.minute),
    formatClock(shiftH(mir.hour, -1), mir.minute),
    formatClock(mir.hour, (mir.minute + 30) % 60),
    formatClock(12 - (hour % 12) || 12, minute),
    formatClock(shiftH(mir.hour, 2), mir.minute),
    formatClock(shiftH(mir.hour, -2), mir.minute),
  ];

  const distractors: string[] = [];
  // İlk çeldirici hep aynayı unutup saati doğrudan okumak (en sık yanılgı).
  for (const cand of [formatClock(hour, minute), ...shuffle(rng, raw)]) {
    if (distractors.length < 3 && cand !== correct && !distractors.includes(cand)) {
      distractors.push(cand);
    }
  }
  for (let h = 1; distractors.length < 3 && h <= 12; h++) {
    const cand = formatClock(h, mir.minute);
    if (cand !== correct && !distractors.includes(cand)) distractors.push(cand);
  }

  return assemble(
    rng,
    'mirror',
    d,
    'Aynadaki saat kaçı gösterir?',
    { type: 'mirrorClock', hour, minute },
    correct,
    distractors,
    (value) => ({ type: 'text', value }),
    'clock',
  );
}

// 1. sınıfın tanıdığı büyük harfler (I/İ ve Türkçe özel harf karışıklığı yok) ve rakamlar; palindrom/simetrik yok.
const WORDS_D1 = ['EV', 'EL', 'AT', 'SU', 'BAL', 'DAL', 'KAR', 'NAR', 'TOP', 'YOL', 'KAZ', 'CAM', 'DAM', 'SAL', 'TEL'];
const NUMS_D1 = ['23', '34', '47', '52', '69', '75', '82', '94', '26', '37'];
const WORDS_D2 = ['BAL', 'DAL', 'KAR', 'NAR', 'TOP', 'YOL', 'KAZ', 'CAM', 'DAM', 'FAR', 'GAR', 'KUL', 'SAL', 'TEL'];
const NUMS_D2 = ['247', '358', '469', '512', '634', '725', '843', '916', '274', '395'];
const WORDS_D3 = ['ELMA', 'KALE', 'MASA', 'BABA', 'ANNE', 'DEDE', 'OKUL', 'KUTU', 'KUPA', 'KASA', 'DEPO', 'PANO', 'SOPA', 'ROTA', 'NOTA', 'TAVA', 'SAAT'];
const WORDS_D4 = ['ARABA', 'KALEM', 'LAMBA', 'MASAL', 'TABAK', 'YATAK', 'KAZAK', 'BALON', 'DOLAP', 'SEPET', 'HOROZ', 'KAVUN', 'PASTA', 'RADYO', 'ROBOT'];
const NUMS_D4 = ['2537', '3946', '4728', '5692', '6284', '7359', '8463', '9275', '1472', '3619'];

const SAFE_LETTERS = 'ABCDEFGHKLMNOPRSTUVYZ';
const SAFE_DIGITS = '123456789';

export function generateMirrorText(rng: Rng, d: number): Question {
  const useNum = rng() < 0.45;
  const pool =
    d <= 1
      ? useNum
        ? NUMS_D1
        : WORDS_D1
      : d === 2
        ? useNum
          ? NUMS_D2
          : WORDS_D2
        : d === 3
          ? useNum
            ? NUMS_D2
            : WORDS_D3
          : useNum
            ? NUMS_D4
            : WORDS_D4;

  const correct = pick(rng, pool);
  const chars = correct.split('');
  const alphabet = /^[0-9]+$/.test(correct) ? SAFE_DIGITS : SAFE_LETTERS;

  const cands: string[] = [];
  const rev = [...chars].reverse().join('');
  if (rev !== correct) cands.push(rev);

  for (let i = 0; i < chars.length - 1; i++) {
    if (chars[i] === chars[i + 1]) continue;
    const swapped = [...chars];
    [swapped[i], swapped[i + 1]] = [swapped[i + 1], swapped[i]];
    cands.push(swapped.join(''));
  }

  for (let i = 0; i < chars.length; i++) {
    for (let k = 0; k < 3; k++) {
      const nextChar = alphabet[(alphabet.indexOf(chars[i]) + k + 1 + Math.floor(rng() * 5)) % alphabet.length];
      if (nextChar === chars[i]) continue;
      const mutated = [...chars];
      mutated[i] = nextChar;
      cands.push(mutated.join(''));
    }
  }

  const distractors: string[] = [];
  for (const c of shuffle(rng, cands)) {
    if (distractors.length < 3 && c !== correct && !distractors.includes(c)) distractors.push(c);
  }
  for (let k = 0; distractors.length < 3 && k < alphabet.length; k++) {
    const mutated = [alphabet[k], ...chars.slice(1)].join('');
    if (mutated !== correct && !distractors.includes(mutated)) distractors.push(mutated);
  }

  const prompt = /^[0-9]+$/.test(correct)
    ? 'Aynada böyle görünen sayı gerçekte hangisidir?'
    : 'Aynada böyle görünen yazı gerçekte hangisidir?';

  return assemble(
    rng,
    'mirror',
    d,
    prompt,
    { type: 'mirrorText', text: correct },
    correct,
    distractors,
    (value) => ({ type: 'text', value }),
    'text',
  );
}

function makeSymmetricGrid(rng: Rng, size: number, axis: 'vertical' | 'horizontal', halfCount: number): Grid {
  const odd = size % 2 === 1;
  const maxIdx = odd ? Math.floor(size / 2) : size / 2 - 1;
  // Merkez çizgisine bitişik (veya tek boyutta tam merkezdeki) bir hücreden başla ki yansımasıyla bağlantılı olsun.
  const startRow = axis === 'vertical' ? randInt(rng, 0, size - 1) : maxIdx;
  const startCol = axis === 'vertical' ? maxIdx : randInt(rng, 0, size - 1);
  const picked: [number, number][] = [[startRow, startCol]];
  const has = (r: number, c: number) => picked.some(([a, b]) => a === r && b === c);

  for (let t = 0; t < 100 && picked.length < halfCount; t++) {
    const [r, c] = pick(rng, picked);
    const nbs: [number, number][] = (
      [
        [r - 1, c],
        [r + 1, c],
        [r, c - 1],
        [r, c + 1],
      ] as [number, number][]
    ).filter(([nr, nc]) => {
      if (nr < 0 || nr >= size || nc < 0 || nc >= size) return false;
      if (axis === 'vertical' && nc > maxIdx) return false;
      if (axis === 'horizontal' && nr > maxIdx) return false;
      return !has(nr, nc);
    });
    if (nbs.length > 0) picked.push(pick(rng, nbs));
  }

  const full: [number, number][] = [];
  for (const [r, c] of picked) {
    full.push([r, c]);
    if (axis === 'vertical') full.push([r, size - 1 - c]);
    else full.push([size - 1 - r, c]);
  }
  return fromCells(size, full);
}

const isAxisSymmetric = (g: Grid, axis: 'vertical' | 'horizontal'): boolean => {
  const ref = axis === 'vertical' ? mirrorH(g) : flipV(g);
  return shapeKey(g) === shapeKey(ref);
};

export function generateMirrorSymmetric(rng: Rng, d: number): Question {
  const size = d <= 3 ? 4 : 5;
  const axis: 'vertical' | 'horizontal' = d <= 3 ? 'vertical' : rng() < 0.5 ? 'vertical' : 'horizontal';
  const halfCount = d <= 1 ? 2 : d <= 3 ? 3 : 4;
  const correct = makeSymmetricGrid(rng, size, axis, halfCount);
  const targetCount = correct.lit.length;

  const distractors: Grid[] = [];
  const seen = new Set<string>([shapeKey(correct)]);
  const tryAdd = (g: Grid) => {
    if (distractors.length >= 3 || !isConnectedGrid(g)) return;
    // Çeldiriciler ne dikey ne yatay eksende simetrik olsun (sıfır belirsizlik).
    if (isAxisSymmetric(g, 'vertical') || isAxisSymmetric(g, 'horizontal')) return;
    const k = shapeKey(g);
    if (seen.has(k)) return;
    seen.add(k);
    distractors.push(g);
  };

  // Önce doğru şekilden tek kare kaydırılmış (çok yakın) asimetrik çeldiriciler.
  shuffle(rng, allNearMissGrids(correct)).forEach(tryAdd);
  for (let t = 0; distractors.length < 3 && t < 200; t++) {
    tryAdd(randomPolyomino(rng, size, targetCount));
  }
  // Deterministik asimetrik yedekler (sabit RNG için)
  const fallbacks: [number, number][][] = [
    [
      [0, 0],
      [1, 0],
      [2, 0],
      [2, 1],
    ],
    [
      [0, 0],
      [1, 0],
      [1, 1],
      [2, 1],
      [2, 2],
    ],
    [
      [0, 1],
      [1, 0],
      [1, 1],
      [2, 0],
      [2, 2],
    ],
    [
      [0, 0],
      [0, 1],
      [1, 1],
      [2, 1],
      [2, 2],
    ],
  ];
  for (const fb of fallbacks) tryAdd(fromCells(size, fb));

  const prompt =
    axis === 'vertical'
      ? 'Hangi şekil dikey çizgiye göre simetriktir?'
      : 'Hangi şekil yatay çizgiye göre simetriktir?';

  return assemble(
    rng,
    'mirror',
    d,
    prompt,
    { type: 'mirrorSymmetric', axis },
    correct,
    distractors,
    (grid) => ({ type: 'grid', grid }),
    'symmetric',
  );
}

export function generateMirrorObject(rng: Rng, d: number): Question {
  const item = pick(rng, ASYMMETRIC_PICTURE_POOL);
  const correct = { item, rotation: 0 as Rotation, flipX: true, flipY: false };
  const distractors = [
    { item, rotation: 0 as Rotation, flipX: false, flipY: false },
    { item, rotation: 180 as Rotation, flipX: false, flipY: false },
    { item, rotation: 0 as Rotation, flipX: false, flipY: true },
  ];

  return assemble(
    rng,
    'mirror',
    d,
    'Bu resmin aynadaki görüntüsü hangisidir?',
    { type: 'objectTransform', item, mirrorLine: true },
    correct,
    distractors,
    (v) => ({ type: 'transformedEmoji', ...v }),
    'object',
  );
}
