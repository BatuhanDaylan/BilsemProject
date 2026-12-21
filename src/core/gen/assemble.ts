import { pick, randInt, sample, shuffle } from '../random';
import type { AssembleGrid, Choice, ColorKey, Question, Rng, VectorPicture } from '../types';
import { colorSimilarity, pixelDiffRatio, sampleCropGrid, VECTOR_PICTURES } from './vectorPictures';

const COLORS: readonly ColorKey[] = ['red', 'blue', 'green', 'orange', 'purple'];

const DERANGEMENTS: readonly (readonly [number, number, number, number])[] = [
  [1, 0, 3, 2],
  [1, 2, 3, 0],
  [1, 3, 0, 2],
  [2, 0, 3, 1],
  [2, 3, 0, 1],
  [2, 3, 1, 0],
  [3, 0, 1, 2],
  [3, 2, 0, 1],
  [3, 2, 1, 0],
];

const ASK_PLAIN = 'Parçaları döndürmeden birleştirince hangisi olur?';
const ASK_ROTATED = 'Parçalar dönmüş olabilir. Birleşince hangisi olur?';
const ASK_SCRAMBLED = 'Karışık parçalar düzeltilince hangi resim çıkar?';

const FULL_CROP = { x: 0, y: 0, size: 100 };

export function generateScrambledPicture(rng: Rng, d: number): Question {
  const target = pick(rng, VECTOR_PICTURES);
  const perm = pick(rng, DERANGEMENTS);
  const order: [number, number, number, number] = [perm[0], perm[1], perm[2], perm[3]];

  const targetSamples = sampleCropGrid(target, FULL_CROP, 12, false);
  const ranked = VECTOR_PICTURES.filter((p) => p.id !== target.id)
    .map((p) => ({ pic: p, sim: colorSimilarity(target, p) }))
    .sort((a, b) => b.sim - a.sim);

  // Renk olarak en benzer adaylar arasından çeşitlilikle 3 çeldirici seç.
  const topPool = shuffle(rng, ranked.slice(0, 7).map((x) => x.pic));
  const restPool = shuffle(rng, ranked.slice(7).map((x) => x.pic));
  const accepted: VectorPicture[] = [target];
  const acceptedSamples: (readonly string[])[] = [targetSamples];

  for (const cand of [...topPool, ...restPool]) {
    if (accepted.length >= 4) break;
    const s = sampleCropGrid(cand, FULL_CROP, 12, false);
    if (acceptedSamples.every((prev) => pixelDiffRatio(prev, s) >= 0.12)) {
      accepted.push(cand);
      acceptedSamples.push(s);
    }
  }
  // Deterministik yedek
  for (const cand of VECTOR_PICTURES) {
    if (accepted.length >= 4) break;
    if (!accepted.some((p) => p.id === cand.id)) accepted.push(cand);
  }

  const options = shuffle(rng, accepted);
  return {
    id: `assemble-scrambled-${d}-${Math.floor(rng() * 1e9)}`,
    skill: 'assemble',
    difficulty: d,
    prompt: ASK_SCRAMBLED,
    stimulus: { type: 'scrambledPicture', picture: target, order },
    options: options.map((picture): Choice => ({ type: 'vectorPicture', picture })),
    answerIndex: options.indexOf(target),
    variant: 'scrambled-picture',
  };
}

function makeQuestion(
  rng: Rng,
  difficulty: number,
  prompt: string,
  stimulus: Question['stimulus'],
  correct: AssembleGrid,
  distractors: AssembleGrid[],
  variant: string,
): Question {
  const options = shuffle(rng, [correct, ...distractors]);
  return {
    id: `assemble-${difficulty}-${Math.floor(rng() * 1e9)}`,
    skill: 'assemble',
    difficulty,
    prompt,
    stimulus,
    options: options.map((grid): Choice => ({ type: 'assembleGrid', grid })),
    answerIndex: options.indexOf(correct),
    variant,
  };
}

function rotatePieceCW(p: AssembleGrid, times: number): AssembleGrid {
  const k = p.size;
  const steps = ((times % 4) + 4) % 4;
  let cur = p.cells;
  for (let s = 0; s < steps; s++) {
    const next: (ColorKey | null)[] = new Array(k * k);
    for (let r = 0; r < k; r++) {
      for (let c = 0; c < k; c++) {
        next[r * k + c] = cur[(k - 1 - c) * k + r];
      }
    }
    cur = next;
  }
  return { size: k, cells: cur };
}

function mirrorPieceH(p: AssembleGrid): AssembleGrid {
  const k = p.size;
  const next: (ColorKey | null)[] = new Array(k * k);
  for (let r = 0; r < k; r++) {
    for (let c = 0; c < k; c++) {
      next[r * k + c] = p.cells[r * k + (k - 1 - c)];
    }
  }
  return { size: k, cells: next };
}

