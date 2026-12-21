import { assemble } from '../generators';
import { pick, sample, shuffle } from '../random';
import type {
  ClosureExtra,
  ClosureEyes,
  ClosureFigure,
  ClosureMaskRect,
  ClosurePattern,
  ClosureTheme,
  ClosureTop,
  ColorKey,
  PictureCrop,
  Question,
  Rng,
  VectorPicture,
} from '../types';
import {
  colorSimilarity,
  foregroundRatio,
  pixelDiffRatio,
  sampleCropGrid,
  VECTOR_PICTURES,
} from './vectorPictures';

const PROMPT_CLOSURE = 'Üstü örtülen resim hangisi?';
const PROMPT_MISSING_PART = 'Resmin eksik bölümü hangisidir?';

const THEMES: readonly ClosureTheme[] = ['owl', 'robot', 'fish'];
const COLORS: readonly ColorKey[] = ['red', 'blue', 'green', 'orange', 'purple'];
const TOPS: readonly ClosureTop[] = ['a', 'b', 'c'];
const EYES: readonly ClosureEyes[] = ['open', 'closed', 'glasses'];
const PATTERNS: readonly ClosurePattern[] = ['plain', 'stripes', 'dots', 'diamond'];
const EXTRAS: readonly ClosureExtra[] = ['a', 'b', 'c'];

type SpatialAttr = 'top' | 'eyes' | 'pattern' | 'extra';
type Attr = 'color' | SpatialAttr;

const SPATIAL_ATTRS: readonly SpatialAttr[] = ['top', 'eyes', 'pattern', 'extra'];

const ATTR_VALUES: { [K in Attr]: readonly ClosureFigure[K][] } = {
  color: COLORS,
  top: TOPS,
  eyes: EYES,
  pattern: PATTERNS,
  extra: EXTRAS,
};

type MaskTemplate = {
  hidden: readonly SpatialAttr[];
  masks: readonly ClosureMaskRect[];
};

const OWL_ROBOT_MASKS: Record<number, readonly MaskTemplate[]> = {
  1: [
    { hidden: ['top'], masks: [{ x: 10, y: 10, w: 80, h: 20 }] },
    { hidden: ['eyes'], masks: [{ x: 10, y: 28, w: 80, h: 21 }] },
    {
      hidden: ['extra'],
      masks: [
        { x: 10, y: 73, w: 80, h: 17 },
        { x: 75, y: 49, w: 15, h: 24 },
      ],
    },
  ],
  2: [
    { hidden: ['pattern'], masks: [{ x: 10, y: 47, w: 80, h: 28 }] },
    {
      hidden: ['top'],
      masks: [
        { x: 10, y: 10, w: 80, h: 19 },
        { x: 10, y: 29, w: 15, h: 46 },
      ],
    },
    {
      hidden: ['extra'],
      masks: [
        { x: 10, y: 73, w: 80, h: 17 },
        { x: 75, y: 26, w: 15, h: 47 },
      ],
    },
    {
      hidden: ['eyes'],
      masks: [
        { x: 10, y: 27, w: 80, h: 22 },
        { x: 10, y: 49, w: 15, h: 26 },
      ],
    },
  ],
  3: [
    {
      hidden: ['top', 'extra'],
      masks: [
        { x: 10, y: 10, w: 80, h: 18 },
        { x: 10, y: 74, w: 80, h: 16 },
      ],
    },
    { hidden: ['top', 'eyes'], masks: [{ x: 10, y: 10, w: 80, h: 36 }] },
    {
      hidden: ['eyes', 'extra'],
      masks: [
        { x: 10, y: 28, w: 80, h: 19 },
        { x: 10, y: 74, w: 80, h: 16 },
      ],
    },
  ],
  4: [
    { hidden: ['top', 'eyes'], masks: [{ x: 10, y: 10, w: 80, h: 38 }] },
    { hidden: ['pattern', 'extra'], masks: [{ x: 10, y: 50, w: 80, h: 40 }] },
    {
      hidden: ['top', 'extra'],
      masks: [
        { x: 10, y: 10, w: 80, h: 19 },
        { x: 10, y: 73, w: 80, h: 17 },
        { x: 10, y: 29, w: 14, h: 21 },
      ],
    },
  ],
  5: [
    { hidden: ['pattern', 'extra'], masks: [{ x: 10, y: 48, w: 80, h: 42 }] },
    {
      hidden: ['top', 'pattern'],
      masks: [
        { x: 10, y: 10, w: 80, h: 18 },
        { x: 10, y: 49, w: 80, h: 25 },
      ],
    },
    {
      hidden: ['top', 'eyes'],
      masks: [
        { x: 10, y: 10, w: 80, h: 38 },
        { x: 75, y: 48, w: 15, h: 27 },
      ],
    },
    {
      hidden: ['eyes', 'extra'],
      masks: [
        { x: 10, y: 28, w: 80, h: 20 },
        { x: 10, y: 73, w: 80, h: 17 },
        { x: 10, y: 48, w: 14, h: 25 },
      ],
    },
  ],
};

