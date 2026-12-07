import type { Figure, Stimulus } from '../../types';

const symbolKey = (f: Figure): string => `${f.shape}:${f.color}:${f.strokeColor ?? ''}:${f.rotation}`;

export function balanceChoiceVisualKey(items: readonly Figure[]): string {
  return `balancePan:${items.map(symbolKey).sort().join('|')}`;
}

export function solveBalanceWeights(stimulus: Extract<Stimulus, { type: 'balance' }>): {
  symbols: string[];
  valid: number[][];
} {
  const symbolSet = new Set<string>();
  const addFigs = (figs: readonly Figure[]) => {
    for (const f of figs) symbolSet.add(symbolKey(f));
  };
  for (const s of stimulus.scales) {
    addFigs(s.left);
    addFigs(s.right);
  }
  addFigs(stimulus.queryLeft);

  const symbols = [...symbolSet].sort();
  const idxOf = new Map(symbols.map((k, i) => [k, i]));
  const scaleSymbols = new Set<string>();
  for (const s of stimulus.scales) {
    for (const f of [...s.left, ...s.right]) scaleSymbols.add(symbolKey(f));
  }
  if (!symbols.every((k) => scaleSymbols.has(k))) {
    return { symbols, valid: [] };
  }

  const encode = (figs: readonly Figure[]) => figs.map((f) => idxOf.get(symbolKey(f))!);
  const eqPairs = stimulus.scales.map((s) => [encode(s.left), encode(s.right)] as const);

  const valid: number[][] = [];
  const k = symbols.length;
  const cur = new Array<number>(k);
  const sum = (arr: readonly number[]) => arr.reduce((acc, idx) => acc + cur[idx], 0);

  const dfs = (pos: number) => {
    if (pos === k) {
      if (eqPairs.every(([l, r]) => sum(l) === sum(r))) valid.push([...cur]);
      return;
    }
    for (let w = 1; w <= 4; w++) {
      cur[pos] = w;
      dfs(pos + 1);
    }
  };
  dfs(0);
  return { symbols, valid };
}

export function balanceWeightsProportional(valid: readonly number[][]): boolean {
  if (valid.length === 0) return false;
  const base = valid[0];
  return valid.every((w) => w.every((val, i) => val * base[0] === base[i] * w[0]));
}

/** Bağımsız çözücü: terazilere uyan tüm küçük tam sayı ağırlık atamalarında sağ kefe sol kefeyi dengelemeli. */
export function balanceFits(stimulus: Extract<Stimulus, { type: 'balance' }>, items: readonly Figure[]): boolean {
  if (items.length === 0) return false;
  const { symbols, valid } = solveBalanceWeights(stimulus);
  if (valid.length === 0 || !balanceWeightsProportional(valid)) return false;

  const idxOf = new Map(symbols.map((k, i) => [k, i]));
  const rightIdx: number[] = [];
  for (const f of items) {
    const idx = idxOf.get(symbolKey(f));
    if (idx === undefined) return false;
    rightIdx.push(idx);
  }
  const leftIdx = stimulus.queryLeft.map((f) => idxOf.get(symbolKey(f))!);

  return valid.every((w) => {
    const lw = leftIdx.reduce((acc, idx) => acc + w[idx], 0);
    const rw = rightIdx.reduce((acc, idx) => acc + w[idx], 0);
    return lw === rw;
  });
}

if (typeof test === 'function') {
  test('balanceFits çözücüsü gizli ağırlıklarla dengeyi doğrular', () => {
    const circle: Figure = { shape: 'circle', color: 'red', rotation: 0 };
    const square: Figure = { shape: 'square', color: 'blue', rotation: 0 };
    const stim: Extract<Stimulus, { type: 'balance' }> = {
      type: 'balance',
      scales: [{ left: [circle, circle], right: [square] }],
      queryLeft: [square, circle],
    };
    expect(balanceFits(stim, [circle, circle, circle])).toBe(true);
    expect(balanceFits(stim, [square, square])).toBe(false);
  });
}
