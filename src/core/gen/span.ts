import { randInt, sample, shuffle } from '../random';
import type { Question, Rng } from '../types';
import { assemble } from '../generators';

/**
 * Konum Hafızası (WNV "Uzamsal Kapsam" benzeri): ızgarada numaralı hücreler gösterilir, gizlenir; çocuk aynı
 * sırayı gösteren ızgarayı seçer. Çeldiriciler: iki numaranın yeri değişmiş, bir hücre komşuya kaymış, aynalanmış.
 */
const key = (order: number[]) => order.join(',');

export function generateSpan(rng: Rng, d: number): Question {
  const size = d <= 2 ? 3 : 4;
  const count = [2, 3, 3, 4, 5][d - 1];
  const memorizeMs = Math.ceil((2500 + 700 * count) / 1000) * 1000; // tam saniye: geri sayım yarım saniyede yanıltmasın
  const order = sample(rng, Array.from({ length: size * size }, (_, i) => i), count);

  const candidates: number[][] = [];
  for (let i = 0; i < count; i++)
    for (let j = i + 1; j < count; j++) {
      const o = [...order];
      [o[i], o[j]] = [o[j], o[i]];
      candidates.push(o);
    }
  for (let i = 0; i < count; i++) {
    const r = Math.floor(order[i] / size);
    const c = order[i] % size;
    for (const [dr, dc] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) {
      const nr = r + dr;
      const nc = c + dc;
      const to = nr * size + nc;
      if (nr < 0 || nc < 0 || nr >= size || nc >= size || order.includes(to)) continue;
      const o = [...order];
      o[i] = to;
      candidates.push(o);
    }
  }
  const mirror = order.map((i) => Math.floor(i / size) * size + (size - 1 - (i % size)));

  const seen = new Set([key(order)]);
  const distractors: number[][] = [];
  const add = (o: number[]) => {
    if (distractors.length < 3 && !seen.has(key(o))) {
      seen.add(key(o));
      distractors.push(o);
    }
  };
  add(mirror);
  const swaps = shuffle(rng, candidates.slice(0, (count * (count - 1)) / 2));
  const moves = shuffle(rng, candidates.slice((count * (count - 1)) / 2));
  // Karışık çeldirici türleri: önce birer tane yer değiştirme ve kaydırma, sonra kalanlar.
  if (swaps.length) add(swaps[0]);
  if (moves.length) add(moves[randInt(rng, 0, moves.length - 1)]);
  [...swaps, ...moves].forEach(add);

  return assemble(rng, 'span', d, 'Kutular hangi sırayla yanmıştı?',
    { type: 'span', size, order, memorizeMs }, order, distractors, (o) => ({ type: 'spanGrid', size, order: o }), 'order-recall');
}
