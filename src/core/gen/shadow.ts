import { pick, sample, shuffle } from '../random';
import type {
  Choice,
  ColorKey,
  Question,
  Rng,
  ShadowDetail,
  ShadowFigure,
  ShadowPart,
  ShadowSilhouettePart,
  ShadowTheme,
  VectorPicture,
} from '../types';
import { pixelDiffRatio, sampleCropGrid, VECTOR_PICTURES } from './vectorPictures';

const COLORS: readonly ColorKey[] = ['red', 'blue', 'green', 'orange', 'purple'];
const COLOR_HEX: Record<ColorKey, string> = {
  red: '#D93829',
  blue: '#1B75BC',
  green: '#009E73',
  orange: '#F29F05',
  purple: '#8E3CC8',
};

const PROMPT_SHADOW = 'Bu gölge hangisinin?';
const PROMPT_SHADOW_MIRRORED = 'Bu gölge aynada ters dönmüş! Hangisinin gölgesi?';
const PROMPT_WHOSE_SHADOW = 'Bu gölge hangisine aittir?';
const PROMPT_SHADOW_GROUP = 'Bu grubun gölgesi hangisidir?';

const GRID_RES = 32;
const CELL_SIZE = 100 / GRID_RES;
const MIN_DIFF_CELLS = 4;

function pointInRoundedRect(
  px: number,
  py: number,
  x: number,
  y: number,
  w: number,
  h: number,
  rx = 0,
): boolean {
  if (px < x || px > x + w || py < y || py > y + h) return false;
  const r = Math.min(rx, w / 2, h / 2);
  if (r <= 0) return true;
  if (px < x + r && py < y + r) return (px - (x + r)) ** 2 + (py - (y + r)) ** 2 <= r * r;
  if (px > x + w - r && py < y + r) return (px - (x + w - r)) ** 2 + (py - (y + r)) ** 2 <= r * r;
  if (px < x + r && py > y + h - r) return (px - (x + r)) ** 2 + (py - (y + h - r)) ** 2 <= r * r;
  if (px > x + w - r && py > y + h - r) return (px - (x + w - r)) ** 2 + (py - (y + h - r)) ** 2 <= r * r;
  return true;
}

function pointInPolygon(px: number, py: number, pts: readonly [number, number][]): boolean {
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i];
    const [xj, yj] = pts[j];
    const intersect = yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

function pointInPart(px: number, py: number, part: ShadowSilhouettePart): boolean {
  if (part.kind === 'rect') return pointInRoundedRect(px, py, part.x, part.y, part.w, part.h, part.rx ?? 0);
  if (part.kind === 'circle') return (px - part.cx) ** 2 + (py - part.cy) ** 2 <= part.r * part.r;
  return pointInPolygon(px, py, part.points);
}

function partBounds(part: ShadowSilhouettePart): [number, number, number, number] {
  if (part.kind === 'rect') return [part.x, part.y, part.x + part.w, part.y + part.h];
  if (part.kind === 'circle') {
    return [part.cx - part.r, part.cy - part.r, part.cx + part.r, part.cy + part.r];
  }
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const [x, y] of part.points) {
    if (x < minX) minX = x;
    if (y < minY) minY = y;
    if (x > maxX) maxX = x;
    if (y > maxY) maxY = y;
  }
  return [minX, minY, maxX, maxY];
}

function silhouetteMask(parts: readonly ShadowSilhouettePart[], mirrorX = false): Uint32Array {
  const mask = new Uint32Array(GRID_RES);
  for (let k = 0; k < parts.length; k++) {
    const part = parts[k];
    const [bx0, by0, bx1, by1] = partBounds(part);
    const minX = mirrorX ? 100 - bx1 : bx0;
    const maxX = mirrorX ? 100 - bx0 : bx1;
    const c0 = Math.max(0, Math.floor(minX / CELL_SIZE));
    const c1 = Math.min(GRID_RES - 1, Math.ceil(maxX / CELL_SIZE));
    const r0 = Math.max(0, Math.floor(by0 / CELL_SIZE));
    const r1 = Math.min(GRID_RES - 1, Math.ceil(by1 / CELL_SIZE));
    for (let r = r0; r <= r1; r++) {
      const py = (r + 0.5) * CELL_SIZE + 0.0001;
      let row = mask[r];
      for (let c = c0; c <= c1; c++) {
        const bit = 1 << c;
        if (row & bit) continue;
        const rawX = (c + 0.5) * CELL_SIZE;
        const px = mirrorX ? 100 - rawX : rawX;
        if (pointInPart(px, py, part)) row |= bit;
      }
      mask[r] = row;
    }
  }
  return mask;
}

function popcount32(x: number): number {
  x = x - ((x >>> 1) & 0x55555555);
  x = (x & 0x33333333) + ((x >>> 2) & 0x33333333);
  return (((x + (x >>> 4)) & 0x0f0f0f0f) * 0x01010101) >>> 24;
}

function maskDiffCount(a: Uint32Array, b: Uint32Array): number {
  let diff = 0;
  for (let i = 0; i < GRID_RES; i++) diff += popcount32(a[i] ^ b[i]);
  return diff;
}

