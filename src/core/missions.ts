export type Mission =
  | { kind: 'questions'; target: number }
  | { kind: 'stops'; target: number }
  | { kind: 'topicTests'; target: number }
  | { kind: 'exams'; target: number }
  | { kind: 'perfectStops'; target: number };

export const MISSIONS: readonly Mission[] = [
  { kind: 'questions', target: 3 },
  { kind: 'questions', target: 5 },
  { kind: 'stops', target: 1 },
  { kind: 'stops', target: 2 },
  { kind: 'topicTests', target: 1 },
  { kind: 'topicTests', target: 2 },
  { kind: 'exams', target: 1 },
  { kind: 'perfectStops', target: 1 },
];

export type MissionCounts = {
  day: string;
  questions: number;
  stops: number;
  topicTests: number;
  exams: number;
  perfectStops: number;
};

export type MissionEvent = 'questions' | 'stops' | 'topicTests' | 'exams' | 'perfectStops';

const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;

/** Verilen İstanbul günü (`YYYY-MM-DD`) için deterministik günlük görev seçer. */
export function missionForDay(dayKey: string): Mission {
  let hash = 0;
  for (let i = 0; i < dayKey.length; i++) {
    hash = (Math.imul(hash, 31) + dayKey.charCodeAt(i)) >>> 0;
  }
  return MISSIONS[hash % MISSIONS.length];
}

function emptyCounts(day: string): MissionCounts {
  return { day, questions: 0, stops: 0, topicTests: 0, exams: 0, perfectStops: 0 };
}

/** Aynı günde ilgili olayı 1 artırır; gün değiştiyse veya kayıt yoksa bugün için sıfırdan başlatır. */
export function addMissionEvent(c: MissionCounts | null, day: string, event: MissionEvent): MissionCounts {
  const base = c && c.day === day ? c : emptyCounts(day);
  return { ...base, [event]: base[event] + 1 };
}

/** Görevin bugünkü ilerlemesi: kayıt başka güne aitse 0, `current` en çok `target`. */
export function missionProgress(
  m: Mission,
  c: MissionCounts | null,
  day: string,
): { current: number; target: number; done: boolean } {
  const raw = c && c.day === day ? c[m.kind] : 0;
  const current = Math.max(0, Math.min(raw, m.target));
  return { current, target: m.target, done: raw >= m.target };
}

/** Verilen günün görevi sayaçlara göre tamamlandı mı. */
export function isMissionDone(c: MissionCounts | null, day: string): boolean {
  return missionProgress(missionForDay(day), c, day).done;
}

/** Görev kartında gösterilecek Türkçe metin. */
export function missionText(m: Mission): string {
  switch (m.kind) {
    case 'questions':
      return `${m.target} soru çöz`;
    case 'stops':
      return `${m.target} durak geç`;
    case 'topicTests':
      return `${m.target} konu testi bitir`;
    case 'exams':
      return `${m.target} deneme bitir`;
    case 'perfectStops':
      return 'Bir durağı 3 yıldızla bitir';
  }
}

const isNonNegInt = (v: unknown): v is number =>
  typeof v === 'number' && Number.isFinite(v) && Number.isInteger(v) && v >= 0;

/** Cihaz önbelleğinden gelen güvenilmez görev sayaçlarını doğrular; bozuksa null döner. */
export function sanitizeMissionCounts(raw: unknown): MissionCounts | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const { day, questions, stops, topicTests, exams, perfectStops } = raw as Record<string, unknown>;
  if (typeof day !== 'string' || !DAY_RE.test(day)) return null;
  if (
    !isNonNegInt(questions) ||
    !isNonNegInt(stops) ||
    !isNonNegInt(topicTests) ||
    !isNonNegInt(exams) ||
    !isNonNegInt(perfectStops)
  ) {
    return null;
  }
  return {
    day,
    questions: questions === 0 ? 0 : questions,
    stops: stops === 0 ? 0 : stops,
    topicTests: topicTests === 0 ? 0 : topicTests,
    exams: exams === 0 ? 0 : exams,
    perfectStops: perfectStops === 0 ? 0 : perfectStops,
  };
}
