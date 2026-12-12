import { generateQuestion } from '../generators';
import { mulberry32 } from '../random';

/**
 * Örüntüde ikinci okuma olmamalı: gösterilen öğelerle tutarlı olan ve en az bir kez tekrarı GÖRÜLEN her tekrar
 * uzunluğu (p, en az 2 tekrar) boşluğa doğru cevabı koymalı ve en az bir böyle okuma olmalı. Eski AAABB?A'da
 * amaçlanan B'yi destekleyen tekrar hiç görünmüyordu (yalnızca "gruplar eşit" varsayımı).
 */
const key = (x: unknown) => JSON.stringify(x);

export function periodReadings(items: (unknown | null)[]): Set<string> {
  const missing = items.findIndex((x) => x === null);
  const out = new Set<string>();
  for (let p = 1; p <= missing; p++) {
    const pairs = items.map((x, i) => (x !== null && i >= p && items[i - p] !== null ? [x, items[i - p]] : null)).filter(Boolean);
    const consistent = pairs.every((pr) => key(pr![0]) === key(pr![1]));
    if (consistent && pairs.length >= 2) out.add(key(items[missing - p]));
  }
  return out;
}

test('eski AAABB?A belirsizliği yakalanır', () => {
  const [A, B] = ['A', 'B'];
  expect([...periodReadings([A, A, A, B, B, null, A])]).toEqual([]); // amaçlanan B desteklenmiyor → hata
  expect([...periodReadings([A, A, A, B, B, B, A, A, null])]).toEqual([key(A)]);
  expect([...periodReadings([A, A, B, B, A, A, null])]).toEqual([key(B)]);
});

test.each([1, 2, 3, 4, 5])('şekil örüntüsünde tek okuma (zorluk %i)', (d) => {
  for (let seed = 1; seed <= 400; seed++) {
    const q = generateQuestion(mulberry32(seed), 'pattern', d);
    if (q.stimulus.type !== 'sequence' || (q.variant !== 'cycle' && q.variant !== 'block')) continue;
    const readings = periodReadings(q.stimulus.items);
    const correct = q.options[q.answerIndex];
    if (correct.type !== 'figure') continue;
    expect(`${q.id} okuma sayısı ${readings.size}`).not.toBe(`${q.id} okuma sayısı 0`);
    for (const r of readings) expect(`${q.id} ${q.variant} ${r}`).toBe(`${q.id} ${q.variant} ${key(correct.figure)}`);
  }
});