function mirrorPart(p: ShadowSilhouettePart): ShadowSilhouettePart {
  if (p.kind === 'rect') return { ...p, x: 100 - (p.x + p.w) };
  if (p.kind === 'circle') return { ...p, cx: 100 - p.cx };
  return { kind: 'polygon', points: p.points.map(([x, y]) => [100 - x, y]) };
}

function stripColors(parts: readonly ShadowPart[]): ShadowSilhouettePart[] {
  return parts.map((p) => {
    if (p.kind === 'rect') return { kind: 'rect', x: p.x, y: p.y, w: p.w, h: p.h, rx: p.rx };
    if (p.kind === 'circle') return { kind: 'circle', cx: p.cx, cy: p.cy, r: p.r };
    return { kind: 'polygon', points: p.points.map(([x, y]) => [x, y]) };
  });
}

type ThemePalette = [ColorKey, ColorKey, ColorKey];

// --- Robot şablonu -----------------------------------------------------------
type RobotConfig = {
  antenna: 'none' | 'centerTall' | 'centerShort' | 'twin' | 'leftOnly' | 'rightOnly' | 'crown';
  ears: 'none' | 'both' | 'tallBoth' | 'left' | 'right';
  leftArm: 'down' | 'out' | 'up' | 'short' | 'none';
  rightArm: 'down' | 'out' | 'up' | 'short' | 'none';
  feet: 'flat' | 'boots' | 'wheels' | 'leftBoot' | 'rightBoot';
};

const ROBOT_SLOTS: {
  [K in keyof RobotConfig]: { values: readonly RobotConfig[K][]; defaultVal: RobotConfig[K] };
} = {
  antenna: {
    values: ['none', 'centerTall', 'centerShort', 'twin', 'leftOnly', 'rightOnly', 'crown'],
    defaultVal: 'none',
  },
  ears: { values: ['none', 'both', 'tallBoth', 'left', 'right'], defaultVal: 'none' },
  leftArm: { values: ['down', 'out', 'up', 'short', 'none'], defaultVal: 'down' },
  rightArm: { values: ['down', 'out', 'up', 'short', 'none'], defaultVal: 'down' },
  feet: { values: ['flat', 'boots', 'wheels', 'leftBoot', 'rightBoot'], defaultVal: 'flat' },
};

const ROBOT_SUBTLE: Partial<Record<keyof RobotConfig, Partial<Record<string, readonly string[]>>>> = {
  antenna: {
    centerTall: ['centerShort', 'twin'],
    centerShort: ['centerTall', 'leftOnly', 'rightOnly'],
    twin: ['leftOnly', 'rightOnly', 'crown'],
    leftOnly: ['rightOnly', 'twin', 'centerShort'],
    rightOnly: ['leftOnly', 'twin', 'centerShort'],
    crown: ['twin', 'centerTall'],
    none: ['centerShort', 'leftOnly', 'rightOnly'],
  },
  ears: {
    both: ['tallBoth', 'left', 'right'],
    tallBoth: ['both', 'left', 'right'],
    left: ['right', 'both', 'none'],
    right: ['left', 'both', 'none'],
    none: ['left', 'right', 'both'],
  },
  leftArm: {
    down: ['short', 'out'],
    short: ['down', 'none'],
    out: ['down', 'up'],
    up: ['out', 'down'],
    none: ['short', 'down'],
  },
  rightArm: {
    down: ['short', 'out'],
    short: ['down', 'none'],
    out: ['down', 'up'],
    up: ['out', 'down'],
    none: ['short', 'down'],
  },
  feet: {
    boots: ['wheels', 'leftBoot', 'rightBoot'],
    wheels: ['boots', 'flat'],
    leftBoot: ['rightBoot', 'boots', 'flat'],
    rightBoot: ['leftBoot', 'boots', 'flat'],
    flat: ['leftBoot', 'rightBoot', 'boots'],
  },
};

