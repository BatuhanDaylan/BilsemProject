/** Günlük hedef serisi: hedefin (10 soru) üst üste tamamlandığı İstanbul günleri. */
export type DayStreak = { lastDay: string; count: number };

const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;
const DAY_MS = 86_400_000;

/** `YYYY-MM-DD` gününden bir önceki gün. */
export function previousDayKey(day: string): string {
  return new Date(Date.parse(`${day}T00:00:00Z`) - DAY_MS).toISOString().slice(0, 10);
}

/** Hedefin tamamlandığı günü işler: aynı gün değişmez, ardışık gün +1, arada boşluk varsa 1'den başlar. */
export function recordGoalDay(state: DayStreak | null, day: string): DayStreak {
  if (!state) return { lastDay: day, count: 1 };
  if (state.lastDay === day) return state;
  if (state.lastDay === previousDayKey(day)) return { lastDay: day, count: state.count + 1 };
  return { lastDay: day, count: 1 };
}

/** Bugün gösterilecek seri: son tamamlanan gün bugün ya da dünse sürer, daha eskiyse 0. */
export function currentDayStreak(state: DayStreak | null, today: string): number {
  if (!state) return 0;
  return state.lastDay === today || state.lastDay === previousDayKey(today) ? state.count : 0;
}

/** Cihaz önbelleğinden gelen güvenilmez kaydı doğrular; bozuksa null. */
export function sanitizeDayStreak(raw: unknown): DayStreak | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const { lastDay, count } = raw as { lastDay?: unknown; count?: unknown };
  if (typeof lastDay !== 'string' || !DAY_RE.test(lastDay)) return null;
  if (typeof count !== 'number' || !Number.isInteger(count) || count < 1) return null;
  return { lastDay, count };
}
