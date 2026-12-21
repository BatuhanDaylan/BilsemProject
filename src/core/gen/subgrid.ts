import { assemble } from '../generators';
import { pick, sample, shuffle } from '../random';
import type {
  ColorKey,
  Figure,
  Question,
  Rng,
  ShapeKind,
  SubgridCell,
  SubgridColor,
  SubgridPatch,
  SubgridSymbol,
} from '../types';

const PROMPT = 'Hangi parça büyük resimde YOK?';

const SUBGRID_COLORS: readonly SubgridColor[] = ['red', 'blue', 'green', 'orange', 'purple', 'pink', 'navy', 'brown'];
const SUBGRID_SYMBOLS: readonly SubgridSymbol[] = ['dot', 'triangle', 'diamond', 'star4', 'star5'];

type DifficultyConfig = {
  size: number;
  colorCount: number;
  symbolCount: number;
  symbolProb: number;
  symbolOnly: boolean;
};

const DIFFICULTY_CONFIG: Record<number, DifficultyConfig> = {
  1: { size: 3, colorCount: 4, symbolCount: 0, symbolProb: 0, symbolOnly: false },
  2: { size: 4, colorCount: 5, symbolCount: 0, symbolProb: 0, symbolOnly: false },
  3: { size: 4, colorCount: 5, symbolCount: 3, symbolProb: 0.42, symbolOnly: false },
  4: { size: 5, colorCount: 6, symbolCount: 4, symbolProb: 0.5, symbolOnly: true },
  5: { size: 6, colorCount: 8, symbolCount: 5, symbolProb: 0.55, symbolOnly: true },
};

const makeCell = (color: SubgridColor, symbol?: SubgridSymbol): SubgridCell =>
  symbol !== undefined ? { color, symbol } : { color };

const cellKey = (c: SubgridCell) => `${c.color}:${c.symbol ?? ''}`;
const patchKey = (p: SubgridPatch) => p.map(cellKey).join('|');

function clonePatch(p: SubgridPatch): SubgridPatch {
  return [
    makeCell(p[0].color, p[0].symbol),
    makeCell(p[1].color, p[1].symbol),
    makeCell(p[2].color, p[2].symbol),
    makeCell(p[3].color, p[3].symbol),
  ];
}

function allWindows(size: number, cells: SubgridCell[]): SubgridPatch[] {
  const out: SubgridPatch[] = [];
  for (let r = 0; r <= size - 2; r++) {
    for (let c = 0; c <= size - 2; c++) {
      out.push([
        cells[r * size + c],
        cells[r * size + c + 1],
        cells[(r + 1) * size + c],
        cells[(r + 1) * size + c + 1],
      ]);
    }
  }
  return out;
}

function mutatePatch(
  rng: Rng,
  base: SubgridPatch,
  palette: readonly SubgridColor[],
  symbols: readonly SubgridSymbol[],
  cfg: DifficultyConfig,
  windowKeys: ReadonlySet<string>,
  d: number,
): SubgridPatch | null {
  const replaceAndSwap: SubgridPatch[] = [];
  const addOrRemove: SubgridPatch[] = [];
  const colorMutations: SubgridPatch[] = [];

  if (symbols.length > 0) {
    // 1. Sembolü olan hücrede farklı bir sembole değiştir.
    for (let i = 0; i < 4; i++) {
      if (base[i].symbol === undefined) continue;
      for (const s of symbols) {
        if (s === base[i].symbol) continue;
        const cand = clonePatch(base);
        cand[i] = makeCell(cand[i].color, s);
        if (!windowKeys.has(patchKey(cand))) replaceAndSwap.push(cand);
      }
    }
    // 2. İki hücrenin sembollerini yer değiştir (boşa taşıma dahil).
    for (let i = 0; i < 4; i++) {
      for (let j = i + 1; j < 4; j++) {
        if ((base[i].symbol ?? '') === (base[j].symbol ?? '')) continue;
        const cand = clonePatch(base);
        cand[i] = makeCell(base[i].color, base[j].symbol);
        cand[j] = makeCell(base[j].color, base[i].symbol);
        if (!windowKeys.has(patchKey(cand))) replaceAndSwap.push(cand);
      }
    }
    // 3. Boş hücreye sembol ekle veya dolu hücreden sembol sil.
    for (let i = 0; i < 4; i++) {
      if (base[i].symbol === undefined) {
        for (const s of symbols) {
          const cand = clonePatch(base);
          cand[i] = makeCell(cand[i].color, s);
          if (!windowKeys.has(patchKey(cand))) addOrRemove.push(cand);
        }
      } else {
        const cand = clonePatch(base);
        cand[i] = makeCell(cand[i].color);
        if (!windowKeys.has(patchKey(cand))) addOrRemove.push(cand);
      }
    }
  }

  for (let i = 0; i < 4; i++) {
    for (const color of palette) {
      if (color === base[i].color) continue;
      const cand = clonePatch(base);
      cand[i] = makeCell(color, cand[i].symbol);
      if (!windowKeys.has(patchKey(cand))) colorMutations.push(cand);
    }
  }

  if (cfg.symbolOnly) {
    if (replaceAndSwap.length > 0) return pick(rng, replaceAndSwap);
    if (d <= 4 || replaceAndSwap.length === 0) {
      if (addOrRemove.length > 0) return pick(rng, addOrRemove);
    }
    return null;
  }

  if (d === 3) {
    const symbolPool = replaceAndSwap.length > 0 ? replaceAndSwap : addOrRemove;
    if (symbolPool.length > 0 && colorMutations.length > 0) {
      return rng() < 0.5 ? pick(rng, symbolPool) : pick(rng, colorMutations);
    }
    if (symbolPool.length > 0) return pick(rng, symbolPool);
  }

  if (colorMutations.length > 0) return pick(rng, colorMutations);
  if (replaceAndSwap.length > 0) return pick(rng, replaceAndSwap);
  if (addOrRemove.length > 0) return pick(rng, addOrRemove);
  return null;
}