function buildRobot(cfg: RobotConfig, [cMain, cHead, cAcc]: ThemePalette): ShadowFigure {
  const parts: ShadowPart[] = [
    { kind: 'rect', x: 30, y: 42, w: 40, h: 34, rx: 5, color: cMain },
    { kind: 'rect', x: 35, y: 22, w: 30, h: 20, rx: 4, color: cHead },
    { kind: 'rect', x: 35, y: 76, w: 10, h: 14, rx: 2, color: cMain },
    { kind: 'rect', x: 55, y: 76, w: 10, h: 14, rx: 2, color: cMain },
  ];

  if (cfg.antenna === 'centerTall') {
    parts.push({ kind: 'rect', x: 48, y: 8, w: 4, h: 14, color: cAcc });
    parts.push({ kind: 'circle', cx: 50, cy: 7, r: 4.5, color: cAcc });
  } else if (cfg.antenna === 'centerShort') {
    parts.push({ kind: 'rect', x: 48, y: 14, w: 4, h: 8, color: cAcc });
    parts.push({ kind: 'circle', cx: 50, cy: 13, r: 3.5, color: cAcc });
  } else if (cfg.antenna === 'twin') {
    parts.push({ kind: 'rect', x: 40, y: 10, w: 3.5, h: 12, color: cAcc });
    parts.push({ kind: 'circle', cx: 41.75, cy: 9, r: 3.5, color: cAcc });
    parts.push({ kind: 'rect', x: 56.5, y: 10, w: 3.5, h: 12, color: cAcc });
    parts.push({ kind: 'circle', cx: 58.25, cy: 9, r: 3.5, color: cAcc });
  } else if (cfg.antenna === 'leftOnly') {
    parts.push({ kind: 'rect', x: 40, y: 10, w: 4, h: 12, color: cAcc });
    parts.push({ kind: 'circle', cx: 42, cy: 9, r: 4, color: cAcc });
  } else if (cfg.antenna === 'rightOnly') {
    parts.push({ kind: 'rect', x: 56, y: 10, w: 4, h: 12, color: cAcc });
    parts.push({ kind: 'circle', cx: 58, cy: 9, r: 4, color: cAcc });
  } else if (cfg.antenna === 'crown') {
    parts.push({
      kind: 'polygon',
      points: [
        [38, 22],
        [43, 11],
        [50, 18],
        [57, 11],
        [62, 22],
      ],
      color: cAcc,
    });
  }

  if (cfg.ears === 'both' || cfg.ears === 'left') {
    parts.push({ kind: 'rect', x: 27, y: 27, w: 8, h: 10, rx: 2, color: cAcc });
  }
  if (cfg.ears === 'both' || cfg.ears === 'right') {
    parts.push({ kind: 'rect', x: 65, y: 27, w: 8, h: 10, rx: 2, color: cAcc });
  }
  if (cfg.ears === 'tallBoth') {
    parts.push({ kind: 'rect', x: 27, y: 22, w: 8, h: 16, rx: 2, color: cAcc });
    parts.push({ kind: 'rect', x: 65, y: 22, w: 8, h: 16, rx: 2, color: cAcc });
  }

  if (cfg.leftArm === 'down') {
    parts.push({ kind: 'rect', x: 19, y: 44, w: 11, h: 24, rx: 3, color: cHead });
  } else if (cfg.leftArm === 'out') {
    parts.push({ kind: 'rect', x: 10, y: 45, w: 20, h: 9, rx: 3, color: cHead });
  } else if (cfg.leftArm === 'up') {
    parts.push({ kind: 'rect', x: 22, y: 44, w: 8, h: 8, rx: 2, color: cHead });
    parts.push({ kind: 'rect', x: 16, y: 26, w: 10, h: 25, rx: 3, color: cHead });
  } else if (cfg.leftArm === 'short') {
    parts.push({ kind: 'rect', x: 22, y: 44, w: 8, h: 13, rx: 3, color: cHead });
  }

  if (cfg.rightArm === 'down') {
    parts.push({ kind: 'rect', x: 70, y: 44, w: 11, h: 24, rx: 3, color: cHead });
  } else if (cfg.rightArm === 'out') {
    parts.push({ kind: 'rect', x: 70, y: 45, w: 20, h: 9, rx: 3, color: cHead });
  } else if (cfg.rightArm === 'up') {
    parts.push({ kind: 'rect', x: 70, y: 44, w: 8, h: 8, rx: 2, color: cHead });
    parts.push({ kind: 'rect', x: 74, y: 26, w: 10, h: 25, rx: 3, color: cHead });
  } else if (cfg.rightArm === 'short') {
    parts.push({ kind: 'rect', x: 70, y: 44, w: 8, h: 13, rx: 3, color: cHead });
  }

  if (cfg.feet === 'boots' || cfg.feet === 'leftBoot') {
    parts.push({ kind: 'rect', x: 29, y: 86, w: 16, h: 8, rx: 3, color: cAcc });
  }
  if (cfg.feet === 'boots' || cfg.feet === 'rightBoot') {
    parts.push({ kind: 'rect', x: 55, y: 86, w: 16, h: 8, rx: 3, color: cAcc });
  }
  if (cfg.feet === 'wheels') {
    parts.push({ kind: 'circle', cx: 40, cy: 90, r: 6.5, color: cAcc });
    parts.push({ kind: 'circle', cx: 60, cy: 90, r: 6.5, color: cAcc });
  }

  const details: ShadowDetail[] = [
    { kind: 'circle', cx: 43, cy: 31, r: 3, fill: '#FFFFFF' },
    { kind: 'circle', cx: 57, cy: 31, r: 3, fill: '#FFFFFF' },
    { kind: 'rect', x: 44, y: 37, w: 12, h: 2.2, rx: 1, fill: '#FFFFFF' },
    { kind: 'rect', x: 40, y: 50, w: 20, h: 14, rx: 3, fill: COLOR_HEX[cAcc] },
  ];

  return { theme: 'robot', parts, details };
}

// --- Ev şablonu --------------------------------------------------------------
type HouseConfig = {
  roof: 'pointed' | 'tall' | 'flat' | 'trapezoid';
  chimney: 'none' | 'leftTall' | 'leftShort' | 'rightTall' | 'rightShort';
  leftSide: 'none' | 'garage' | 'tree' | 'pine' | 'fence';
  rightSide: 'none' | 'garage' | 'tree' | 'pine' | 'fence';
  base: 'none' | 'steps' | 'wideBase' | 'leftStep' | 'rightStep';
  dormer: 'none' | 'box' | 'flag';
};

