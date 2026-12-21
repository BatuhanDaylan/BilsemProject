import { pick, randInt, sample, shuffle } from '../random';
import type { Choice, ColorKey, EmojiItem, HiddenBand, HiddenBlob, HiddenGlyph, PathDir, Question, Rng, ShapeKind } from '../types';
import { PICTURE_POOL } from './picturePool';

const ASK_HIDDEN = 'Resmin içinde hangi şifre saklı?';

const COLORS: readonly ColorKey[] = ['red', 'blue', 'green', 'orange', 'purple'];
const DIGITS = ['2', '3', '4', '5', '6', '7', '8', '9'] as const;
const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'K', 'M', 'N', 'P', 'R', 'S', 'T', 'V', 'Y', 'Z'] as const;
const PRIME_MIXED_LETTERS = ['E', 'F', 'B', 'S', 'Z', 'P', 'R', 'C', 'G', 'D'] as const;
const PRIME_MIXED_DIGITS = ['2', '3', '5', '6', '8', '9'] as const;

const TR_ALPHABET = [
  'A', 'B', 'C', 'Ç', 'D', 'E', 'F', 'G', 'H', 'I', 'İ', 'K', 'L', 'M', 'N', 'O', 'Ö', 'P', 'R', 'S', 'Ş', 'T', 'U', 'Ü', 'V', 'Y', 'Z',
] as const;

/** Çocuk dostu, büyük harfi elle yazılmış Türkçe kelimeler (toUpperCase kullanılmaz). */
const WORDS_3 = ['KUŞ', 'ARI', 'BAL', 'GÜL', 'TOP', 'KAZ', 'NAR', 'SÜT', 'TAŞ', 'DAL', 'KAR', 'BUZ'] as const;
const WORDS_4 = ['ELMA', 'KEDİ', 'OKUL', 'MASA', 'KALE', 'KUTU', 'AYNA', 'SARI', 'MAVİ', 'KAPI', 'GEMİ', 'KAYA', 'YUVA', 'AĞAÇ'] as const;
const WORDS_5 = ['ARABA', 'KALEM', 'BALON', 'ÇİÇEK', 'GÜNEŞ', 'DENİZ', 'BULUT', 'KİTAP', 'KÖPEK', 'ORMAN', 'ŞAPKA', 'PASTA', 'SEPET', 'ÇİLEK'] as const;

const FILTER_SHAPES: readonly ShapeKind[] = ['circle', 'square', 'triangle', 'diamond', 'hexagon'];

const PAINT_BITMAPS_5X5: Record<string, readonly string[]> = {
  A: ['..#..', '.#.#.', '#####', '#...#', '#...#'],
  C: ['.####', '#....', '#....', '#....', '.####'],
  E: ['#####', '#....', '####.', '#....', '#####'],
  F: ['#####', '#....', '####.', '#....', '#....'],
  H: ['#...#', '#...#', '#####', '#...#', '#...#'],
  L: ['#....', '#....', '#....', '#....', '#####'],
  O: ['.###.', '#...#', '#...#', '#...#', '.###.'],
  P: ['####.', '#...#', '####.', '#....', '#....'],
  T: ['#####', '..#..', '..#..', '..#..', '..#..'],
  U: ['#...#', '#...#', '#...#', '#...#', '.###.'],
  Z: ['#####', '...#.', '..#..', '.#...', '#####'],
  '2': ['####.', '....#', '.###.', '#....', '#####'],
  '3': ['####.', '....#', '.###.', '....#', '####.'],
  '5': ['#####', '#....', '####.', '....#', '####.'],
  '8': ['.###.', '#...#', '.###.', '#...#', '.###.'],
};