function fallbackSubgrid(rng: Rng, d: number, cfg: DifficultyConfig): Question {
  const palette = SUBGRID_COLORS.slice(0, cfg.colorCount);
  const symbols = SUBGRID_SYMBOLS.slice(0, cfg.symbolCount);
  const cells: SubgridCell[] = [];

  for (let r = 0; r < cfg.size; r++) {
    for (let c = 0; c < cfg.size; c++) {
      const color = palette[(r * 7 + c * 13 + r * c * 3) % palette.length];
      const symbol = symbols.length > 0 && (r + c) % 2 === 0 ? symbols[(r + c * 2) % symbols.length] : undefined;
      cells.push(makeCell(color, symbol));
    }
  }

  const windows = allWindows(cfg.size, cells);
  const windowKeys = new Set(windows.map(patchKey));
  const uniqueMap = new Map<string, SubgridPatch>();
  for (const w of windows) {
    const k = patchKey(w);
    if (!uniqueMap.has(k)) uniqueMap.set(k, w);
  }
  const uniqueWindows = [...uniqueMap.values()];
  const distractors = uniqueWindows.slice(0, 3).map(clonePatch);
  const remaining = uniqueWindows.slice(3);
  const base =
    (cfg.symbolOnly ? remaining.find((w) => w.some((c) => c.symbol !== undefined)) : undefined) ??
    remaining[0] ??
    uniqueWindows[0];

  let missing = mutatePatch(rng, base, palette, symbols, cfg, windowKeys, d);
  if (!missing) {
    missing = mutatePatch(rng, base, palette, symbols, { ...cfg, symbolOnly: false }, windowKeys, d);
  }
  if (!missing) {
    for (const c1 of palette) {
      for (const c2 of palette) {
        const cand = clonePatch(base);
        cand[0] = makeCell(c1, cand[0].symbol);
        cand[1] = makeCell(c2, cand[1].symbol);
        if (!windowKeys.has(patchKey(cand))) {
          missing = cand;
          break;
        }
      }
      if (missing) break;
    }
  }

  return assemble(
    rng,
    'subgrid',
    d,
    PROMPT,
    { type: 'subgrid', size: cfg.size, cells },
    missing!,
    distractors,
    (patch) => ({ type: 'subgridPatch', cells: patch }),
    cfg.symbolCount === 0 ? 'color-only' : 'symbol',
  );
}

