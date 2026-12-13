import { randInt, sample, shuffle } from '../random';
import type { Choice, ColorKey, HiddenBand, HiddenBlob, HiddenGlyph, Question, Rng } from '../types';

const ASK_HIDDEN = 'Resmin içinde hangi şifre saklı?';

const COLORS: readonly ColorKey[] = ['red', 'blue', 'green', 'orange', 'purple'];
const DIGITS = ['2', '3', '4', '5', '6', '7', '8', '9'] as const;
const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'K', 'M', 'N', 'P', 'R', 'S', 'T', 'V', 'Y', 'Z'] as const;
const PRIME_MIXED_LETTERS = ['E', 'F', 'B', 'S', 'Z', 'P', 'R', 'C', 'G', 'D'] as const;
const PRIME_MIXED_DIGITS = ['2', '3', '5', '6', '8', '9'] as const;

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