const PAINT_BITMAPS_5X7: Record<string, readonly string[]> = {
  A: ['..#..', '.#.#.', '#...#', '#####', '#...#', '#...#', '#...#'],
  C: ['.####', '#....', '#....', '#....', '#....', '#....', '.####'],
  E: ['#####', '#....', '#....', '####.', '#....', '#....', '#####'],
  F: ['#####', '#....', '#....', '####.', '#....', '#....', '#....'],
  H: ['#...#', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'],
  L: ['#....', '#....', '#....', '#....', '#....', '#....', '#####'],
  O: ['.###.', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'],
  P: ['####.', '#...#', '#...#', '####.', '#....', '#....', '#....'],
  T: ['#####', '..#..', '..#..', '..#..', '..#..', '..#..', '..#..'],
  U: ['#...#', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'],
  Z: ['#####', '....#', '...#.', '..#..', '.#...', '#....', '#####'],
  '2': ['####.', '....#', '....#', '.###.', '#....', '#....', '#####'],
  '3': ['####.', '....#', '....#', '.###.', '....#', '....#', '####.'],
  '5': ['#####', '#....', '#....', '####.', '....#', '....#', '####.'],
  '8': ['.###.', '#...#', '#...#', '.###.', '#...#', '#...#', '.###.'],
};

const PAINT_LETTER_CHARS = ['A', 'C', 'E', 'F', 'H', 'L', 'O', 'P', 'T', 'U', 'Z'] as const;
const PAINT_DIGIT_CHARS = ['2', '3', '5', '8'] as const;

const PAINT_SIMILAR: Record<string, readonly string[]> = {
  A: ['H', 'U', 'O', 'P'],
  C: ['O', 'U', 'E', 'L'],
  E: ['F', 'L', 'P', 'C'],
  F: ['E', 'P', 'T', 'L'],
  H: ['A', 'U', 'E', 'T'],
  L: ['E', 'F', 'C', 'U'],
  O: ['C', 'U', 'A', 'P'],
  P: ['F', 'E', 'O', 'A'],
  T: ['F', 'L', 'H', 'Z'],
  U: ['O', 'C', 'H', 'L'],
  Z: ['E', 'T', 'L', 'F'],
  '2': ['3', '5', '8'],
  '3': ['8', '5', '2'],
  '5': ['3', '8', '2'],
  '8': ['3', '5', '2'],
};

const wordPoolFor = (d: number): readonly string[] => (d <= 1 ? WORDS_3 : d <= 3 ? WORDS_4 : WORDS_5);

/**
 * İki gerçek kelime + doğru kelimenin bir harf bozuğu: tek gerçek kelime doğru olsaydı çocuk şifreyi çözmeden bulurdu.
 * Gerçek kelimelerden en çok harfi aynı yerde olanlar öne alınır.
 */
function buildWordDistractors(rng: Rng, word: string, pool: readonly string[], letters: readonly string[] = TR_ALPHABET): string[] {
  const chars = Array.from(word);
  const same = (w: string) => Array.from(w).filter((ch, i) => ch === chars[i]).length;
  const real = shuffle(rng, pool.filter((w) => w !== word)).sort((a, b) => same(b) - same(a)).slice(0, 2);
  const at = randInt(rng, 0, chars.length - 1);
  const near = letters
    .filter((ch) => ch !== chars[at])
    .map((ch) => chars.map((old, i) => (i === at ? ch : old)).join(''))
    .filter((w) => !real.includes(w));
  return [...real, pick(rng, near)];
}

function generateHiddenPaintLetter(rng: Rng, d: number): Question {
  const rows = d >= 4 ? 7 : 5;
  const cols = 5;
  const useDigit = d >= 3 && rng() < 0.3;
  const char = useDigit ? pick(rng, PAINT_DIGIT_CHARS) : pick(rng, PAINT_LETTER_CHARS);
  const bitmaps = rows === 7 ? PAINT_BITMAPS_5X7 : PAINT_BITMAPS_5X5;
  const pattern = bitmaps[char];

  const fillerCount = d <= 2 ? 3 : 4;
  const pickedPics = sample(rng, PICTURE_POOL, fillerCount + 1);
  const target = pickedPics[0];
  const fillers = pickedPics.slice(1);

  const cells: EmojiItem[] = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      cells.push(pattern[r][c] === '#' ? target : pick(rng, fillers));
    }
  }

  const sameGroup = useDigit ? PAINT_DIGIT_CHARS : PAINT_LETTER_CHARS;
  const distractors: string[] = [];
  const seen = new Set<string>([char]);
  for (const cand of shuffle(rng, [...(PAINT_SIMILAR[char] ?? []), ...sameGroup])) {
    if (distractors.length >= 3) break;
    if (!seen.has(cand)) {
      seen.add(cand);
      distractors.push(cand);
    }
  }

  const options = shuffle(rng, [char, ...distractors]);
  const prompt = useDigit
    ? 'Yalnızca bu resmin olduğu kareler boyanırsa hangi rakam çıkar?'
    : 'Yalnızca bu resmin olduğu kareler boyanırsa hangi harf çıkar?';

  return {
    id: `hidden-${d}-${Math.floor(rng() * 1e9)}`,
    skill: 'hidden',
    difficulty: d,
    prompt,
    stimulus: { type: 'hiddenPaint', target, rows, cols, cells },
    options: options.map((value): Choice => ({ type: 'text', value })),
    answerIndex: options.indexOf(char),
    variant: 'paint-letter',
  };
}

function generateHiddenLetterFilter(rng: Rng, d: number): Question {
  const pool = wordPoolFor(d);
  const word = pick(rng, pool);
  const wordChars = Array.from(word);
  const targetShape = pick(rng, FILTER_SHAPES);
  const otherShapes = FILTER_SHAPES.filter((s) => s !== targetShape);
  const color = pick(rng, COLORS);

  const total = Math.min(10, wordChars.length + (d <= 2 ? 3 : d <= 4 ? 4 : 5));
  const positions = sample(
    rng,
    Array.from({ length: total }, (_, i) => i),
    wordChars.length,
  ).sort((a, b) => a - b);
  const posMap = new Map<number, string>();
  positions.forEach((pos, idx) => posMap.set(pos, wordChars[idx]));

  const items: { shape: ShapeKind; letter: string }[] = Array.from({ length: total }, (_, i) => {
    const targetLetter = posMap.get(i);
    if (targetLetter !== undefined) return { shape: targetShape, letter: targetLetter };
    return { shape: pick(rng, otherShapes), letter: pick(rng, TR_ALPHABET) };
  });

  const distractors = buildWordDistractors(rng, word, pool);
  const options = shuffle(rng, [word, ...distractors]);

  return {
    id: `hidden-${d}-${Math.floor(rng() * 1e9)}`,
    skill: 'hidden',
    difficulty: d,
    prompt: 'Yalnızca örnek şeklin içindeki harfleri sırayla oku. Hangi kelime çıkar?',
    stimulus: { type: 'hiddenLetterFilter', targetShape, color, items },
    options: options.map((value): Choice => ({ type: 'text', value })),
    answerIndex: options.indexOf(word),
    variant: 'letter-filter',
  };
}

function generateHiddenPictureKey(rng: Rng, d: number): Question {
  const pool = wordPoolFor(d);
  const word = pick(rng, pool);
  const wordChars = Array.from(word);
  const uniqueLetters = [...new Set(wordChars)];

  const extraCount = d >= 3 ? Math.min(2, 6 - uniqueLetters.length) : 0;
  const extraLetters = sample(
    rng,
    TR_ALPHABET.filter((ch) => !uniqueLetters.includes(ch)),
    extraCount,
  );
  const allKeyLetters = [...uniqueLetters, ...extraLetters];
  const pics = sample(rng, PICTURE_POOL, allKeyLetters.length);
  const letterToPic = new Map<string, EmojiItem>();
  allKeyLetters.forEach((letter, i) => letterToPic.set(letter, pics[i]));

  const key = shuffle(
    rng,
    allKeyLetters.map((letter) => ({ item: letterToPic.get(letter)!, letter })),
  );
  const query = wordChars.map((ch) => letterToPic.get(ch)!);

  const distractors = buildWordDistractors(rng, word, pool, allKeyLetters);
  const options = shuffle(rng, [word, ...distractors]);

  return {
    id: `hidden-${d}-${Math.floor(rng() * 1e9)}`,
    skill: 'hidden',
    difficulty: d,
    prompt: 'Anahtara bakarak resimleri harflere çevir. Hangi kelime yazıyor?',
    stimulus: { type: 'hiddenPictureKey', key, query },
    options: options.map((value): Choice => ({ type: 'text', value })),
    answerIndex: options.indexOf(word),
    variant: 'picture-key',
  };
}

const WALK_DIRS: readonly { dir: PathDir; dr: number; dc: number }[] = [
  { dir: 'up', dr: -1, dc: 0 },
  { dir: 'right', dr: 0, dc: 1 },
  { dir: 'down', dr: 1, dc: 0 },
  { dir: 'left', dr: 0, dc: -1 },
];

function buildWalk(rng: Rng, size: number, len: number): { path: number[]; steps: PathDir[] } {
  for (let tries = 0; tries < 50; tries++) {
    let r = randInt(rng, 0, size - 1);
    let c = randInt(rng, 0, size - 1);
    const path = [r * size + c];
    const visited = new Set<number>(path);
    const steps: PathDir[] = [];
    let ok = true;

    for (let k = 1; k < len; k++) {
      const nexts = WALK_DIRS.map((d) => ({ ...d, nr: r + d.dr, nc: c + d.dc })).filter(
        ({ nr, nc }) => nr >= 0 && nr < size && nc >= 0 && nc < size && !visited.has(nr * size + nc),
      );
      if (nexts.length === 0) {
        ok = false;
        break;
      }
      const chosen = pick(rng, nexts);
      r = chosen.nr;
      c = chosen.nc;
      const idx = r * size + c;
      visited.add(idx);
      path.push(idx);
      steps.push(chosen.dir);
    }
    if (ok) return { path, steps };
  }

  // Deterministik yedek (sabit RNG için): üst satırdan sağa, sonra aşağı.
  const coords: [number, number][] = [
    [0, 0],
    [0, 1],
    [0, 2],
    [1, 2],
    [2, 2],
  ].slice(0, len) as [number, number][];
  const path = coords.map(([r, c]) => r * size + c);
  const steps: PathDir[] = [];
  for (let i = 1; i < coords.length; i++) {
    const dr = coords[i][0] - coords[i - 1][0];
    const dc = coords[i][1] - coords[i - 1][1];
    steps.push(dr === 1 ? 'down' : dr === -1 ? 'up' : dc === 1 ? 'right' : 'left');
  }
  return { path, steps };
}

function generateHiddenArrowWalk(rng: Rng, d: number): Question {
  const size = d <= 2 ? 3 : 4;
  const pool = wordPoolFor(d);
  const word = pick(rng, pool);
  const wordChars = Array.from(word);

  const { path, steps } = buildWalk(rng, size, wordChars.length);
  const letters = Array.from({ length: size * size }, () => pick(rng, TR_ALPHABET) as string);
  path.forEach((cellIdx, i) => {
    letters[cellIdx] = wordChars[i];
  });

  const distractors = buildWordDistractors(rng, word, pool);
  const options = shuffle(rng, [word, ...distractors]);

  return {
    id: `hidden-${d}-${Math.floor(rng() * 1e9)}`,
    skill: 'hidden',
    difficulty: d,
    prompt: 'Kırmızı kareden başlayıp okları takip et. Hangi kelime çıkar?',
    stimulus: { type: 'hiddenArrowWalk', size, letters, start: path[0], steps },
    options: options.map((value): Choice => ({ type: 'text', value })),
    answerIndex: options.indexOf(word),
    variant: 'arrow-walk',
  };
}

export const HIDDEN_DIGIT_SIMILAR: Record<string, readonly string[]> = {
  '2': ['3', '7', '5'],
  '3': ['8', '2', '5'],
  '4': ['7', '9', '6'],
  '5': ['6', '3', '8'],
  '6': ['9', '8', '5'],
  '7': ['2', '4', '9'],
  '8': ['3', '6', '9'],
  '9': ['6', '8', '4'],
};

export const HIDDEN_MIXED_SIMILAR: Record<string, readonly string[]> = {
  E: ['F', 'B', '3'],
  F: ['E', 'P', 'T'],
  B: ['8', 'P', 'R', 'D'],
  '8': ['B', '3', '6', '9'],
  S: ['5', '8', 'Z'],
  '5': ['S', '6', '3'],
  Z: ['2', 'N', '7'],
  '2': ['Z', '3', '7'],
  P: ['R', 'B', 'F'],
  R: ['P', 'B', 'K'],
  C: ['G', 'D', '6'],
  G: ['C', '6', '8'],
  '6': ['G', '9', '8', '5'],
  D: ['B', 'P', 'C'],
  '3': ['8', 'E', '5'],
  '9': ['6', '8', 'P'],
  '4': ['A', '7', 'H'],
  '7': ['Z', '2', 'T'],
  A: ['4', 'H', 'V'],
  H: ['N', 'M', 'A'],
  K: ['R', 'H', 'N'],
  M: ['N', 'H', 'A'],
  N: ['M', 'Z', 'H'],
  T: ['7', 'F', 'Y'],
  V: ['Y', 'A', 'N'],
  Y: ['V', 'T', '7'],
};

type HiddenSpec = {
  len: number;
  digitsOnly: boolean;
  bandCount: number;
  blobCount: number;
  maxAngle: number;
  maxDy: number;
  minOpacity: number;
  maxOpacity: number;
};

const SPECS: Record<number, HiddenSpec> = {
  1: { len: 3, digitsOnly: true, bandCount: 2, blobCount: 2, maxAngle: 4, maxDy: 2, minOpacity: 0.22, maxOpacity: 0.3 },
  2: { len: 4, digitsOnly: true, bandCount: 3, blobCount: 3, maxAngle: 7, maxDy: 3, minOpacity: 0.26, maxOpacity: 0.34 },
  3: { len: 4, digitsOnly: false, bandCount: 4, blobCount: 4, maxAngle: 9, maxDy: 4, minOpacity: 0.3, maxOpacity: 0.38 },
  4: { len: 5, digitsOnly: false, bandCount: 5, blobCount: 5, maxAngle: 12, maxDy: 5, minOpacity: 0.34, maxOpacity: 0.42 },
  5: { len: 5, digitsOnly: false, bandCount: 6, blobCount: 6, maxAngle: 14, maxDy: 6, minOpacity: 0.36, maxOpacity: 0.45 },
};

const round2 = (n: number) => Math.round(n * 100) / 100;

function sampleOpacity(rng: Rng, min: number, max: number): number {
  const raw = min + rng() * (max - min);
  return round2(Math.min(0.45, Math.max(min, raw)));
}

function generateChars(rng: Rng, spec: HiddenSpec): string[] {
  if (spec.digitsOnly) {
    return sample(rng, DIGITS, spec.len);
  }
  const letterCount = spec.len === 4 ? 2 : rng() < 0.5 ? 3 : 2;
  const digitCount = spec.len - letterCount;
  const letterPool = rng() < 0.75 ? PRIME_MIXED_LETTERS : LETTERS;
  const digitPool = rng() < 0.75 ? PRIME_MIXED_DIGITS : DIGITS;
  const letters = sample(rng, letterPool, letterCount);
  const digits = sample(rng, digitPool, digitCount);
  return shuffle(rng, [...letters, ...digits]);
}

function buildDistractors(rng: Rng, chars: readonly string[], digitsOnly: boolean): string[] {
  const code = chars.join('');
  const similarMap = digitsOnly ? HIDDEN_DIGIT_SIMILAR : HIDDEN_MIXED_SIMILAR;
  const positions = shuffle(
    rng,
    Array.from({ length: chars.length }, (_, i) => i),
  );
  const out: string[] = [];
  const seen = new Set<string>([code]);

  const tryAdd = (pos: number, rep: string) => {
    if (out.length >= 3 || rep === chars[pos]) return;
    const next = [...chars];
    next[pos] = rep;
    const candidate = next.join('');
    if (!seen.has(candidate)) {
      seen.add(candidate);
      out.push(candidate);
    }
  };

  for (const pos of positions) {
    if (out.length >= 3) break;
    const cands = shuffle(rng, similarMap[chars[pos]] ?? []);
    if (cands.length > 0) tryAdd(pos, cands[0]);
  }

  for (const pos of positions) {
    if (out.length >= 3) break;
    for (const rep of shuffle(rng, similarMap[chars[pos]] ?? [])) {
      tryAdd(pos, rep);
      if (out.length >= 3) break;
    }
  }

  return out;
}

function buildGlyphs(rng: Rng, chars: readonly string[], spec: HiddenSpec): HiddenGlyph[] {
  return chars.map((char) => ({
    char,
    angle: Math.round((rng() * 2 - 1) * spec.maxAngle),
    dy: Math.round((rng() * 2 - 1) * spec.maxDy),
  }));
}

function buildBands(rng: Rng, spec: HiddenSpec): HiddenBand[] {
  const n = spec.bandCount;
  const span = 64 / Math.max(1, n);
  const colors = shuffle(rng, COLORS);
  return Array.from({ length: n }, (_, i) => {
    const baseY = 18 + span * (i + 0.5);
    const jitter = Math.round((rng() * 2 - 1) * Math.min(6, span * 0.35));
    return {
      y: Math.max(14, Math.min(86, Math.round(baseY + jitter))),
      amp: randInt(rng, 5, 11),
      phase: round2(rng() * Math.PI * 2),
      strokeWidth: randInt(rng, 4, 7),
      color: colors[i % colors.length],
      opacity: sampleOpacity(rng, spec.minOpacity, spec.maxOpacity),
    };
  });
}

function buildBlobs(rng: Rng, spec: HiddenSpec): HiddenBlob[] {
  const n = spec.blobCount;
  const sliceW = 196 / Math.max(1, n);
  const colors = shuffle(rng, COLORS);
  return Array.from({ length: n }, (_, i) => {
    const baseX = 22 + sliceW * (i + 0.5);
    const jitterX = Math.round((rng() * 2 - 1) * Math.min(10, sliceW * 0.3));
    return {
      cx: Math.max(18, Math.min(222, Math.round(baseX + jitterX))),
      cy: randInt(rng, 20, 80),
      rx: randInt(rng, 10, 18),
      ry: randInt(rng, 7, 13),
      angle: randInt(rng, -35, 35),
      color: colors[(i + 2) % colors.length],
      opacity: sampleOpacity(rng, spec.minOpacity, Math.min(0.42, spec.maxOpacity)),
    };
  });
}

export function generateHidden(rng: Rng, d: number): Question {
  const level = Math.max(1, Math.min(5, Math.round(d)));
  const roll = rng();
  if (roll < 0.2) return generateHiddenPaintLetter(rng, level);
  if (roll < 0.4) return generateHiddenLetterFilter(rng, level);
  if (roll < 0.6) return generateHiddenPictureKey(rng, level);
  if (roll < 0.8) return generateHiddenArrowWalk(rng, level);

  const spec = SPECS[level];
  const chars = generateChars(rng, spec);
  const code = chars.join('');
  const distractors = buildDistractors(rng, chars, spec.digitsOnly);
  const options = shuffle(rng, [code, ...distractors]);

  return {
    id: `hidden-${level}-${Math.floor(rng() * 1e9)}`,
    skill: 'hidden',
    difficulty: level,
    prompt: ASK_HIDDEN,
    stimulus: {
      type: 'hidden',
      code,
      glyphs: buildGlyphs(rng, chars, spec),
      bands: buildBands(rng, spec),
      blobs: buildBlobs(rng, spec),
    },
    options: options.map((value): Choice => ({ type: 'text', value })),
    answerIndex: options.indexOf(code),
    variant: spec.digitsOnly ? 'digits' : 'mixed',
  };
}
