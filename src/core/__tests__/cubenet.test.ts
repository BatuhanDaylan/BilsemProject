import {
  INVALID_MEDIUM,
  INVALID_OBVIOUS,
  INVALID_TRICKY,
  VALID_NETS,
  generateCubenet,
} from '../gen/cubenet';
import { mulberry32 } from '../random';
import type { Choice } from '../types';
import { cubeFaceVisualKey, cubenetFits, foldCubeNet } from './solvers/cubenet';

function canonicalDihedralKey(coords: readonly (readonly [number, number])[]): string {
  const keys: string[] = [];
  for (const flip of [false, true]) {
    let pts = coords.map(([r, c]): [number, number] => [r, flip ? -c : c]);
    for (let k = 0; k < 4; k++) {
      const minR = Math.min(...pts.map(([r]) => r));
      const minC = Math.min(...pts.map(([, c]) => c));
      const key = pts
        .map(([r, c]) => `${r - minR},${c - minC}`)
        .sort()
        .join(' ');
      keys.push(key);
      pts = pts.map(([r, c]) => [c, -r]);
    }
  }
  return keys.sort()[0];
}

function choiceKey(choice: Choice): string {
  if (choice.type === 'grid') {
    return `grid:${choice.grid.size}:${[...choice.grid.lit].sort((a, b) => a - b).join(',')}`;
  }
  if (choice.type === 'cubeFace') {
    return cubeFaceVisualKey(choice.face);
  }
  throw new Error(`Beklenmeyen cubenet seçeneği: ${choice.type}`);
}

describe('cubenet (Küp Açınımı) şekil havuzları', () => {
  test('11 geçerli açınımın tamamı benzersiz ve bağımsız yuvarlama çözücüsünden geçer', () => {
    expect(VALID_NETS).toHaveLength(11);
    const keys = VALID_NETS.map(canonicalDihedralKey);
    expect(new Set(keys).size).toBe(11);
    for (const net of VALID_NETS) {
      expect(foldCubeNet(net).valid).toBe(true);
    }
  });

  test('geçersiz çeldirici havuzları 6 karelik bağlı, benzersiz ve katlanınca küp OLMAYAN şekillerdir', () => {
    for (const pool of [INVALID_OBVIOUS, INVALID_MEDIUM, INVALID_TRICKY]) {
      expect(pool.length).toBeGreaterThanOrEqual(3);
      const keys = pool.map(canonicalDihedralKey);
      expect(new Set(keys).size).toBe(pool.length);
      for (const poly of pool) {
        expect(poly).toHaveLength(6);
        expect(foldCubeNet(poly).valid).toBe(false);
        // 4-komşulukla bağlı olmalı
        const set = new Set(poly.map(([r, c]) => `${r},${c}`));
        const seen = new Set<string>([`${poly[0][0]},${poly[0][1]}`]);
        const stack = [poly[0]];
        while (stack.length) {
          const [r, c] = stack.pop()!;
          for (const [dr, dc] of [[-1, 0], [1, 0], [0, -1], [0, 1]] as const) {
            const k = `${r + dr},${c + dc}`;
            if (set.has(k) && !seen.has(k)) {
              seen.add(k);
              stack.push([r + dr, c + dc]);
            }
          }
        }
        expect(seen.size).toBe(6);
      }
    }
  });
});