const rawKey = (p: AssembleGrid): string => p.cells.map((c) => c ?? '_').join(',');

function canonicalKey(p: AssembleGrid, allowRotation: boolean): string {
  if (!allowRotation) return rawKey(p);
  let best = rawKey(p);
  for (let t = 1; t < 4; t++) {
    const k = rawKey(rotatePieceCW(p, t));
    if (k < best) best = k;
  }
  return best;
}

function isAsymmetricPiece(p: AssembleGrid): boolean {
  if (p.size !== 2) return true;
  return !(p.cells[0] === p.cells[3] && p.cells[1] === p.cells[2]);
}

function mergeQuadrants(qs: readonly AssembleGrid[]): AssembleGrid {
  const half = qs[0].size;
  const full = half * 2;
  const cells: (ColorKey | null)[] = new Array(full * full);
  for (let r = 0; r < full; r++) {
    for (let c = 0; c < full; c++) {
      const qIdx = (r >= half ? 2 : 0) + (c >= half ? 1 : 0);
      const lr = r % half;
      const lc = c % half;
      cells[r * full + c] = qs[qIdx].cells[lr * half + lc];
    }
  }
  return { size: full, cells };
}

function matchesStimulus(pieces: AssembleGrid[], allowRotation: boolean, qs: readonly AssembleGrid[]): boolean {
  const a = pieces.map((p) => canonicalKey(p, allowRotation)).sort();
  const b = qs.map((q) => canonicalKey(q, allowRotation)).sort();
  return a.every((v, i) => v === b[i]);
}

function randomPiece(rng: Rng, palette: readonly ColorKey[], minFilled: number, maxFilled: number): AssembleGrid {
  const fillCount = randInt(rng, minFilled, maxFilled);
  const filledIdx = new Set<number>(sample(rng, [0, 1, 2, 3], fillCount));
  const cells: (ColorKey | null)[] = [0, 1, 2, 3].map((i) => (filledIdx.has(i) ? pick(rng, palette) : null));
  return { size: 2, cells };
}

function fallbackQuadrants(rng: Rng, d: number): [AssembleGrid, AssembleGrid, AssembleGrid, AssembleGrid] {
  const [c0, c1, c2] = sample(rng, COLORS, 3);
  if (d <= 1) {
    return [
      { size: 2, cells: [c0, c0, c1, null] },
      { size: 2, cells: [c1, c1, c0, null] },
      { size: 2, cells: [c0, null, null, c1] },
      { size: 2, cells: [c1, c0, null, c0] },
    ];
  }
  return [
    { size: 2, cells: [c0, c1, c2, null] },
    { size: 2, cells: [c0, c2, c1, null] },
    { size: 2, cells: [c0, c1, c1, c2] },
    { size: 2, cells: [c1, c2, c2, c0] },
  ];
}

function buildQuadrants(rng: Rng, d: number): [AssembleGrid, AssembleGrid, AssembleGrid, AssembleGrid] {
  const allowRotation = d >= 4;
  const colorCount = d <= 1 ? 2 : d >= 5 ? 4 : 3;
  const palette = sample(rng, COLORS, colorCount);
  const minFilled = d <= 2 ? 2 : 3;
  const maxFilled = d <= 2 ? 3 : 4;

  for (let tries = 0; tries < 200; tries++) {
    const qs = [
      randomPiece(rng, palette, minFilled, maxFilled),
      randomPiece(rng, palette, minFilled, maxFilled),
      randomPiece(rng, palette, minFilled, maxFilled),
      randomPiece(rng, palette, minFilled, maxFilled),
    ] as [AssembleGrid, AssembleGrid, AssembleGrid, AssembleGrid];

    if (d >= 3 && qs.some((q) => !isAsymmetricPiece(q))) continue;
    const keys = qs.map((q) => canonicalKey(q, allowRotation));
    if (new Set(keys).size !== 4) continue;

    if (d >= 5) {
      const chiralCount = qs.filter((q) => {
        const distinct = new Set(q.cells);
        return distinct.size >= 3;
      }).length;
      if (chiralCount < 2) continue;
    }

    return qs;
  }

  return fallbackQuadrants(rng, d);
}

function mutateCell(p: AssembleGrid, cellIdx: number, val: ColorKey | null): AssembleGrid {
  const cells = [...p.cells];
  cells[cellIdx] = val;
  return { size: p.size, cells };
}