/** Desen Tarama: büyük renkli ızgaradaki örtüşen 2×2 pencerelerde bulunmayan parçayı bul. */
export function generateSubgrid(rng: Rng, d: number): Question {
  const level = Math.max(1, Math.min(5, Math.round(d)));

  const roll = rng();
  if (roll < 0.28) return generateSubgridCountSequence(rng, level);
  if (roll < 0.56) return generateSubgridSameSequence(rng, level);

  const cfg = DIFFICULTY_CONFIG[level];

  for (let tries = 0; tries < 200; tries++) {
    const palette = sample(rng, SUBGRID_COLORS, cfg.colorCount);
    const symbols = cfg.symbolCount > 0 ? sample(rng, SUBGRID_SYMBOLS, cfg.symbolCount) : [];
    const cells: SubgridCell[] = Array.from({ length: cfg.size * cfg.size }, () => {
      const color = pick(rng, palette);
      const symbol = symbols.length > 0 && rng() < cfg.symbolProb ? pick(rng, symbols) : undefined;
      return makeCell(color, symbol);
    });

    const windows = allWindows(cfg.size, cells);
    const windowKeys = new Set(windows.map(patchKey));
    const uniqueMap = new Map<string, SubgridPatch>();
    for (const w of windows) {
      const k = patchKey(w);
      if (!uniqueMap.has(k)) uniqueMap.set(k, w);
    }
    const uniqueWindows = [...uniqueMap.values()];
    if (uniqueWindows.length < 4) continue;

    const basePool = cfg.symbolOnly
      ? uniqueWindows.filter((w) => w.some((c) => c.symbol !== undefined))
      : uniqueWindows;
    if (basePool.length === 0) continue;

    const base = pick(rng, basePool);
    const baseKey = patchKey(base);
    const others = uniqueWindows.filter((w) => patchKey(w) !== baseKey);
    if (others.length < 3) continue;

    const missing = mutatePatch(rng, base, palette, symbols, cfg, windowKeys, level);
    if (!missing) continue;

    const distractors = sample(rng, others, 3).map(clonePatch);
    return assemble(
      rng,
      'subgrid',
      level,
      PROMPT,
      { type: 'subgrid', size: cfg.size, cells },
      missing,
      distractors,
      (patch) => ({ type: 'subgridPatch', cells: patch }),
      cfg.symbolCount === 0 ? 'color-only' : 'symbol',
    );
  }

  return fallbackSubgrid(rng, level, cfg);
}

// --- Diziyi sayma (count-sequence) ve Aynı dizi (same-sequence) -----------
const SEQ_SHAPES: readonly ShapeKind[] = ['circle', 'square', 'triangle', 'star', 'diamond'];
const SEQ_COLORS: readonly ColorKey[] = ['red', 'blue', 'green', 'orange', 'purple'];
const figKey = (f: Figure) => `${f.shape}:${f.color}`;
const seqKey = (arr: readonly Figure[]) => arr.map(figKey).join('|');

function countSeqInRows(items: readonly Figure[], target: readonly Figure[], perRow: number): number {
  const tKeys = target.map(figKey);
  const rows = Math.floor(items.length / perRow);
  let count = 0;
  for (let r = 0; r < rows; r++) {
    const start = r * perRow;
    for (let c = 0; c <= perRow - target.length; c++) {
      let ok = true;
      for (let k = 0; k < target.length; k++) {
        if (figKey(items[start + c + k]) !== tKeys[k]) {
          ok = false;
          break;
        }
      }
      if (ok) count++;
    }
  }
  return count;
}

function countSeqFlat(items: readonly Figure[], target: readonly Figure[]): number {
  const tKeys = target.map(figKey);
  let count = 0;
  for (let i = 0; i <= items.length - target.length; i++) {
    let ok = true;
    for (let k = 0; k < target.length; k++) {
      if (figKey(items[i + k]) !== tKeys[k]) {
        ok = false;
        break;
      }
    }
    if (ok) count++;
  }
  return count;
}