const HOUSE_SLOTS: {
  [K in keyof HouseConfig]: { values: readonly HouseConfig[K][]; defaultVal: HouseConfig[K] };
} = {
  roof: { values: ['pointed', 'tall', 'flat', 'trapezoid'], defaultVal: 'pointed' },
  chimney: { values: ['none', 'leftTall', 'leftShort', 'rightTall', 'rightShort'], defaultVal: 'none' },
  leftSide: { values: ['none', 'garage', 'tree', 'pine', 'fence'], defaultVal: 'none' },
  rightSide: { values: ['none', 'garage', 'tree', 'pine', 'fence'], defaultVal: 'none' },
  base: { values: ['none', 'steps', 'wideBase', 'leftStep', 'rightStep'], defaultVal: 'none' },
  dormer: { values: ['none', 'box', 'flag'], defaultVal: 'none' },
};

const HOUSE_SUBTLE: Partial<Record<keyof HouseConfig, Partial<Record<string, readonly string[]>>>> = {
  roof: {
    pointed: ['tall', 'trapezoid'],
    tall: ['pointed', 'trapezoid'],
    flat: ['trapezoid', 'pointed'],
    trapezoid: ['pointed', 'tall', 'flat'],
  },
  chimney: {
    leftTall: ['leftShort', 'rightTall'],
    leftShort: ['leftTall', 'rightShort', 'none'],
    rightTall: ['rightShort', 'leftTall'],
    rightShort: ['rightTall', 'leftShort', 'none'],
    none: ['leftShort', 'rightShort'],
  },
  leftSide: {
    tree: ['pine', 'garage'],
    pine: ['tree', 'garage'],
    garage: ['fence', 'pine'],
    fence: ['garage', 'none'],
    none: ['fence', 'garage'],
  },
  rightSide: {
    tree: ['pine', 'garage'],
    pine: ['tree', 'garage'],
    garage: ['fence', 'pine'],
    fence: ['garage', 'none'],
    none: ['fence', 'garage'],
  },
  base: {
    steps: ['wideBase', 'leftStep', 'rightStep'],
    wideBase: ['steps', 'leftStep', 'rightStep'],
    leftStep: ['rightStep', 'steps', 'none'],
    rightStep: ['leftStep', 'steps', 'none'],
    none: ['leftStep', 'rightStep', 'steps'],
  },
  dormer: {
    none: ['box', 'flag'],
    box: ['none', 'flag'],
    flag: ['none', 'box'],
  },
};

function pushHouseSide(
  parts: ShadowPart[],
  side: HouseConfig['leftSide'],
  isLeft: boolean,
  cWall: ColorKey,
  cAcc: ColorKey,
) {
  if (side === 'none') return;
  if (side === 'garage') {
    parts.push({ kind: 'rect', x: isLeft ? 6 : 76, y: 58, w: 18, h: 28, rx: 2, color: cWall });
  } else if (side === 'tree') {
    parts.push({ kind: 'rect', x: isLeft ? 12 : 83, y: 68, w: 5, h: 18, color: cAcc });
    parts.push({ kind: 'circle', cx: isLeft ? 14.5 : 85.5, cy: 60, r: 10, color: cAcc });
  } else if (side === 'pine') {
    const cx = isLeft ? 14.5 : 85.5;
    parts.push({ kind: 'rect', x: isLeft ? 12 : 83, y: 74, w: 5, h: 12, color: cAcc });
    parts.push({
      kind: 'polygon',
      points: [
        [cx - 9.5, 74],
        [cx, 48],
        [cx + 9.5, 74],
      ],
      color: cAcc,
    });
  } else if (side === 'fence') {
    const x0 = isLeft ? 5 : 76;
    parts.push({ kind: 'rect', x: x0, y: 68, w: 19, h: 4, color: cAcc });
    parts.push({ kind: 'rect', x: isLeft ? 7 : 81, y: 62, w: 4, h: 24, rx: 1, color: cAcc });
    parts.push({ kind: 'rect', x: isLeft ? 15 : 89, y: 62, w: 4, h: 24, rx: 1, color: cAcc });
  }
}