const FISH_MASKS: Record<number, readonly MaskTemplate[]> = {
  1: [
    { hidden: ['extra'], masks: [{ x: 68, y: 10, w: 22, h: 80 }] },
    { hidden: ['eyes'], masks: [{ x: 10, y: 28, w: 28, h: 62 }] },
    { hidden: ['pattern'], masks: [{ x: 38, y: 28, w: 30, h: 62 }] },
    {
      hidden: ['top'],
      masks: [
        { x: 10, y: 10, w: 58, h: 18 },
        { x: 10, y: 74, w: 58, h: 14 },
      ],
    },
  ],
  2: [
    {
      hidden: ['eyes'],
      masks: [
        { x: 10, y: 28, w: 28, h: 62 },
        { x: 38, y: 74, w: 30, h: 16 },
      ],
    },
    {
      hidden: ['extra'],
      masks: [
        { x: 68, y: 10, w: 22, h: 80 },
        { x: 10, y: 80, w: 58, h: 10 },
      ],
    },
    {
      hidden: ['pattern'],
      masks: [
        { x: 38, y: 28, w: 30, h: 62 },
        { x: 10, y: 78, w: 28, h: 12 },
      ],
    },
  ],
  3: [
    {
      hidden: ['top', 'extra'],
      masks: [
        { x: 10, y: 10, w: 80, h: 16 },
        { x: 68, y: 26, w: 22, h: 64 },
      ],
    },
    {
      hidden: ['top', 'eyes'],
      masks: [
        { x: 10, y: 10, w: 58, h: 17 },
        { x: 10, y: 27, w: 28, h: 63 },
      ],
    },
    {
      hidden: ['top', 'pattern'],
      masks: [
        { x: 10, y: 10, w: 58, h: 17 },
        { x: 38, y: 27, w: 30, h: 63 },
      ],
    },
  ],
  4: [
    {
      hidden: ['top', 'eyes'],
      masks: [
        { x: 10, y: 10, w: 29, h: 80 },
        { x: 39, y: 10, w: 30, h: 22 },
      ],
    },
    { hidden: ['pattern', 'extra'], masks: [{ x: 39, y: 26, w: 51, h: 60 }] },
    {
      hidden: ['eyes', 'extra'],
      masks: [
        { x: 10, y: 28, w: 28, h: 62 },
        { x: 68, y: 24, w: 22, h: 66 },
      ],
    },
  ],
  5: [
    { hidden: ['pattern', 'extra'], masks: [{ x: 38, y: 26, w: 52, h: 64 }] },
    {
      hidden: ['eyes', 'extra'],
      masks: [
        { x: 10, y: 27, w: 29, h: 63 },
        { x: 68, y: 20, w: 22, h: 70 },
      ],
    },
    {
      hidden: ['top', 'pattern'],
      masks: [
        { x: 10, y: 10, w: 59, h: 17 },
        { x: 38, y: 27, w: 31, h: 63 },
        { x: 10, y: 74, w: 28, h: 14 },
      ],
    },
    {
      hidden: ['top', 'eyes'],
      masks: [
        { x: 10, y: 10, w: 29, h: 80 },
        { x: 39, y: 10, w: 30, h: 23 },
        { x: 39, y: 74, w: 30, h: 16 },
      ],
    },
  ],
};

function figureKey(f: ClosureFigure): string {
  return `${f.theme}:${f.color}:${f.top}:${f.eyes}:${f.pattern}:${f.extra}`;
}

function pickDifferent<K extends Attr>(rng: Rng, attr: K, current: ClosureFigure[K]): ClosureFigure[K] {
  const choices = ATTR_VALUES[attr].filter((v) => v !== current);
  return pick(rng, choices);
}