function generateSubgridCountSequence(rng: Rng, level: number): Question {
  const targetLen = level <= 2 ? 2 : 3;
  const rows = level <= 2 ? 2 : level <= 4 ? 3 : 4;
  const perRow = level === 1 || level === 3 || level === 5 ? 5 : 6;
  const total = rows * perRow;

  const shapes = sample(rng, SEQ_SHAPES, 4);
  const colors = sample(rng, SEQ_COLORS, 4);
  const palette: Figure[] =
    level >= 4
      ? [
          { shape: shapes[0], color: colors[0], rotation: 0 },
          { shape: shapes[1], color: colors[0], rotation: 0 },
          { shape: shapes[0], color: colors[1], rotation: 0 },
          { shape: shapes[1], color: colors[1], rotation: 0 },
        ]
      : shapes.map((shape, i) => ({ shape, color: colors[i], rotation: 0 }));

  const target = palette.slice(0, targetLen);
  const filler = palette[palette.length - 1];
  const desiredCount = level <= 1 ? 2 : level <= 3 ? 3 : 4;

  let items: Figure[] = Array.from({ length: total }, () => filler);
  let correct = 0;

  for (let tries = 0; tries < 120; tries++) {
    const arr: (Figure | null)[] = Array.from({ length: total }, () => null);
    let placed = 0;
    const slots: [number, number][] = [];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c <= perRow - targetLen; c++) slots.push([r, c]);
    }
    for (const [r, c] of shuffle(rng, slots)) {
      if (placed >= desiredCount) break;
      const start = r * perRow + c;
      let free = true;
      for (let k = 0; k < targetLen; k++) {
        if (arr[start + k] !== null) {
          free = false;
          break;
        }
      }
      if (!free) continue;
      for (let k = 0; k < targetLen; k++) arr[start + k] = target[k];
      placed++;
    }
    const filled: Figure[] = arr.map((x) => x ?? pick(rng, palette));
    const rc = countSeqInRows(filled, target, perRow);
    const fc = countSeqFlat(filled, target);
    if (rc >= 1 && rc <= 6 && rc === fc) {
      items = filled;
      correct = rc;
      break;
    }
  }

  // Deterministik yedek (sabit RNG için)
  if (correct === 0) {
    items = Array.from({ length: total }, () => filler);
    for (let k = 0; k < targetLen; k++) items[k] = target[k];
    for (let k = 0; k < targetLen; k++) items[perRow + k] = target[k];
    correct = countSeqInRows(items, target, perRow);
  }

  const raw = [correct - 1, correct + 1, correct + 2, correct - 2, correct + 3];
  const distractors: number[] = [];
  for (const v of shuffle(rng, raw)) {
    if (distractors.length < 3 && v > 0 && v !== correct && !distractors.includes(v)) distractors.push(v);
  }
  for (let v = 1; distractors.length < 3; v++) {
    if (v !== correct && !distractors.includes(v)) distractors.push(v);
  }

  return assemble(
    rng,
    'subgrid',
    level,
    'Yukarıdaki dizi tabloda kaç kez geçiyor?',
    { type: 'subgridCountSeq', target, items, perRow },
    correct,
    distractors,
    (value) => ({ type: 'number', value }),
    'count-sequence',
  );
}

function generateSubgridSameSequence(rng: Rng, level: number): Question {
  const len = level <= 2 ? 3 : 4;
  const shapes = sample(rng, SEQ_SHAPES, level >= 4 ? 2 : 4);
  const colors = sample(rng, SEQ_COLORS, level >= 4 ? 2 : 4);

  const pool: Figure[] = [];
  if (level <= 2) {
    for (let i = 0; i < shapes.length; i++) pool.push({ shape: shapes[i], color: colors[i], rotation: 0 });
  } else {
    for (const shape of shapes) {
      for (const color of colors) pool.push({ shape, color, rotation: 0 });
    }
  }

  let items: Figure[] = pool.slice(0, len);
  for (let t = 0; t < 60; t++) {
    const cand = Array.from({ length: len }, () => pick(rng, pool));
    const rev = [...cand].reverse();
    if (new Set(cand.map(figKey)).size >= 2 && seqKey(cand) !== seqKey(rev)) {
      items = cand;
      break;
    }
  }

  const cands: Figure[][] = [];
  // Komşu yer değiştirme
  for (let i = 0; i < len - 1; i++) {
    if (figKey(items[i]) === figKey(items[i + 1])) continue;
    const swapped = [...items];
    [swapped[i], swapped[i + 1]] = [swapped[i + 1], swapped[i]];
    cands.push(swapped);
  }
  // Ters çevirme
  cands.push([...items].reverse());
  // Tek öğede renk veya şekil değiştirme
  for (let i = 0; i < len; i++) {
    for (const f of pool) {
      if (figKey(f) === figKey(items[i])) continue;
      if (f.shape === items[i].shape || f.color === items[i].color) {
        const next = [...items];
        next[i] = f;
        cands.push(next);
      }
    }
  }

  const distractors: Figure[][] = [];
  const seen = new Set<string>([seqKey(items)]);
  const tryAdd = (arr: Figure[]) => {
    if (distractors.length >= 3) return;
    const k = seqKey(arr);
    if (seen.has(k)) return;
    seen.add(k);
    distractors.push(arr);
  };

  shuffle(rng, cands).forEach(tryAdd);
  for (const f of pool) {
    if (distractors.length >= 3) break;
    tryAdd([f, ...items.slice(1)]);
    tryAdd([...items.slice(0, -1), f]);
  }

  return assemble(
    rng,
    'subgrid',
    level,
    'Yukarıdaki dizinin tıpatıp aynısı hangisi?',
    { type: 'subgridSameSeq', items },
    items,
    distractors,
    (figures) => ({ type: 'figures', figures }),
    'same-sequence',
  );
}