function buildHouse(cfg: HouseConfig, [cWall, cRoof, cAcc]: ThemePalette): ShadowFigure {
  const parts: ShadowPart[] = [{ kind: 'rect', x: 24, y: 46, w: 52, h: 40, rx: 2, color: cWall }];

  if (cfg.chimney === 'leftTall') parts.push({ kind: 'rect', x: 26, y: 8, w: 8, h: 35, rx: 1.5, color: cAcc });
  else if (cfg.chimney === 'leftShort') parts.push({ kind: 'rect', x: 26, y: 19, w: 8, h: 24, rx: 1.5, color: cAcc });
  else if (cfg.chimney === 'rightTall') parts.push({ kind: 'rect', x: 66, y: 8, w: 8, h: 35, rx: 1.5, color: cAcc });
  else if (cfg.chimney === 'rightShort')
    parts.push({ kind: 'rect', x: 66, y: 19, w: 8, h: 24, rx: 1.5, color: cAcc });

  if (cfg.roof === 'pointed') {
    parts.push({
      kind: 'polygon',
      points: [
        [18, 46],
        [50, 20],
        [82, 46],
      ],
      color: cRoof,
    });
  } else if (cfg.roof === 'tall') {
    parts.push({
      kind: 'polygon',
      points: [
        [20, 46],
        [50, 12],
        [80, 46],
      ],
      color: cRoof,
    });
  } else if (cfg.roof === 'flat') {
    parts.push({ kind: 'rect', x: 18, y: 36, w: 64, h: 10, rx: 2, color: cRoof });
  } else {
    parts.push({
      kind: 'polygon',
      points: [
        [18, 46],
        [30, 26],
        [70, 26],
        [82, 46],
      ],
      color: cRoof,
    });
  }

  const roofTopY =
    cfg.roof === 'tall' ? 12 : cfg.roof === 'pointed' ? 20 : cfg.roof === 'trapezoid' ? 26 : 36;
  if (cfg.dormer === 'box') {
    parts.push({ kind: 'rect', x: 42, y: roofTopY - 7, w: 16, h: 14, rx: 2, color: cWall });
  } else if (cfg.dormer === 'flag') {
    parts.push({ kind: 'rect', x: 48, y: roofTopY - 10, w: 4, h: 13, color: cAcc });
    parts.push({
      kind: 'polygon',
      points: [
        [52, roofTopY - 10],
        [64, roofTopY - 6],
        [52, roofTopY - 2],
      ],
      color: cAcc,
    });
  }

  pushHouseSide(parts, cfg.leftSide, true, cWall, cAcc);
  pushHouseSide(parts, cfg.rightSide, false, cWall, cAcc);

  if (cfg.base === 'steps') parts.push({ kind: 'rect', x: 36, y: 86, w: 28, h: 7, rx: 1.5, color: cRoof });
  else if (cfg.base === 'wideBase') parts.push({ kind: 'rect', x: 20, y: 86, w: 60, h: 7, rx: 1.5, color: cRoof });
  else if (cfg.base === 'leftStep') parts.push({ kind: 'rect', x: 24, y: 86, w: 22, h: 7, rx: 1.5, color: cRoof });
  else if (cfg.base === 'rightStep') parts.push({ kind: 'rect', x: 54, y: 86, w: 22, h: 7, rx: 1.5, color: cRoof });

  const details: ShadowDetail[] = [
    { kind: 'rect', x: 44, y: 62, w: 12, h: 24, rx: 2, fill: '#FFFFFF' },
    { kind: 'rect', x: 30, y: 54, w: 10, h: 10, rx: 1.5, fill: '#DFF4F6' },
    { kind: 'rect', x: 60, y: 54, w: 10, h: 10, rx: 1.5, fill: '#DFF4F6' },
  ];
  if (cfg.dormer === 'box') {
    details.push({ kind: 'rect', x: 46, y: roofTopY - 4, w: 8, h: 7, rx: 1, fill: '#DFF4F6' });
  }

  return { theme: 'house', parts, details };
}

// --- Araç şablonu ------------------------------------------------------------
type VehicleConfig = {
  wheels: 'twoSmall' | 'twoBig' | 'three' | 'bigBack';
  cargo: 'empty' | 'box' | 'lowBox' | 'tank' | 'ramp' | 'crane';
  cabTop: 'none' | 'beacon' | 'tallLight' | 'rack' | 'scoop';
  front: 'none' | 'bumper' | 'plow' | 'nose';
  rear: 'none' | 'exhaust' | 'shortPipe' | 'spoiler';
};

const VEHICLE_SLOTS: {
  [K in keyof VehicleConfig]: { values: readonly VehicleConfig[K][]; defaultVal: VehicleConfig[K] };
} = {
  wheels: { values: ['twoSmall', 'twoBig', 'three', 'bigBack'], defaultVal: 'twoSmall' },
  cargo: { values: ['empty', 'box', 'lowBox', 'tank', 'ramp', 'crane'], defaultVal: 'empty' },
  cabTop: { values: ['none', 'beacon', 'tallLight', 'rack', 'scoop'], defaultVal: 'none' },
  front: { values: ['none', 'bumper', 'plow', 'nose'], defaultVal: 'none' },
  rear: { values: ['none', 'exhaust', 'shortPipe', 'spoiler'], defaultVal: 'none' },
};

const VEHICLE_SUBTLE: Partial<Record<keyof VehicleConfig, Partial<Record<string, readonly string[]>>>> = {
  wheels: {
    twoSmall: ['three', 'twoBig'],
    twoBig: ['bigBack', 'twoSmall'],
    three: ['twoSmall', 'bigBack'],
    bigBack: ['twoBig', 'three'],
  },
  cargo: {
    box: ['lowBox', 'tank'],
    lowBox: ['box', 'ramp'],
    tank: ['box', 'lowBox'],
    ramp: ['lowBox', 'crane'],
    crane: ['ramp', 'box'],
    empty: ['lowBox', 'ramp'],
  },
  cabTop: {
    beacon: ['tallLight', 'rack'],
    tallLight: ['beacon', 'scoop'],
    rack: ['beacon', 'none'],
    scoop: ['tallLight', 'rack'],
    none: ['beacon', 'rack'],
  },
  front: {
    bumper: ['plow', 'none'],
    plow: ['bumper', 'nose'],
    nose: ['plow', 'bumper'],
    none: ['bumper', 'plow'],
  },
  rear: {
    exhaust: ['shortPipe', 'spoiler'],
    shortPipe: ['exhaust', 'none'],
    spoiler: ['shortPipe', 'exhaust'],
    none: ['shortPipe', 'spoiler'],
  },
};

