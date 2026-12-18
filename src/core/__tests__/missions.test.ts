import {
  MISSIONS,
  addMissionEvent,
  isMissionDone,
  missionForDay,
  missionProgress,
  missionText,
  sanitizeMissionCounts,
  type Mission,
  type MissionCounts,
} from '../missions';

describe('MISSIONS ve missionForDay', () => {
  it('MISSIONS beklenen 8 görevi doğru sırada içerir', () => {
    expect(MISSIONS).toEqual([
      { kind: 'questions', target: 3 },
      { kind: 'questions', target: 5 },
      { kind: 'stops', target: 1 },
      { kind: 'stops', target: 2 },
      { kind: 'topicTests', target: 1 },
      { kind: 'topicTests', target: 2 },
      { kind: 'exams', target: 1 },
      { kind: 'perfectStops', target: 1 },
    ]);
  });

  it('aynı gün her çağrıda aynı görevi döner ve MISSIONS içinden biridir', () => {
    const m1 = missionForDay('2026-12-17');
    const m2 = missionForDay('2026-12-17');
    expect(m1).toEqual(m2);
    expect(MISSIONS).toContainEqual(m1);
  });

  it('60 farklı gün içinde en az 4 farklı görev çıkar', () => {
    const seen = new Set<string>();
    const start = Date.parse('2026-01-01T00:00:00Z');
    for (let i = 0; i < 60; i++) {
      const day = new Date(start + i * 86_400_000).toISOString().slice(0, 10);
      const m = missionForDay(day);
      expect(MISSIONS).toContainEqual(m);
      seen.add(`${m.kind}:${m.target}`);
    }
    expect(seen.size).toBeGreaterThanOrEqual(4);
  });
});

describe('addMissionEvent', () => {
  it('null durumda gün için sıfırdan başlatır ve ilgili olayı 1 yapar', () => {
    expect(addMissionEvent(null, '2026-12-17', 'questions')).toEqual({
      day: '2026-12-17',
      questions: 1,
      stops: 0,
      topicTests: 0,
      exams: 0,
      perfectStops: 0,
    });
  });

  it('aynı günde olayları biriktirir, eski nesneyi değiştirmez', () => {
    const c1 = addMissionEvent(null, '2026-12-17', 'stops');
    const c2 = addMissionEvent(c1, '2026-12-17', 'perfectStops');
    const c3 = addMissionEvent(c2, '2026-12-17', 'stops');
    expect(c1).toEqual({ day: '2026-12-17', questions: 0, stops: 1, topicTests: 0, exams: 0, perfectStops: 0 });
    expect(c3).toEqual({ day: '2026-12-17', questions: 0, stops: 2, topicTests: 0, exams: 0, perfectStops: 1 });
  });

  it('gün değişince önceki sayaçları sıfırlar', () => {
    const yesterday: MissionCounts = {
      day: '2026-12-16',
      questions: 9,
      stops: 3,
      topicTests: 2,
      exams: 1,
      perfectStops: 1,
    };
    expect(addMissionEvent(yesterday, '2026-12-17', 'exams')).toEqual({
      day: '2026-12-17',
      questions: 0,
      stops: 0,
      topicTests: 0,
      exams: 1,
      perfectStops: 0,
    });
  });
});

describe('missionProgress', () => {
  const m: Mission = { kind: 'questions', target: 3 };
  const today = '2026-12-17';

  it('kayıt null veya başka güne aitse current 0 ve done false', () => {
    expect(missionProgress(m, null, today)).toEqual({ current: 0, target: 3, done: false });
    const otherDay: MissionCounts = {
      day: '2026-12-16',
      questions: 5,
      stops: 2,
      topicTests: 2,
      exams: 1,
      perfectStops: 1,
    };
    expect(missionProgress(m, otherDay, today)).toEqual({ current: 0, target: 3, done: false });
  });

  it('aynı günde ilerlemeyi döner, target üstünde current target ile sınırlanır', () => {
    const base: MissionCounts = { day: today, questions: 2, stops: 0, topicTests: 0, exams: 0, perfectStops: 0 };
    expect(missionProgress(m, base, today)).toEqual({ current: 2, target: 3, done: false });
    expect(missionProgress(m, { ...base, questions: 3 }, today)).toEqual({ current: 3, target: 3, done: true });
    expect(missionProgress(m, { ...base, questions: 7 }, today)).toEqual({ current: 3, target: 3, done: true });
  });
});

describe('isMissionDone', () => {
  const today = '2026-12-17';
  const m = missionForDay(today);
  const zero: MissionCounts = {
    day: today,
    questions: 0,
    stops: 0,
    topicTests: 0,
    exams: 0,
    perfectStops: 0,
  };

  it('kayıt null veya başka güne aitse false döner', () => {
    expect(isMissionDone(null, today)).toBe(false);
    const otherDay: MissionCounts = {
      day: '2026-12-16',
      questions: 99,
      stops: 99,
      topicTests: 99,
      exams: 99,
      perfectStops: 99,
    };
    expect(isMissionDone(otherDay, today)).toBe(false);
  });

  it('günün görevinin hedefine ulaşınca true, altında veya başka olayda false döner', () => {
    expect(isMissionDone({ ...zero, [m.kind]: m.target - 1 }, today)).toBe(false);
    const otherKind = m.kind === 'questions' ? 'stops' : 'questions';
    expect(isMissionDone({ ...zero, [otherKind]: 99 }, today)).toBe(false);
    expect(isMissionDone({ ...zero, [m.kind]: m.target }, today)).toBe(true);
    expect(isMissionDone({ ...zero, [m.kind]: m.target + 2 }, today)).toBe(true);
  });
});

describe('missionText', () => {
  it.each<[Mission, string]>([
    [{ kind: 'questions', target: 3 }, '3 soru çöz'],
    [{ kind: 'questions', target: 5 }, '5 soru çöz'],
    [{ kind: 'stops', target: 1 }, '1 durak geç'],
    [{ kind: 'stops', target: 2 }, '2 durak geç'],
    [{ kind: 'topicTests', target: 1 }, '1 konu testi bitir'],
    [{ kind: 'topicTests', target: 2 }, '2 konu testi bitir'],
    [{ kind: 'exams', target: 1 }, '1 deneme bitir'],
    [{ kind: 'perfectStops', target: 1 }, 'Bir durağı 3 yıldızla bitir'],
  ])('%o → %s', (mission, expected) => {
    expect(missionText(mission)).toBe(expected);
  });
});

describe('sanitizeMissionCounts', () => {
  const valid: MissionCounts = {
    day: '2026-12-17',
    questions: 3,
    stops: 1,
    topicTests: 0,
    exams: 1,
    perfectStops: 0,
  };

  it.each<unknown>([
    null,
    undefined,
    'abc',
    42,
    [],
    {},
    { ...valid, day: 123 },
    { ...valid, day: '17-12-2026' },
    { ...valid, day: '2026-12-17T00:00:00Z' },
    { ...valid, questions: -1 },
    { ...valid, stops: 1.5 },
    { ...valid, topicTests: Number.NaN },
    { ...valid, exams: Number.POSITIVE_INFINITY },
    { ...valid, perfectStops: '1' },
    { day: '2026-12-17', questions: 1, stops: 0, topicTests: 0, exams: 0 },
  ])('bozuk veri (%p) → null', (raw) => {
    expect(sanitizeMissionCounts(raw)).toBeNull();
  });

  it('geçerli veriyi fazla alanları atarak döner', () => {
    expect(sanitizeMissionCounts({ ...valid, extra: true })).toEqual(valid);
  });
});
