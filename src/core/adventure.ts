import type { Stars } from './topicTest';

/** Macera yolundaki toplam durak sayısı. */
export const STOP_COUNT = 30;
/** Her duraktaki soru sayısı. */
export const STOP_LENGTH = 5;

/** 5 soruluk durakta doğru sayısına göre kazanılan yıldız: 5 → 3, 4 → 2, 2–3 → 1, 0–1 → 0. */
export function stopStars(correct: number): Stars {
  if (correct >= 5) return 3;
  if (correct >= 4) return 2;
  if (correct >= 2) return 1;
  return 0;
}

/** Macera yolu durumu: `reached` açık en yüksek durak (1 tabanlı), `stars` durak başına en iyi yıldız. */
export type AdventureState = { reached: number; stars: Record<number, Stars> };

export const initialAdventure: AdventureState = { reached: 1, stars: {} };

/**
 * Açık bir durağın tamamlanmasını işler:
 * - Durak açık değilse veya aralık dışındaysa aynı nesneyi döner.
 * - `stars[stop]` yalnızca yükselirse güncellenir (ilk tamamlamada 0 yıldız da kaydedilir).
 * - `stop === s.reached` ise sıradaki durak açılır (en fazla `STOP_COUNT`).
 * - Hiçbir şey değişmezse aynı nesneyi döner.
 */
export function completeStop(s: AdventureState, stop: number, stars: Stars): AdventureState {
  if (!Number.isInteger(stop) || stop < 1 || stop > s.reached || stop > STOP_COUNT) return s;
  const prev = s.stars[stop];
  const nextStars = prev === undefined ? stars : (Math.max(prev, stars) as Stars);
  const starsChanged = prev === undefined || nextStars > prev;
  const nextReached = stop === s.reached ? Math.min(stop + 1, STOP_COUNT) : s.reached;
  const reachedChanged = nextReached !== s.reached;
  if (!starsChanged && !reachedChanged) return s;
  return {
    reached: nextReached,
    stars: starsChanged ? { ...s.stars, [stop]: nextStars } : s.stars,
  };
}

/** Cihaz önbelleğinden gelen güvenilmez macera kaydını doğrular; bozuk alanları temizler. */
export function sanitizeAdventure(raw: unknown): AdventureState {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { reached: initialAdventure.reached, stars: {} };
  }
  const { reached, stars } = raw as { reached?: unknown; stars?: unknown };
  const safeReached =
    typeof reached === 'number' && Number.isInteger(reached) && reached >= 1 && reached <= STOP_COUNT ? reached : 1;
  const safeStars: Record<number, Stars> = {};
  if (stars && typeof stars === 'object' && !Array.isArray(stars)) {
    for (const [k, v] of Object.entries(stars as Record<string, unknown>)) {
      const n = Number(k);
      if (!Number.isInteger(n) || n < 1 || n > STOP_COUNT || String(n) !== k) continue;
      if (typeof v !== 'number' || !Number.isInteger(v) || v < 0 || v > 3) continue;
      safeStars[n] = (v === 0 ? 0 : v) as Stars;
    }
  }
  return { reached: safeReached, stars: safeStars };
}

/** Rota parametresinden durak numarası (1..STOP_COUNT); geçersizse null. */
export function parseStop(raw: unknown): number | null {
  const n = typeof raw === 'string' && /^\d+$/.test(raw) ? Number(raw) : NaN;
  return Number.isInteger(n) && n >= 1 && n <= STOP_COUNT ? n : null;
}