function buildVehicle(cfg: VehicleConfig, [cBody, cCab, cAcc]: ThemePalette): ShadowFigure {
  const parts: ShadowPart[] = [
    { kind: 'rect', x: 18, y: 52, w: 64, h: 22, rx: 4, color: cBody },
    { kind: 'rect', x: 56, y: 32, w: 24, h: 22, rx: 4, color: cCab },
  ];

  if (cfg.cargo === 'box') {
    parts.push({ kind: 'rect', x: 18, y: 28, w: 36, h: 24, rx: 3, color: cAcc });
  } else if (cfg.cargo === 'lowBox') {
    parts.push({ kind: 'rect', x: 18, y: 39, w: 36, h: 13, rx: 2, color: cAcc });
  } else if (cfg.cargo === 'tank') {
    parts.push({ kind: 'rect', x: 18, y: 33, w: 36, h: 19, rx: 9, color: cAcc });
  } else if (cfg.cargo === 'ramp') {
    parts.push({
      kind: 'polygon',
      points: [
        [18, 52],
        [54, 30],
        [54, 52],
      ],
      color: cAcc,
    });
  } else if (cfg.cargo === 'crane') {
    parts.push({ kind: 'rect', x: 20, y: 42, w: 18, h: 10, rx: 2, color: cAcc });
    parts.push({
      kind: 'polygon',
      points: [
        [26, 42],
        [44, 18],
        [52, 22],
        [35, 44],
      ],
      color: cAcc,
    });
  }

  if (cfg.cabTop === 'beacon') {
    parts.push({ kind: 'rect', x: 63, y: 25, w: 10, h: 7, rx: 3, color: cAcc });
  } else if (cfg.cabTop === 'tallLight') {
    parts.push({ kind: 'rect', x: 64, y: 17, w: 8, h: 15, rx: 3, color: cAcc });
  } else if (cfg.cabTop === 'rack') {
    parts.push({ kind: 'rect', x: 56, y: 27, w: 24, h: 5, rx: 2, color: cAcc });
  } else if (cfg.cabTop === 'scoop') {
    parts.push({
      kind: 'polygon',
      points: [
        [58, 32],
        [66, 20],
        [78, 20],
        [74, 32],
      ],
      color: cAcc,
    });
  }

  if (cfg.front === 'bumper') {
    parts.push({ kind: 'rect', x: 82, y: 59, w: 9, h: 12, rx: 3, color: cAcc });
  } else if (cfg.front === 'plow') {
    parts.push({
      kind: 'polygon',
      points: [
        [82, 52],
        [95, 72],
        [82, 74],
      ],
      color: cAcc,
    });
  } else if (cfg.front === 'nose') {
    parts.push({ kind: 'rect', x: 80, y: 44, w: 12, h: 24, rx: 4, color: cCab });
  }

  if (cfg.rear === 'exhaust') {
    parts.push({ kind: 'rect', x: 11, y: 24, w: 7, h: 30, rx: 2, color: cAcc });
  } else if (cfg.rear === 'shortPipe') {
    parts.push({ kind: 'rect', x: 11, y: 37, w: 7, h: 17, rx: 2, color: cAcc });
  } else if (cfg.rear === 'spoiler') {
    parts.push({
      kind: 'polygon',
      points: [
        [8, 42],
        [18, 48],
        [18, 56],
        [11, 56],
      ],
      color: cAcc,
    });
  }

  if (cfg.wheels === 'twoSmall') {
    parts.push({ kind: 'circle', cx: 31, cy: 78, r: 9, color: cCab });
    parts.push({ kind: 'circle', cx: 67, cy: 78, r: 9, color: cCab });
  } else if (cfg.wheels === 'twoBig') {
    parts.push({ kind: 'circle', cx: 31, cy: 79, r: 12.5, color: cCab });
    parts.push({ kind: 'circle', cx: 67, cy: 79, r: 12.5, color: cCab });
  } else if (cfg.wheels === 'three') {
    parts.push({ kind: 'circle', cx: 26, cy: 78, r: 8.5, color: cCab });
    parts.push({ kind: 'circle', cx: 47, cy: 78, r: 8.5, color: cCab });
    parts.push({ kind: 'circle', cx: 69, cy: 78, r: 8.5, color: cCab });
  } else {
    parts.push({ kind: 'circle', cx: 32, cy: 77, r: 13, color: cCab });
    parts.push({ kind: 'circle', cx: 68, cy: 80, r: 8.5, color: cCab });
  }

  const details: ShadowDetail[] = [
    { kind: 'rect', x: 62, y: 37, w: 13, h: 11, rx: 2, fill: '#DFF4F6' },
    { kind: 'circle', cx: 77, cy: 62, r: 3, fill: '#FEF1D8' },
    { kind: 'rect', x: 24, y: 60, w: 32, h: 5, rx: 2, fill: '#FFFFFF' },
  ];

  return { theme: 'vehicle', parts, details };
}

