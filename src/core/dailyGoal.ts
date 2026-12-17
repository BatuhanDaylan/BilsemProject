export const DAILY_GOAL = 10;

/** Günlük soru sayacı (`day`: `YYYY-MM-DD`, İstanbul günü). */
export type DailyCount = { day: string; count: number };

const ISTANBUL_OFFSET_MS = 3 * 3_600_000;
const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;

/** Verilen anın İstanbul gün anahtarını (`YYYY-MM-DD`, sabit UTC+3) döner. */
export function istanbulDayKey(now: Date): string {
  return new Date(now.getTime() + ISTANBUL_OFFSET_MS).toISOString().slice(0, 10);
}

/** Kayıt bugüne aitse sayıyı, değilse veya boşsa 0 döner. */
export function todayCount(state: DailyCount | null, now: Date): number {
  if (!state) return 0;
  return state.day === istanbulDayKey(now) ? state.count : 0;
}

/** Aynı günde sayacı 1 artırır; gün değiştiyse veya kayıt yoksa bugün için 1 başlatır. */
export function addAnswer(state: DailyCount | null, now: Date): DailyCount {
  const day = istanbulDayKey(now);
  if (state && state.day === day) {
    return { day, count: state.count + 1 };
  }
  return { day, count: 1 };
}

/** Önbellekten yüklenen kayıtla yükleme bitmeden gelen canlı cevapları birleştirir. */
export function mergeDaily(loaded: DailyCount | null, live: DailyCount | null): DailyCount | null {
  if (!loaded) return live;
  if (!live) return loaded;
  if (loaded.day === live.day) {
    return { day: loaded.day, count: loaded.count + live.count };
  }
  return loaded.day > live.day ? loaded : live;
}

/** Cihaz önbelleğinden gelen güvenilmez veriyi doğrular; bozuksa null döner. */
export function sanitizeDaily(raw: unknown): DailyCount | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const { day, count } = raw as { day?: unknown; count?: unknown };
  if (typeof day !== 'string' || !DAY_RE.test(day)) return null;
  if (typeof count !== 'number' || !Number.isFinite(count) || !Number.isInteger(count) || count < 0) return null;
  return { day, count };
}

/** Günlük hedef kartı için metin, düğme etiketi, tamamlanma durumu ve doluluk değeri. */
export function goalView(count: number): { message: string; cta: string; done: boolean; filled: number } {
  const safe = Math.max(0, count);
  const done = safe >= DAILY_GOAL;
  const filled = Math.min(safe, DAILY_GOAL);
  const message = done
    ? 'Bugünkü hedefini tamamladın! İstersen devam edebilirsin.'
    : safe === 0
      ? `Bugün ${DAILY_GOAL} soru çözelim!`
      : `Harika! ${DAILY_GOAL - safe} soru kaldı.`;
  const cta = done ? 'Devam et' : 'Çalışmaya başla';
  return { message, cta, done, filled };
}