function mutateAttrs(rng: Rng, base: ClosureFigure, attrs: readonly Attr[]): ClosureFigure {
  const next = { ...base };
  for (const attr of attrs) {
    if (attr === 'color') next.color = pickDifferent(rng, 'color', base.color);
    else if (attr === 'top') next.top = pickDifferent(rng, 'top', base.top);
    else if (attr === 'eyes') next.eyes = pickDifferent(rng, 'eyes', base.eyes);
    else if (attr === 'pattern') next.pattern = pickDifferent(rng, 'pattern', base.pattern);
    else next.extra = pickDifferent(rng, 'extra', base.extra);
  }
  return next;
}

function buildDistractors(
  rng: Rng,
  target: ClosureFigure,
  visibleSpatial: readonly SpatialAttr[],
  d: number,
): ClosureFigure[] {
  const distractors: ClosureFigure[] = [];
  const seen = new Set<string>([figureKey(target)]);
  const tryPush = (cand: ClosureFigure): boolean => {
    const k = figureKey(cand);
    if (seen.has(k) || distractors.length >= 3) return false;
    seen.add(k);
    distractors.push(cand);
    return true;
  };

  // Tüm zorluklarda tüm seçenekler uyaranla AYNI ana renkte; fark yalnızca görünür uzamsal özniteliklerde.
  const pushWithCount = (k: number) => {
    const effK = Math.min(k, visibleSpatial.length);
    for (let tries = 0; tries < 40; tries++) {
      if (tryPush(mutateAttrs(rng, target, sample(rng, visibleSpatial, effK)))) return;
    }
  };

  if (d <= 1) {
    // 3 görünür uzamsal öznitelikten 3, 3, 2 tanesini değiştir.
    pushWithCount(3);
    pushWithCount(3);
    pushWithCount(2);
  } else if (d === 2) {
    // 3 görünür uzamsal öznitelikten 3, 2, 2 tanesini değiştir.
    pushWithCount(3);
    pushWithCount(2);
    pushWithCount(2);
  } else if (d === 3) {
    // 2 görünür uzamsal öznitelikten 2, 2, 1 tanesini değiştir.
    pushWithCount(2);
    pushWithCount(2);
    const singleAttr = pick(rng, visibleSpatial);
    tryPush(mutateAttrs(rng, target, [singleAttr]));
  } else if (d === 4) {
    // 2 görünür uzamsal öznitelikten 1, 1, 2 tanesini değiştir.
    const [a0, a1] = shuffle(rng, visibleSpatial);
    tryPush(mutateAttrs(rng, target, [a0]));
    tryPush(mutateAttrs(rng, target, [a1]));
    pushWithCount(2);
  } else {
    // d === 5: tüm çeldiriciler tek bir görünür uzamsal öznitelikte farklılaşır.
    const [a0, a1] = shuffle(rng, visibleSpatial);
    tryPush(mutateAttrs(rng, target, [a0]));
    tryPush(mutateAttrs(rng, target, [a1]));
    const thirdAttrs = shuffle(rng, [a0, a1]);
    for (const attr of thirdAttrs) {
      for (const val of shuffle(rng, ATTR_VALUES[attr])) {
        if (distractors.length >= 3) break;
        if (val === target[attr]) continue;
        tryPush({ ...target, [attr]: val });
      }
    }
  }

  // Güvenli deterministik yedek (sabit RNG durumunda dahi ana rengi değiştirmeden tam 3 benzersiz çeldirici).
  for (const attr of visibleSpatial) {
    for (const val of ATTR_VALUES[attr]) {
      if (distractors.length >= 3) break;
      if (val === target[attr]) continue;
      tryPush({ ...target, [attr]: val });
    }
  }

  return distractors.slice(0, 3);
}

const HOLE_SIZE = 36;
const HOLE_POSITIONS: readonly [number, number][] = [
  [12, 12],
  [32, 12],
  [52, 12],
  [12, 32],
  [32, 32],
  [52, 32],
  [12, 52],
  [32, 52],
  [52, 52],
];

type CropOption = { picture: VectorPicture; crop: PictureCrop };

