import { TOPIC_TEST_LENGTH } from './topicTest';

/**
 * Numaralı testleri dizen saf plan (scripts/testler/olustur.mjs kullanır; uygulamada çalışmaz).
 * Bir konunun soruları 1 → 5 zorluk eğrisine dizilir, 10'arlı testlere bölünür. Hazır sorular eğriye eşit
 * aralıklarla serpiştirilir (en fazla yarısı), kalan yerleri üreteç tam o zorlukta doldurur.
 */
export const MIN_TESTS = 8;
export const MAX_TESTS = 15;

export type PoolItem = { ref: string; difficulty: number };
export type PlannedTest = { number: number; difficulty: number; items: string[] };

/** Hazır sorusu bol konuda daha çok test (yarısı hazır olacak şekilde), 8-15 arası. */
export const testCount = (readyCount: number) =>
  Math.min(MAX_TESTS, Math.max(MIN_TESTS, Math.ceil((readyCount * 2) / TOPIC_TEST_LENGTH)));

/** n yerin hedef zorluğu (1 → 5 doğrusal) ve hangilerinin hazır soru alacağı (r tanesi, eşit aralıklı). */
export function slots(n: number, r: number): { target: number; ready: boolean }[] {
  return Array.from({ length: n }, (_, k) => ({
    target: n === 1 ? 1 : 1 + (4 * k) / (n - 1),
    ready: Math.floor(((k + 1) * r) / n) > Math.floor((k * r) / n),
  }));
}

/** Sıralı listeden k tanesini eşit aralıklarla seçer (zorluk dağılımı korunur). */
export function spread<T>(sorted: readonly T[], k: number): T[] {
  if (k >= sorted.length) return [...sorted];
  return Array.from({ length: k }, (_, i) => sorted[Math.floor((i * sorted.length) / k)]);
}

/**
 * Prosedürel konu: hazır sorular + üreteç. `generate(zorluk)` yeni (tekrarsız) dondurulmuş soru döndürür;
 * null dönerse (o zorlukta üretilemedi) yer en yakın zorlukla denenir.
 */
export function planProcedural(
  ready: readonly PoolItem[],
  generate: (difficulty: number) => PoolItem | null,
): PlannedTest[] {
  const t = testCount(ready.length);
  const n = t * TOPIC_TEST_LENGTH;
  const sortedReady = [...ready].sort((a, b) => a.difficulty - b.difficulty || a.ref.localeCompare(b.ref));
  const chosen = spread(sortedReady, Math.floor(n / 2));
  const plan = slots(n, chosen.length);
  let next = 0;
  const items: PoolItem[] = plan.map((s) => {
    if (s.ready) return chosen[next++];
    const d = Math.round(s.target);
    for (const alt of [d, d - 1, d + 1, d - 2, d + 2]) {
      if (alt < 1 || alt > 5) continue;
      const g = generate(alt);
      if (g) return g;
    }
    throw new Error(`Üreteç ${d} zorluğunda soru veremedi`);
  });
  return chunk(items);
}

/**
 * Yalnız sabit havuzdan (hazır sorular veya sözel banka): soruların hepsi kolaydan zora 10'arlı testlere bölünür;
 * 10'a tamamlanmayan artık sorular eşit aralıkla dışarıda kalır. 10'dan az soru varsa test yok.
 */
export function planPool(pool: readonly PoolItem[]): PlannedTest[] {
  const t = Math.floor(pool.length / TOPIC_TEST_LENGTH);
  const sorted = [...pool].sort((a, b) => a.difficulty - b.difficulty || a.ref.localeCompare(b.ref));
  return chunk(spread(sorted, t * TOPIC_TEST_LENGTH));
}

function chunk(items: readonly PoolItem[]): PlannedTest[] {
  const out: PlannedTest[] = [];
  for (let i = 0; i + TOPIC_TEST_LENGTH <= items.length; i += TOPIC_TEST_LENGTH) {
    const part = items.slice(i, i + TOPIC_TEST_LENGTH);
    const mean = part.reduce((s, p) => s + p.difficulty, 0) / part.length;
    out.push({
      number: out.length + 1,
      difficulty: Math.min(5, Math.max(1, Math.round(mean))),
      items: part.map((p) => p.ref),
    });
  }
  return out;
}
