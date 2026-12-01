import { buildReport, weekdayLabel, type RawReport } from '../report';

const stat = (skill: string, attempts: number, correct: number, recentAttempts = attempts, recentCorrect = correct) => ({
  skill,
  attempts,
  correct,
  recent_attempts: recentAttempts,
  recent_correct: recentCorrect,
  avg_difficulty: 2,
});

const daily = (counts: [number, number][]): RawReport['daily'] =>
  counts.map(([attempts, correct], i) => ({ day: `2026-11-${String(26 + i).padStart(2, '0')}`, attempts, correct }));

test('gün etiketleri cihaz saat diliminden bağımsız', () => {
  expect(weekdayLabel('2026-12-02')).toBe('Çar');
  expect(weekdayLabel('2026-11-29')).toBe('Paz');
});

test('haftalık özet: toplamlar, oran, aktif gün', () => {
  const r = buildReport({ skills: [], daily: daily([[0, 0], [4, 3], [0, 0], [6, 3], [0, 0], [0, 0], [0, 0]]) });
  expect(r.week).toEqual({ attempts: 10, correct: 6, accuracy: 60, activeDays: 2 });
  expect(r.daily).toHaveLength(7);
  expect(r.daily[0].label).toBe('Per'); // 2026-11-26
});

test('hiç cevap yoksa oranlar null, odak yok', () => {
  const r = buildReport({ skills: [], daily: daily(Array(7).fill([0, 0])) });
  expect(r.week.accuracy).toBeNull();
  expect(r.focus).toBeNull();
  expect(r.skills.every((s) => s.attempts === 0 && s.accuracy === null)).toBe(true);
});

test('odak: en az 5 cevaplı beceriler arasında en düşük oran', () => {
  const r = buildReport({
    skills: [stat('matrix', 10, 8), stat('memory', 6, 2), stat('number', 2, 0)], // number: az cevap → aday değil
    daily: daily(Array(7).fill([0, 0])),
  });
  expect(r.focus).toBe('memory');
  expect(r.skills.find((s) => s.skill === 'number')?.accuracy).toBe(0);
});

test('gidiş: son dönem önceki dönemden 10+ puan farklıysa yükseliş/düşüş', () => {
  const r = buildReport({
    skills: [
      stat('pattern', 10, 7, 5, 5), // önce 2/5=%40, şimdi 5/5=%100 → up
      stat('matrix', 10, 5, 5, 1), // önce 4/5=%80, şimdi 1/5=%20 → down
      stat('memory', 10, 5, 5, 3), // önce %40, şimdi %60 → up (tam 20)
      stat('mirror', 10, 6, 5, 3), // önce %60, şimdi %60 → flat
      stat('rotation', 4, 2, 2, 1), // yetersiz veri → null
    ],
    daily: daily(Array(7).fill([0, 0])),
  });
  const trend = Object.fromEntries(r.skills.map((s) => [s.skill, s.trend]));
  expect(trend).toMatchObject({ pattern: 'up', matrix: 'down', memory: 'up', mirror: 'flat', rotation: null, verbal: null });
});

test('sunucudan gelen bilinmeyen beceri sessizce atlanır', () => {
  const r = buildReport({ skills: [stat('eski_beceri', 5, 5)], daily: daily(Array(7).fill([0, 0])) });
  expect(r.skills.some((s) => (s.skill as string) === 'eski_beceri')).toBe(false);
});