describe('cubenet (Küp Açınımı) üreteci', () => {
  test.each([1, 2, 3, 4, 5])('zorluk %i: 200 tohumda tek doğru cevap ve görsel benzersizlik', (d) => {
    let validNetCount = 0;
    let oppositeCount = 0;
    let total = 0;
    const unusualKeys = new Set(VALID_NETS.slice(6).map(canonicalDihedralKey));

    for (let seed = 1; seed <= 200; seed++) {
      const q = generateCubenet(mulberry32(seed), d);
      if (q.variant === 'net-to-cube' || q.variant === 'rolling') continue; // solvers/cube3d.ts ile denetlenir
      total++;
      expect(q.skill).toBe('cubenet');
      expect(q.difficulty).toBe(d);
      expect(q.stimulus.type).toBe('cubeNet');
      expect(q.options).toHaveLength(4);
      expect(new Set(q.options.map(choiceKey)).size).toBe(4);

      if (q.stimulus.type !== 'cubeNet') continue;

      if (q.stimulus.mode === 'valid') {
        validNetCount++;
        expect(q.variant).toBe('valid-net');
        expect(d).toBeLessThanOrEqual(3);
        const gridSizes = new Set<number>();
        for (const opt of q.options) {
          expect(opt.type).toBe('grid');
          if (opt.type === 'grid') {
            expect(opt.grid.lit).toHaveLength(6);
            gridSizes.add(opt.grid.size);
          }
        }
        expect(gridSizes.size).toBe(1);
      } else {
        oppositeCount++;
        expect(q.variant).toBe('opposite');
        expect(d).toBeGreaterThanOrEqual(3);
        const { cells, targetIndex } = q.stimulus;
        expect(cells).toHaveLength(6);
        expect(cells[targetIndex].face.symbol).toBe('star');
        // 6 yüz farklı renk ve farklı sembol taşır
        expect(new Set(cells.map((c) => c.face.color)).size).toBe(6);
        expect(new Set(cells.map((c) => c.face.symbol)).size).toBe(6);
        // Hedef yüz seçeneklerde yer almaz (çeldiriciler yalnızca komşu yüzler)
        const targetFace = cells[targetIndex].face;
        for (const opt of q.options) {
          expect(opt.type).toBe('cubeFace');
          if (opt.type === 'cubeFace') {
            expect(opt.face).not.toEqual(targetFace);
          }
        }
        if (d === 5) {
          const netKey = canonicalDihedralKey(cells.map((c) => [c.row, c.col] as const));
          expect(unusualKeys.has(netKey)).toBe(true);
        }
      }

      const fitting = q.options
        .map((o, i) => (cubenetFits(q.stimulus as Extract<typeof q.stimulus, { type: 'cubeNet' }>, o) ? i : -1))
        .filter((i) => i >= 0);
      expect(fitting).toEqual([q.answerIndex]);
    }

    if (d <= 2) {
      expect(total).toBeGreaterThan(100);
      expect(validNetCount).toBe(total);
      expect(oppositeCount).toBe(0);
    } else if (d === 3) {
      expect(validNetCount).toBeGreaterThan(0);
      expect(oppositeCount).toBeGreaterThan(0);
    } else {
      expect(validNetCount).toBe(0);
      expect(total).toBeGreaterThan(50);
      expect(oppositeCount).toBe(total);
    }
  });

  test('aynı tohum aynı soruyu üretir', () => {
    expect(generateCubenet(mulberry32(42), 3)).toEqual(generateCubenet(mulberry32(42), 3));
    expect(generateCubenet(mulberry32(99), 5)).toEqual(generateCubenet(mulberry32(99), 5));
  });

  test('sabit RNG ile de sonlanır ve geçerli tek cevap üretir', () => {
    for (const val of [0.6, 0.8, 0.99]) {
      const stuck = () => val;
      for (const d of [1, 2, 3, 4, 5]) {
        const q = generateCubenet(stuck, d);
        expect(q.skill).toBe('cubenet');
        expect(q.options).toHaveLength(4);
        expect(new Set(q.options.map(choiceKey)).size).toBe(4);
        if (q.stimulus.type !== 'cubeNet') throw new Error('cubeNet bekleniyordu');
        const stim = q.stimulus;
        const fitting = q.options.map((o, i) => (cubenetFits(stim, o) ? i : -1)).filter((i) => i >= 0);
        expect(fitting).toEqual([q.answerIndex]);
      }
    }
  });
});