type ThemeSpec<C extends Record<string, string>> = {
  slots: { [K in keyof C]: { values: readonly C[K][]; defaultVal: C[K] } };
  subtle: Partial<Record<keyof C, Partial<Record<string, readonly string[]>>>>;
  /** d5'te ana silüet korunurken yalnızca bu ince ayrıntı yuvaları değiştirilir. */
  d5DetailSlots?: readonly (keyof C)[];
  build: (cfg: C, palette: ThemePalette) => ShadowFigure;
  asymmetricFallback: C;
};

const THEME_SPECS: {
  robot: ThemeSpec<RobotConfig>;
  house: ThemeSpec<HouseConfig>;
  vehicle: ThemeSpec<VehicleConfig>;
} = {
  robot: {
    slots: ROBOT_SLOTS,
    subtle: ROBOT_SUBTLE,
    build: buildRobot,
    asymmetricFallback: {
      antenna: 'leftOnly',
      ears: 'right',
      leftArm: 'up',
      rightArm: 'down',
      feet: 'leftBoot',
    },
  },
  house: {
    slots: HOUSE_SLOTS,
    subtle: HOUSE_SUBTLE,
    d5DetailSlots: ['chimney', 'base', 'dormer'],
    build: buildHouse,
    asymmetricFallback: {
      roof: 'pointed',
      chimney: 'leftTall',
      leftSide: 'tree',
      rightSide: 'garage',
      base: 'leftStep',
      dormer: 'box',
    },
  },
  vehicle: {
    slots: VEHICLE_SLOTS,
    subtle: VEHICLE_SUBTLE,
    build: buildVehicle,
    asymmetricFallback: {
      wheels: 'bigBack',
      cargo: 'crane',
      cabTop: 'beacon',
      front: 'plow',
      rear: 'exhaust',
    },
  },
};

function makeConfig<C extends Record<string, string>>(
  rng: Rng,
  spec: ThemeSpec<C>,
  d: number,
  requireAsymmetric: boolean,
): C {
  const keys = Object.keys(spec.slots) as (keyof C)[];
  const activeCount = d <= 1 ? 2 : d === 2 ? 3 : d === 3 ? (rng() < 0.5 ? 3 : 4) : rng() < 0.5 ? 4 : 5;
  const palette: ThemePalette = ['red', 'blue', 'green'];

  for (let tries = 0; tries < 200; tries++) {
    const chosen = new Set(sample(rng, keys, Math.min(activeCount, keys.length)));
    const cfg = {} as C;
    for (const k of keys) {
      const slot = spec.slots[k];
      if (chosen.has(k)) {
        const nonDefaults = slot.values.filter((v) => v !== slot.defaultVal);
        cfg[k] = nonDefaults.length > 0 && rng() < 0.85 ? pick(rng, nonDefaults) : pick(rng, slot.values);
      } else {
        cfg[k] = slot.defaultVal;
      }
    }
    if (!requireAsymmetric) return cfg;
    const fig = spec.build(cfg, palette);
    const m0 = silhouetteMask(stripColors(fig.parts), false);
    const m1 = silhouetteMask(stripColors(fig.parts), true);
    if (maskDiffCount(m0, m1) >= MIN_DIFF_CELLS) return cfg;
  }

  return { ...spec.asymmetricFallback };
}

