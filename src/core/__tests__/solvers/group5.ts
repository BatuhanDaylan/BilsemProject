// Bağımsız çözücüler: grup 5 (gizli şifre, fark bulma, döndürme, resim aynası).
// Üreteç kodunu içe aktarmaz; yalnızca uyaran ve seçeneklere bakar.
import type { Choice, EmojiItem, Figure, Question, Rotation, Stimulus } from '../../types';

const ROTATABLE_SHAPES = new Set(['arrow', 'triangle', 'stepArrow']);
const lookOf = (item: EmojiItem): string => item.image ?? item.emoji;

// Sağ-sol ve üst-alt belirgin asimetrik beyaz liste emojileri (çapraz simetrikler hariç).
const ASYMMETRIC_LOOKS = new Set(['🐦', '🐴', '🐄', '🧢']);

const BITMAPS_5X5: Record<string, readonly string[]> = {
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

const BITMAPS_5X7: Record<string, readonly string[]> = {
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

const figKey = (f: Figure): string =>
  `${f.shape}:${f.color}:${f.strokeColor ?? ''}:${ROTATABLE_SHAPES.has(f.shape) ? f.rotation : 0}`;

export function ornamentVisualKey(items: readonly Figure[]): string {
  return `ornament:${items.map(figKey).join('|')}`;
}

export function trayVisualKey(items: readonly EmojiItem[]): string {
  return `tray:${items.map(lookOf).join('|')}`;
}

/** R(rot) * diag(sx, sy) için tam sayı 2×2 matris (D4 grubunun 8 elemanını benzersiz temsil eder). */
function d4Matrix(rotation: Rotation, flipX: boolean, flipY: boolean): [number, number, number, number] {
  const sx = flipX ? -1 : 1;
  const sy = flipY ? -1 : 1;
  let c = 1;
  let s = 0;
  if (rotation === 90) {
    c = 0;
    s = 1;
  } else if (rotation === 180) {
    c = -1;
    s = 0;
  } else if (rotation === 270) {
    c = 0;
    s = -1;
  }
  const clean = (n: number) => (n === 0 ? 0 : n);
  return [clean(c * sx), clean(-s * sy), clean(s * sx), clean(c * sy)];
}

export function transformedEmojiVisualKey(
  c: Extract<Choice, { type: 'transformedEmoji' }>,
): string {
  const m = d4Matrix(c.rotation, c.flipX, c.flipY);
  return `transformedEmoji:${lookOf(c.item)}:${m.join(',')}`;
}

export function hiddenPaintFits(
  s: Extract<Stimulus, { type: 'hiddenPaint' }>,
  value: string,
): boolean {
  if (s.cells.length !== s.rows * s.cols) return false;
  const targetLook = lookOf(s.target);
  const gridStr: string[] = [];
  for (let r = 0; r < s.rows; r++) {
    let row = '';
    for (let c = 0; c < s.cols; c++) {
      row += lookOf(s.cells[r * s.cols + c]) === targetLook ? '#' : '.';
    }
    gridStr.push(row);
  }
  const table = s.rows === 7 && s.cols === 5 ? BITMAPS_5X7 : s.rows === 5 && s.cols === 5 ? BITMAPS_5X5 : null;
  if (!table) return false;
  const pattern = table[value];
  if (!pattern) return false;
  return pattern.every((line, r) => line === gridStr[r]);
}

export function hiddenLetterFilterFits(
  s: Extract<Stimulus, { type: 'hiddenLetterFilter' }>,
  value: string,
): boolean {
  const decoded = s.items
    .filter((it) => it.shape === s.targetShape)
    .map((it) => it.letter)
    .join('');
  return decoded === value;
}

export function hiddenPictureKeyFits(
  s: Extract<Stimulus, { type: 'hiddenPictureKey' }>,
  value: string,
): boolean {
  const map = new Map<string, string>();
  for (const entry of s.key) {
    const k = lookOf(entry.item);
    if (map.has(k)) return false;
    map.set(k, entry.letter);
  }
  const letters: string[] = [];
  for (const qItem of s.query) {
    const ch = map.get(lookOf(qItem));
    if (!ch) return false;
    letters.push(ch);
  }
  return letters.join('') === value;
}

export function hiddenArrowWalkFits(
  s: Extract<Stimulus, { type: 'hiddenArrowWalk' }>,
  value: string,
): boolean {
  const n = s.size;
  if (s.letters.length !== n * n || s.start < 0 || s.start >= n * n) return false;
  let r = Math.floor(s.start / n);
  let c = s.start % n;
  const out = [s.letters[s.start]];
  for (const dir of s.steps) {
    if (dir === 'up') r -= 1;
    else if (dir === 'down') r += 1;
    else if (dir === 'left') c -= 1;
    else if (dir === 'right') c += 1;
    if (r < 0 || r >= n || c < 0 || c >= n) return false;
    out.push(s.letters[r * n + c]);
  }
  return out.join('') === value;
}

export function differenceWhereFits(
  s: Extract<Stimulus, { type: 'differenceWhere' }>,
  value: number,
): boolean {
  const total = s.rows * s.cols;
  if (s.left.length !== total || s.right.length !== total) return false;
  const diffs: number[] = [];
  for (let i = 0; i < total; i++) {
    const l = s.left[i] ? lookOf(s.left[i]!) : '';
    const r = s.right[i] ? lookOf(s.right[i]!) : '';
    if (l !== r) diffs.push(i + 1);
  }
  return diffs.length === 1 && diffs[0] === value;
}

export function ornamentIdenticalFits(
  s: Extract<Stimulus, { type: 'ornament' }>,
  choice: Extract<Choice, { type: 'ornament' }>,
): boolean {
  return ornamentVisualKey(s.items) === ornamentVisualKey(choice.items);
}

export function oddOrnamentFits(
  q: Question,
  choice: Extract<Choice, { type: 'ornament' }>,
): boolean {
  if (q.options.length !== 4) return false;
  const keys = q.options.map((o) => (o.type === 'ornament' ? ornamentVisualKey(o.items) : null));
  if (keys.some((k) => k === null)) return false;
  const counts = new Map<string, number>();
  for (const k of keys as string[]) counts.set(k, (counts.get(k) ?? 0) + 1);
  if (counts.size !== 2) return false;
  const ck = ornamentVisualKey(choice.items);
  return counts.get(ck) === 1;
}

export function rotationWheelFits(
  s: Extract<Stimulus, { type: 'rotationWheel' }>,
  choice: Extract<Choice, { type: 'emoji' }>,
): boolean {
  const m = s.slices.length;
  if (m < 4) return false;
  const idx = s.direction === 'cw' ? (m - (s.steps % m)) % m : s.steps % m;
  return lookOf(s.slices[idx]) === lookOf(choice.item);
}

export function rotationTrayFits(
  s: Extract<Stimulus, { type: 'rotationTray' }>,
  choice: Extract<Choice, { type: 'tray' }>,
): boolean {
  const n = s.items.length;
  if (choice.items.length !== n || n < 3) return false;
  const base = s.items.map(lookOf);
  const cand = choice.items.map(lookOf);
  if (new Set(base).size !== n || new Set(cand).size !== n) return false;
  for (let off = 0; off < n; off++) {
    if (base.every((x, i) => x === cand[(i + off) % n])) return true;
  }
  return false;
}

export function objectTransformFits(
  s: Extract<Stimulus, { type: 'objectTransform' }>,
  choice: Extract<Choice, { type: 'transformedEmoji' }>,
): boolean {
  const itemLook = lookOf(s.item);
  if (!ASYMMETRIC_LOOKS.has(itemLook) || lookOf(choice.item) !== itemLook) return false;
  const [a, b, c, d] = d4Matrix(choice.rotation, choice.flipX, choice.flipY);
  if (s.mirrorLine) {
    // Yatay ayna yansıması: diag(-1, 1)
    return a === -1 && b === 0 && c === 0 && d === 1;
  }
  // Yalnız döndürme (determinant +1) ve 0° değil
  const det = a * d - b * c;
  const isIdentity = a === 1 && b === 0 && c === 0 && d === 1;
  return det === 1 && !isIdentity;
}

if (typeof test === 'function') {
  test('group5 çözücüleri elle kurulmuş örnekleri doğrular', () => {
    const bird: EmojiItem = { emoji: '🐦', label: 'Kuş' };
    const apple: EmojiItem = { emoji: '🍎', label: 'Elma' };
    const fish: EmojiItem = { emoji: '🐟', label: 'Balık' };
    const bee: EmojiItem = { emoji: '🐝', label: 'Arı' };

    // Çark: 6 dilim [0..5], saat yönünde 1 adım dönünce 5. dilim (soldaki) üste gelir.
    const wheelSlices = [bird, apple, fish, bee, { emoji: '🍌', label: 'Muz' }, { emoji: '🍓', label: 'Çilek' }];
    expect(
      rotationWheelFits(
        { type: 'rotationWheel', slices: wheelSlices, direction: 'cw', steps: 1 },
        { type: 'emoji', item: wheelSlices[5] },
      ),
    ).toBe(true);
    expect(
      rotationWheelFits(
        { type: 'rotationWheel', slices: wheelSlices, direction: 'cw', steps: 1 },
        { type: 'emoji', item: wheelSlices[1] },
      ),
    ).toBe(false);
    expect(
      rotationWheelFits(
        { type: 'rotationWheel', slices: wheelSlices, direction: 'ccw', steps: 2 },
        { type: 'emoji', item: wheelSlices[2] },
      ),
    ).toBe(true);

    // Tepsi: dairesel kaydırma doğru, ters sıra yanlış.
    const tray = [bird, apple, fish, bee];
    expect(
      rotationTrayFits({ type: 'rotationTray', items: tray }, { type: 'tray', items: [fish, bee, bird, apple] }),
    ).toBe(true);
    expect(
      rotationTrayFits({ type: 'rotationTray', items: tray }, { type: 'tray', items: [bee, fish, apple, bird] }),
    ).toBe(false);

    // Nesne aynası ve döndürme: D4 matris tutarlılığı.
    expect(
      objectTransformFits(
        { type: 'objectTransform', item: bird, mirrorLine: true },
        { type: 'transformedEmoji', item: bird, rotation: 0, flipX: true, flipY: false },
      ),
    ).toBe(true);
    expect(
      objectTransformFits(
        { type: 'objectTransform', item: bird },
        { type: 'transformedEmoji', item: bird, rotation: 90, flipX: false, flipY: false },
      ),
    ).toBe(true);
    expect(
      objectTransformFits(
        { type: 'objectTransform', item: bird },
        { type: 'transformedEmoji', item: bird, rotation: 90, flipX: true, flipY: false },
      ),
    ).toBe(false);
  });
}
