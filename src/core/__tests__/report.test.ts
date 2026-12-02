import { newProfile, type Profile } from '../adaptive';
import { buildReport, weekdayLabel, type RawReport } from '../report';
import type { Skill } from '../types';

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
const noDaily = daily(Array(7).fill([0, 0]));

/** Sunucudaki skill_stats'ın karşılığı: verilen becerilere puan ve cevap sayısı. */
const profile = (stats: Partial<Record<Skill, [ability: number, attempts: number, correct?: number]>>): Profile => {
  const p = newProfile();
  for (const [skill, [ability, attempts, correct]] of Object.entries(stats) as [Skill, [number, number, number?]][])
    p[skill] = { ability, attempts, correct: correct ?? Math.round(attempts * 0.7) };
  return p;
};

test('gün etiketleri cihaz saat diliminden bağımsız', () => {
  expect(weekdayLabel('2026-12-02')).toBe('Çar');
  expect(weekdayLabel('2026-11-29')).toBe('Paz');
});

test('haftalık özet: toplamlar, oran, aktif gün', () => {
  const r = buildReport({ skills: [], daily: daily([[0, 0], [4, 3], [0, 0], [6, 3], [0, 0], [0, 0], [0, 0]]) }, newProfile(), 0);
  expect(r.week).toEqual({ attempts: 10, correct: 6, accuracy: 60, activeDays: 2 });
  expect(r.daily).toHaveLength(7);
  expect(r.daily[0].label).toBe('Per'); // 2026-11-26
});

test('hiç cevap yoksa oranlar null, odak yok', () => {
  const r = buildReport({ skills: [], daily: noDaily }, newProfile(), 0);
  expect(r.week.accuracy).toBeNull();
  expect(r.focus).toBeNull();
  expect(r.skills.every((s) => s.attempts === 0 && s.accuracy === null)).toBe(true);
});

test('odak: doğru oranı değil beceri puanı (oranlar eşitken puanı düşük olan)', () => {
  // Uyarlama ~%70 başarı hedeflediği için oranlar eşitlenir; zayıflık puanda görünür.
  const r = buildReport(
    { skills: [stat('matrix', 10, 7), stat('memory', 10, 7)], daily: noDaily },
    profile({ matrix: [3.5, 10], memory: [1.8, 10] }),
    0,
  );
  expect(r.focus).toBe('memory');
});

test('odak: banka boşken sözel önerilmez', () => {
  const p = profile({ verbal: [1.0, 6], matrix: [3.0, 5], number: [2.5, 5] });
  expect(buildReport({ skills: [], daily: noDaily }, p, 0).focus).toBe('number');
});

test('odak: banka doluyken sözel önerilebilir', () => {
  const p = profile({ verbal: [1.0, 6], matrix: [3.0, 5], number: [2.5, 5] });
  expect(buildReport({ skills: [], daily: noDaily }, p, 12).focus).toBe('verbal');
});

test('odak: yetersiz veri (3+ cevaplı tek beceri) → öneri yok', () => {
  const p = profile({ memory: [1.0, 8], matrix: [3.0, 2] });
  expect(buildReport({ skills: [], daily: noDaily }, p, 0).focus).toBeNull();
});

test('odak: banka boşken sözel dışlanınca tek aday kalırsa öneri yok', () => {
  const p = profile({ verbal: [1.0, 5], number: [2.5, 4] });
  expect(buildReport({ skills: [], daily: noDaily }, p, 0).focus).toBeNull();
  expect(buildReport({ skills: [], daily: noDaily }, p, 5).focus).toBe('verbal');
});

test('odak: doğru oranı daha yüksek ama beceri puanı daha düşük olan seçilir', () => {
  const r = buildReport(
    { skills: [stat('memory', 10, 9), stat('matrix', 10, 5)], daily: noDaily },
    profile({ memory: [1.5, 10, 9], matrix: [4.0, 10, 5] }),
    0,
  );
  expect(r.focus).toBe('memory');
});

test('0/N doğru: accuracy null değil 0 döner', () => {
  const r = buildReport(
    { skills: [stat('memory', 5, 0)], daily: daily([[5, 0], [0, 0], [0, 0], [0, 0], [0, 0], [0, 0], [0, 0]]) },
    newProfile(),
    0,
  );
  expect(r.week.accuracy).toBe(0);
  expect(r.skills.find((s) => s.skill === 'memory')?.accuracy).toBe(0);
});

test('gidiş: son dönem önceki dönemden 10+ puan farklıysa yükseliş/düşüş', () => {
  const r = buildReport(
    {
      skills: [
        stat('pattern', 10, 7, 5, 5), // önce 2/5=%40, şimdi 5/5=%100 → up
        stat('matrix', 10, 5, 5, 1), // önce 4/5=%80, şimdi 1/5=%20 → down
        stat('memory', 10, 5, 5, 3), // önce %40, şimdi %60 → up (tam 20)
        stat('mirror', 10, 6, 5, 3), // önce %60, şimdi %60 → flat
        stat('rotation', 4, 2, 2, 1), // yetersiz veri → null
      ],
      daily: noDaily,
    },
    newProfile(),
    0,
  );
  const trend = Object.fromEntries(r.skills.map((s) => [s.skill, s.trend]));
  expect(trend).toMatchObject({ pattern: 'up', matrix: 'down', memory: 'up', mirror: 'flat', rotation: null, verbal: null });
});

test('sunucudan gelen bilinmeyen beceri sessizce atlanır', () => {
  const r = buildReport({ skills: [stat('eski_beceri', 5, 5)], daily: noDaily }, newProfile(), 0);
  expect(r.skills.some((s) => (s.skill as string) === 'eski_beceri')).toBe(false);
});