function buildDistractors(
  rng: Rng,
  d: number,
  quadrants: readonly AssembleGrid[],
  pieces: AssembleGrid[],
  allowRotation: boolean,
  correct: AssembleGrid,
): AssembleGrid[] {
  const palette = [...new Set(quadrants.flatMap((q) => q.cells).filter((c): c is ColorKey => c !== null))];
  // Yalnızca uyaran parçalarında bulunan renkler (ve boş hücre) kullanılabilir; yabancı renk eklenmez.
  const valuePool: (ColorKey | null)[] = [...palette, null];
  const preferred: AssembleGrid[][] = [];

  if (d <= 1) {
    // Kolay: iki çeyrekte birden değişiklik yaparak ayrımı belirginleştir.
    for (let i = 0; i < 4; i++) {
      for (let j = i + 1; j < 4; j++) {
        for (const ci of [0, 1, 2, 3]) {
          for (const v1 of valuePool) {
            if (v1 === quadrants[i].cells[ci]) continue;
            for (const v2 of valuePool) {
              if (v2 === quadrants[j].cells[ci]) continue;
              const next = [...quadrants];
              next[i] = mutateCell(quadrants[i], ci, v1);
              next[j] = mutateCell(quadrants[j], ci, v2);
              preferred.push(next);
            }
          }
        }
      }
    }
  } else if (d === 3) {
    // Orta: çeyreğin döndürülmüşü veya tek hücre değişimi.
    for (let qIdx = 0; qIdx < 4; qIdx++) {
      for (const rot of [1, 2, 3]) {
        const next = [...quadrants];
        next[qIdx] = rotatePieceCW(quadrants[qIdx], rot);
        preferred.push(next);
      }
    }
  } else if (d >= 4) {
    // Zor: kiral çeyreğin ayna yansıması (aynı renk sayıları, döndürmeyle elde edilemez).
    for (let qIdx = 0; qIdx < 4; qIdx++) {
      const next = [...quadrants];
      next[qIdx] = mirrorPieceH(quadrants[qIdx]);
      preferred.push(next);
    }
  }

  // Tek hücre değişimleri (d=2 öncelikli, d>=3 destekleyici).
  const singleMutations: AssembleGrid[][] = [];
  for (let qIdx = 0; qIdx < 4; qIdx++) {
    for (let cellIdx = 0; cellIdx < 4; cellIdx++) {
      for (const val of valuePool) {
        if (val === quadrants[qIdx].cells[cellIdx]) continue;
        const next = [...quadrants];
        next[qIdx] = mutateCell(quadrants[qIdx], cellIdx, val);
        singleMutations.push(next);
      }
    }
  }

  const out: AssembleGrid[] = [];
  const seen = new Set<string>([rawKey(correct)]);
  const tryAdd = (qs: readonly AssembleGrid[]) => {
    if (out.length >= 3) return;
    if (matchesStimulus(pieces, allowRotation, qs)) return;
    const merged = mergeQuadrants(qs);
    const key = rawKey(merged);
    if (seen.has(key)) return;
    seen.add(key);
    out.push(merged);
  };

  shuffle(rng, preferred).forEach(tryAdd);
  if (out.length < 3) {
    shuffle(rng, singleMutations).forEach(tryAdd);
  }

  // Deterministik son çare: sabit RNG'de bile yalnızca uyaran paletinden 3 benzersiz çeldirici bul.
  if (out.length < 3) {
    for (const val of [...palette, null] as (ColorKey | null)[]) {
      for (let qIdx = 0; qIdx < 4 && out.length < 3; qIdx++) {
        for (let cellIdx = 0; cellIdx < 4 && out.length < 3; cellIdx++) {
          if (quadrants[qIdx].cells[cellIdx] === val) continue;
          const next = [...quadrants];
          next[qIdx] = mutateCell(quadrants[qIdx], cellIdx, val);
          tryAdd(next);
        }
      }
    }
  }

  if (out.length < 3) throw new Error('Yeterli assemble çeldiricisi üretilemedi');
  return out;
}

export function generateAssemble(rng: Rng, d: number): Question {
  const allowRotation = d >= 4;
  const quadrants = buildQuadrants(rng, d);
  const perm = pick(rng, DERANGEMENTS);
  let pieces = perm.map((idx) => quadrants[idx]);

  if (allowRotation) {
    const rotateCount = d >= 5 ? randInt(rng, 2, 3) : randInt(rng, 1, 2);
    const rotatedIndices = new Set<number>(sample(rng, [0, 1, 2, 3], rotateCount));
    pieces = pieces.map((p, i) => (rotatedIndices.has(i) ? rotatePieceCW(p, randInt(rng, 1, 3)) : p));
  }

  const correct = mergeQuadrants(quadrants);
  const distractors = buildDistractors(rng, d, quadrants, pieces, allowRotation, correct);
  return makeQuestion(
    rng,
    d,
    allowRotation ? ASK_ROTATED : ASK_PLAIN,
    { type: 'assemble', pieces, allowRotation },
    correct,
    distractors,
    allowRotation ? 'rotated' : 'fixed',
  );
}