export function generateMissingPart(rng: Rng, d: number): Question {
  const targetPic = pick(rng, VECTOR_PICTURES);
  const scoredHoles = HOLE_POSITIONS.map(([x, y]) => {
    const crop: PictureCrop = { x, y, size: HOLE_SIZE };
    const samples = sampleCropGrid(targetPic, crop, 12, false);
    const fg = foregroundRatio(samples);
    return { crop, samples, fg };
  });
  const goodHoles = scoredHoles.filter((h) => h.fg >= 0.22);
  const chosenHole = pick(rng, goodHoles.length > 0 ? goodHoles : scoredHoles);

  const correct: CropOption = { picture: targetPic, crop: chosenHole.crop };
  const accepted: CropOption[] = [correct];
  const acceptedSamples: (readonly string[])[] = [chosenHole.samples];

  const tryAdd = (opt: CropOption, samples: readonly string[], minDiff: number): boolean => {
    if (accepted.length >= 4) return false;
    if (foregroundRatio(samples) < 0.2) return false;
    if (acceptedSamples.some((prev) => pixelDiffRatio(prev, samples) < minDiff)) return false;
    accepted.push(opt);
    acceptedSamples.push(samples);
    return true;
  };

  // Önce aynı resmin başka bölgelerinden (zorluk arttıkça daha çok) çeldirici dene.
  const samePicMax = d >= 3 ? 3 : 2;
  const otherSame = shuffle(
    rng,
    scoredHoles.filter((h) => h.crop.x !== chosenHole.crop.x || h.crop.y !== chosenHole.crop.y),
  );
  for (const h of otherSame) {
    if (accepted.length - 1 >= samePicMax) break;
    tryAdd({ picture: targetPic, crop: h.crop }, h.samples, 0.14);
  }

  // Kalan çeldiricileri renk benzerliği yüksek diğer resimlerden doldur.
  if (accepted.length < 4) {
    const otherPics = VECTOR_PICTURES.filter((p) => p.id !== targetPic.id)
      .map((p) => ({ p, sim: colorSimilarity(targetPic, p) }))
      .sort((a, b) => b.sim - a.sim)
      .map((x) => x.p);
    const orderedPics = [...shuffle(rng, otherPics.slice(0, 6)), ...otherPics.slice(6)];
    for (const pic of orderedPics) {
      if (accepted.length >= 4) break;
      for (const [x, y] of shuffle(rng, HOLE_POSITIONS)) {
        if (accepted.length >= 4) break;
        const crop: PictureCrop = { x, y, size: HOLE_SIZE };
        const s = sampleCropGrid(pic, crop, 12, false);
        if (tryAdd({ picture: pic, crop }, s, 0.14)) break;
      }
    }
  }

  // Deterministik yedek
  if (accepted.length < 4) {
    for (const pic of VECTOR_PICTURES) {
      if (accepted.length >= 4) break;
      for (const [x, y] of HOLE_POSITIONS) {
        if (accepted.length >= 4) break;
        const crop: PictureCrop = { x, y, size: HOLE_SIZE };
        const s = sampleCropGrid(pic, crop, 12, false);
        tryAdd({ picture: pic, crop }, s, 0.08);
      }
    }
  }

  return assemble(
    rng,
    'closure',
    d,
    PROMPT_MISSING_PART,
    { type: 'missingPart', picture: targetPic, hole: chosenHole.crop },
    correct,
    accepted.slice(1, 4),
    (opt) => ({ type: 'pictureCrop', picture: opt.picture, crop: opt.crop }),
    'missing-part',
  );
}

/** Kısmen beyaz maskeyle örtülü figür veya eksik bölüm (Görsel Tamamlama) sorusu üretir. */
export function generateClosure(rng: Rng, d: number): Question {
  const theme = pick(rng, THEMES);
  const target: ClosureFigure = {
    theme,
    color: pick(rng, COLORS),
    top: pick(rng, TOPS),
    eyes: pick(rng, EYES),
    pattern: pick(rng, PATTERNS),
    extra: pick(rng, EXTRAS),
  };

  const bank = theme === 'fish' ? FISH_MASKS : OWL_ROBOT_MASKS;
  const tpl = pick(rng, bank[d] ?? bank[3]);
  const hiddenSet = new Set<SpatialAttr>(tpl.hidden);
  const visibleSpatial = SPATIAL_ATTRS.filter((a) => !hiddenSet.has(a));
  const masks = tpl.masks.map((m) => ({ ...m }));

  const distractors = buildDistractors(rng, target, visibleSpatial, d);
  return assemble(
    rng,
    'closure',
    d,
    PROMPT_CLOSURE,
    { type: 'closure', figure: target, masks },
    target,
    distractors,
    (figure) => ({ type: 'closureFigure', figure }),
    'masked-figure',
  );
}
