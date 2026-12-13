// Bağımsız küp açınımı çözücüsü: sabit 11 açınım tablosu KULLANMAZ.
// Kare ağında BFS ile küpü komşu karelere yuvarlayarak her kareye küp yüzü atar;
// tam 6 farklı yüz kaplanıyorsa geçerli açınımdır ve karşı yüz eşlemesi doğrudan buradan çıkar.
import type { Choice, CubeNetFace, Grid, Stimulus } from '../../types';

type CubeOrientation = {
  bottom: number;
  top: number;
  north: number;
  south: number;
  east: number;
  west: number;
};

const START_ORIENTATION: CubeOrientation = {
  bottom: 0,
  top: 1,
  north: 2,
  south: 3,
  east: 4,
  west: 5,
};

function roll(state: CubeOrientation, dr: number, dc: number): CubeOrientation {
  if (dc === 1) {
    return {
      bottom: state.east,
      top: state.west,
      east: state.top,
      west: state.bottom,
      north: state.north,
      south: state.south,
    };
  }
  if (dc === -1) {
    return {
      bottom: state.west,
      top: state.east,
      west: state.top,
      east: state.bottom,
      north: state.north,
      south: state.south,
    };
  }
  if (dr === 1) {
    return {
      bottom: state.south,
      top: state.north,
      north: state.bottom,
      south: state.top,
      east: state.east,
      west: state.west,
    };
  }
  return {
    bottom: state.north,
    top: state.south,
    south: state.bottom,
    north: state.top,
    east: state.east,
    west: state.west,
  };
}

export type FoldResult = {
  valid: boolean;
  /** Her girdi karesinin katlanınca yerleştiği küp yüzü (0..5; karşıt çiftler 0↔1, 2↔3, 4↔5). */
  faceByIndex: number[];
  /** Her girdi karesi için karşıt karenin indeksi (geçerliyse). */
  oppositeByIndex: number[];
};

/**
 * Verilen (row, col) kare kümesini küp yuvarlama BFS'si ile katlar.
 * Sabit açınım tablosu kullanmadan geçerlilik ve karşı yüz eşlemesi üretir.
 */
export function foldCubeNet(coords: readonly (readonly [number, number])[]): FoldResult {
  if (coords.length !== 6) {
    return { valid: false, faceByIndex: [], oppositeByIndex: [] };
  }

  const byCoord = new Map<string, number>();
  for (let i = 0; i < coords.length; i++) {
    const key = `${coords[i][0]},${coords[i][1]}`;
    if (byCoord.has(key)) {
      return { valid: false, faceByIndex: [], oppositeByIndex: [] };
    }
    byCoord.set(key, i);
  }

  const orientations: (CubeOrientation | null)[] = new Array(6).fill(null);
  orientations[0] = START_ORIENTATION;
  const queue: number[] = [0];
  let visited = 1;

  const steps: readonly [number, number][] = [
    [-1, 0],
    [1, 0],
    [0, -1],
    [0, 1],
  ];

  for (let head = 0; head < queue.length; head++) {
    const cur = queue[head];
    const curOrient = orientations[cur]!;
    const [r, c] = coords[cur];

    for (const [dr, dc] of steps) {
      const nb = byCoord.get(`${r + dr},${c + dc}`);
      if (nb === undefined) continue;
      const rolled = roll(curOrient, dr, dc);
      if (orientations[nb] === null) {
        orientations[nb] = rolled;
        queue.push(nb);
        visited++;
      } else if (orientations[nb]!.bottom !== rolled.bottom) {
        // Döngüde çelişkili yüz: 2×2 kapanma hatası.
        return { valid: false, faceByIndex: [], oppositeByIndex: [] };
      }
    }
  }

  if (visited !== 6) {
    return { valid: false, faceByIndex: [], oppositeByIndex: [] };
  }

  const faceByIndex = orientations.map((o) => o!.bottom);
  if (new Set(faceByIndex).size !== 6) {
    return { valid: false, faceByIndex, oppositeByIndex: [] };
  }

  const indexByFace = new Array<number>(6).fill(-1);
  faceByIndex.forEach((f, idx) => {
    indexByFace[f] = idx;
  });
  const oppositeByIndex = faceByIndex.map((f) => indexByFace[f ^ 1]);

  return { valid: true, faceByIndex, oppositeByIndex };
}