function generateForTheme<C extends Record<string, string>>(
  rng: Rng,
  theme: ShadowTheme,
  spec: ThemeSpec<C>,
  d: number,
): Question {
  const mirrored = d >= 5 && rng() < 0.65;
  const targetCfg = makeConfig(rng, spec, d, mirrored);

  const palettes: ThemePalette[] = Array.from({ length: 4 }, () => {
    const [a, b, c] = sample(rng, COLORS, 3);
    return [a, b, c];
  });

  const targetFig = spec.build(targetCfg, palettes[0]);
  const targetMask = silhouetteMask(stripColors(targetFig.parts), false);

  const keys = Object.keys(spec.slots) as (keyof C)[];
  const candidateKeys = d >= 5 && spec.d5DetailSlots?.length ? spec.d5DetailSlots : keys;
  const subtleCands: C[] = [];
  const otherCands: C[] = [];

  for (const k of candidateKeys) {
    const curVal = targetCfg[k];
    const subtleVals = new Set(spec.subtle[k]?.[curVal] ?? []);
    for (const val of spec.slots[k].values) {
      if (val === curVal) continue;
      const cand = { ...targetCfg, [k]: val };
      if (subtleVals.has(val)) subtleCands.push(cand);
      else otherCands.push(cand);
    }
  }

  const ordered =
    d >= 4
      ? [...shuffle(rng, subtleCands), ...shuffle(rng, otherCands)]
      : d <= 2
        ? [...shuffle(rng, otherCands), ...shuffle(rng, subtleCands)]
        : shuffle(rng, [...subtleCands, ...otherCands]);

  const acceptedMasks: Uint32Array[] = [targetMask];
  const distractors: ShadowFigure[] = [];

  for (const cand of ordered) {
    if (distractors.length >= 3) break;
    const fig = spec.build(cand, palettes[distractors.length + 1]);
    const mask = silhouetteMask(stripColors(fig.parts), false);
    if (acceptedMasks.every((prev) => maskDiffCount(prev, mask) >= MIN_DIFF_CELLS)) {
      acceptedMasks.push(mask);
      distractors.push(fig);
    }
  }

  if (distractors.length < 3) {
    for (const k of keys) {
      for (const val of spec.slots[k].values) {
        if (distractors.length >= 3) break;
        const cand = { ...targetCfg, [k]: val };
        const fig = spec.build(cand, palettes[distractors.length + 1]);
        const mask = silhouetteMask(stripColors(fig.parts), false);
        if (acceptedMasks.every((prev) => maskDiffCount(prev, mask) >= MIN_DIFF_CELLS)) {
          acceptedMasks.push(mask);
          distractors.push(fig);
        }
      }
    }
  }

  const rawParts = stripColors(targetFig.parts);
  const stimParts = mirrored ? rawParts.map(mirrorPart) : rawParts;
  const options = shuffle(rng, [targetFig, ...distractors]);

  return {
    id: `shadow-${theme}-${d}-${Math.floor(rng() * 1e9)}`,
    skill: 'shadow',
    difficulty: d,
    prompt: mirrored ? PROMPT_SHADOW_MIRRORED : PROMPT_SHADOW,
    stimulus: mirrored ? { type: 'shadow', parts: stimParts, mirrored: true } : { type: 'shadow', parts: stimParts },
    options: options.map((figure) => ({ type: 'shadowFigure', figure })),
    answerIndex: options.indexOf(targetFig),
    variant: mirrored ? 'mirrored' : 'direct',
  };
}

const THEMES: readonly ShadowTheme[] = ['robot', 'house', 'vehicle'];
const FULL_CROP = { x: 0, y: 0, size: 100 };

function pickDistinctSilhouettes(rng: Rng, count: number): VectorPicture[] {
  const pool = shuffle(rng, VECTOR_PICTURES);
  const picked: VectorPicture[] = [];
  const masks: (readonly string[])[] = [];
  for (const minDiff of [0.16, 0.12]) {
    for (const pic of pool) {
      if (picked.length >= count) break;
      if (picked.some((p) => p.id === pic.id)) continue;
      const m = sampleCropGrid(pic, FULL_CROP, 24, true);
      if (masks.every((prev) => pixelDiffRatio(prev, m) >= minDiff)) {
        picked.push(pic);
        masks.push(m);
      }
    }
    if (picked.length >= count) break;
  }
  return picked.slice(0, count);
}

export function generateWhoseShadow(rng: Rng, d: number): Question {
  const chosen = pickDistinctSilhouettes(rng, 4);
  const target = chosen[0];
  const options = shuffle(rng, chosen);
  return {
    id: `shadow-whose-${d}-${Math.floor(rng() * 1e9)}`,
    skill: 'shadow',
    difficulty: d,
    prompt: PROMPT_WHOSE_SHADOW,
    stimulus: { type: 'vectorShadow', picture: target },
    options: options.map((picture): Choice => ({ type: 'vectorPicture', picture })),
    answerIndex: options.indexOf(target),
    variant: 'whose-shadow',
  };
}

export function generateShadowGroup(rng: Rng, d: number): Question {
  const [p0, p1, p2, p3] = pickDistinctSilhouettes(rng, 4);
  const target: [VectorPicture, VectorPicture, VectorPicture] = [p0, p1, p2];

  const swaps: [VectorPicture, VectorPicture, VectorPicture][] = [
    [p1, p0, p2],
    [p0, p2, p1],
    [p2, p1, p0],
    [p1, p2, p0],
    [p2, p0, p1],
  ];
  const replacements: [VectorPicture, VectorPicture, VectorPicture][] = [
    [p3, p1, p2],
    [p0, p3, p2],
    [p0, p1, p3],
  ];

  const pickedSwaps = sample(rng, swaps, d >= 3 ? 2 : 1);
  const pickedReps = sample(rng, replacements, d >= 3 ? 1 : 2);
  const distractors = [...pickedSwaps, ...pickedReps];
  const options = shuffle(rng, [target, ...distractors]);

  return {
    id: `shadow-group-${d}-${Math.floor(rng() * 1e9)}`,
    skill: 'shadow',
    difficulty: d,
    prompt: PROMPT_SHADOW_GROUP,
    stimulus: { type: 'vectorShadowGroup', pictures: target },
    options: options.map((pictures): Choice => ({ type: 'vectorShadowGroup', pictures })),
    answerIndex: options.indexOf(target),
    variant: 'group',
  };
}

export function generateShadow(rng: Rng, d: number): Question {
  const theme = pick(rng, THEMES);
  if (theme === 'robot') return generateForTheme(rng, 'robot', THEME_SPECS.robot, d);
  if (theme === 'house') return generateForTheme(rng, 'house', THEME_SPECS.house, d);
  return generateForTheme(rng, 'vehicle', THEME_SPECS.vehicle, d);
}
