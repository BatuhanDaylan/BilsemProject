import { assemble } from '../generators';
import { pick, sample } from '../random';
import type { Question, Rng, SubgridCell, SubgridColor, SubgridPatch, SubgridSymbol } from '../types';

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