export function isValidCubeNetGrid(grid: Grid): boolean {
  if (grid.size <= 0 || grid.lit.length !== 6) return false;
  const coords = grid.lit.map((i): [number, number] => [Math.floor(i / grid.size), i % grid.size]);
  if (coords.some(([r, c]) => r < 0 || r >= grid.size || c < 0 || c >= grid.size)) return false;
  return foldCubeNet(coords).valid;
}

export function cubeFaceVisualKey(face: CubeNetFace): string {
  return `cubeFace:${face.color}:${face.symbol}`;
}

export function cubenetFits(
  stimulus: Extract<Stimulus, { type: 'cubeNet' }>,
  choice: Choice,
): boolean {
  if (stimulus.mode === 'valid') {
    return choice.type === 'grid' && isValidCubeNetGrid(choice.grid);
  }
  if (choice.type !== 'cubeFace') return false;
  const { cells, targetIndex } = stimulus;
  if (targetIndex < 0 || targetIndex >= cells.length) return false;

  const folded = foldCubeNet(cells.map((c) => [c.row, c.col] as const));
  if (!folded.valid) return false;
  const oppIdx = folded.oppositeByIndex[targetIndex];
  const expected = cells[oppIdx].face;
  return choice.face.color === expected.color && choice.face.symbol === expected.symbol;
}

if (typeof test === 'function') {
  test('foldCubeNet bağımsız yuvarlama çözücüsü geçerli ve geçersiz şekilleri ayırır', () => {
    // Klasik haç açınımı
    const cross = foldCubeNet([
      [0, 1],
      [1, 0],
      [1, 1],
      [1, 2],
      [1, 3],
      [2, 1],
    ]);
    expect(cross.valid).toBe(true);
    expect(cross.oppositeByIndex[0]).toBe(5);
    expect(cross.oppositeByIndex[1]).toBe(3);
    expect(cross.oppositeByIndex[2]).toBe(4);

    // 2-2-2 merdiven açınımı
    const stairs = foldCubeNet([
      [0, 0],
      [0, 1],
      [1, 1],
      [1, 2],
      [2, 2],
      [2, 3],
    ]);
    expect(stairs.valid).toBe(true);
    expect(stairs.oppositeByIndex[0]).toBe(3);
    expect(stairs.oppositeByIndex[1]).toBe(4);
    expect(stairs.oppositeByIndex[2]).toBe(5);

    // 3-3 kayık sıra açınımı
    const twoThrees = foldCubeNet([
      [0, 0],
      [0, 1],
      [0, 2],
      [1, 2],
      [1, 3],
      [1, 4],
    ]);
    expect(twoThrees.valid).toBe(true);
    expect(twoThrees.oppositeByIndex[0]).toBe(2);
    expect(twoThrees.oppositeByIndex[1]).toBe(4);
    expect(twoThrees.oppositeByIndex[3]).toBe(5);

    // Geçersizler: 2×3 blok, düz 6'lı, U-biçimi, kopuk 6 kare
    expect(
      foldCubeNet([
        [0, 0],
        [0, 1],
        [0, 2],
        [1, 0],
        [1, 1],
        [1, 2],
      ]).valid,
    ).toBe(false);
    expect(
      foldCubeNet([
        [0, 0],
        [0, 1],
        [0, 2],
        [0, 3],
        [0, 4],
        [0, 5],
      ]).valid,
    ).toBe(false);
    expect(
      foldCubeNet([
        [0, 0],
        [0, 3],
        [1, 0],
        [1, 1],
        [1, 2],
        [1, 3],
      ]).valid,
    ).toBe(false);
    expect(
      foldCubeNet([
        [0, 0],
        [0, 1],
        [0, 2],
        [2, 0],
        [2, 1],
        [2, 2],
      ]).valid,
    ).toBe(false);
  });
}
