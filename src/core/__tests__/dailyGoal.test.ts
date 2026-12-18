import {
  addAnswer,
  DAILY_GOAL,
  goalView,
  istanbulDayKey,
  mergeDaily,
  sanitizeDaily,
  todayCount,
  type DailyCount,
} from '../dailyGoal';

describe('istanbulDayKey', () => {
  test('UTC 20:59 İstanbul 23:59 olarak aynı gün, UTC 21:00 ertesi gün', () => {
    expect(istanbulDayKey(new Date('2026-12-16T20:59:00Z'))).toBe('2026-12-16');
    expect(istanbulDayKey(new Date('2026-12-16T21:00:00Z'))).toBe('2026-12-17');
  });

  test('yaz aylarında da sabit UTC+3 uygular (yaz saati yok)', () => {
    expect(istanbulDayKey(new Date('2026-07-15T20:59:59Z'))).toBe('2026-07-15');
    expect(istanbulDayKey(new Date('2026-07-15T21:00:00Z'))).toBe('2026-07-16');
  });
});

describe('todayCount', () => {
  test('aynı günde sayıyı döner, ertesi günde ve null durumda 0 döner', () => {
    const state: DailyCount = { day: '2026-12-16', count: 4 };
    const noonIstanbul = new Date('2026-12-16T09:00:00Z'); // 12:00 İstanbul
    const nextDayMidnightIstanbul = new Date('2026-12-16T21:00:00Z'); // 17 Aralık 00:00 İstanbul
    const nextDayNoonIstanbul = new Date('2026-12-17T09:00:00Z');

    expect(todayCount(state, noonIstanbul)).toBe(4);
    expect(todayCount(state, nextDayMidnightIstanbul)).toBe(0);
    expect(todayCount(state, nextDayNoonIstanbul)).toBe(0);
    expect(todayCount(null, noonIstanbul)).toBe(0);
  });
});

describe('addAnswer', () => {
  const dec16Noon = new Date('2026-12-16T09:00:00Z');
  const dec17Noon = new Date('2026-12-17T09:00:00Z');

  test('null durumda bugün için 1 başlatır', () => {
    expect(addAnswer(null, dec16Noon)).toEqual({ day: '2026-12-16', count: 1 });
  });

  test('aynı günde sayıyı 1 artırır (hedef üstünde de artmaya devam eder)', () => {
    expect(addAnswer({ day: '2026-12-16', count: 4 }, dec16Noon)).toEqual({ day: '2026-12-16', count: 5 });
    expect(addAnswer({ day: '2026-12-16', count: 10 }, dec16Noon)).toEqual({ day: '2026-12-16', count: 11 });
  });

  test('eski günden gelen kaydı yeni günde 1 olarak sıfırlar', () => {
    expect(addAnswer({ day: '2026-12-16', count: 9 }, dec17Noon)).toEqual({ day: '2026-12-17', count: 1 });
  });
});

describe('mergeDaily', () => {
  test('aynı günde yüklenen ve canlı sayıları toplar', () => {
    const loaded: DailyCount = { day: '2026-12-16', count: 5 };
    const live: DailyCount = { day: '2026-12-16', count: 1 };
    expect(mergeDaily(loaded, live)).toEqual({ day: '2026-12-16', count: 6 });
  });

  test('farklı günlerde daha yeni günü seçer', () => {
    const older: DailyCount = { day: '2026-12-15', count: 5 };
    const newer: DailyCount = { day: '2026-12-16', count: 1 };
    expect(mergeDaily(older, newer)).toEqual(newer);
    expect(mergeDaily(newer, older)).toEqual(newer);
  });

  test('biri veya ikisi null ise diğeri (ya da null) döner', () => {
    const x: DailyCount = { day: '2026-12-16', count: 3 };
    expect(mergeDaily(null, x)).toEqual(x);
    expect(mergeDaily(x, null)).toEqual(x);
    expect(mergeDaily(null, null)).toBeNull();
  });
});

describe('sanitizeDaily', () => {
  test.each<unknown>([
    'abc',
    null,
    undefined,
    42,
    [],
    {},
    { count: -3, day: '2026-12-16' },
    { day: 5, count: 1 },
    { day: '2026-12-16', count: 1.5 },
    { day: '2026-12-16', count: Number.NaN },
    { day: '2026-12-16', count: Number.POSITIVE_INFINITY },
    { day: '2026-12-16', count: '3' },
    { day: '16-12-2026', count: 2 },
    { day: '2026-12-16T00:00:00Z', count: 2 },
  ])('bozuk veya geçersiz veri (%p) -> null', (raw) => {
    expect(sanitizeDaily(raw)).toBeNull();
  });

  test('geçerli nesneyi temiz biçimde döner', () => {
    expect(sanitizeDaily({ day: '2026-12-16', count: 0 })).toEqual({ day: '2026-12-16', count: 0 });
    expect(sanitizeDaily({ day: '2026-12-16', count: 7 })).toEqual({ day: '2026-12-16', count: 7 });
    expect(sanitizeDaily({ day: '2026-12-16', count: 4, extra: true })).toEqual({ day: '2026-12-16', count: 4 });
  });
});

describe('goalView', () => {
  test('DAILY_GOAL sabit olarak 10', () => {
    expect(DAILY_GOAL).toBe(10);
  });

  test('0 soruda başlangıç mesajı ve Çalışmaya başla', () => {
    expect(goalView(0)).toEqual({
      message: 'Bugün 10 soru çözelim!',
      cta: 'Çalışmaya başla',
      done: false,
      filled: 0,
    });
  });

  test('1-9 soru arasında kalan soru sayısını gösterir', () => {
    expect(goalView(3)).toEqual({
      message: 'Harika! 7 soru kaldı.',
      cta: 'Çalışmaya başla',
      done: false,
      filled: 3,
    });
    expect(goalView(9)).toEqual({
      message: 'Harika! 1 soru kaldı.',
      cta: 'Çalışmaya başla',
      done: false,
      filled: 9,
    });
  });

  test('10 ve üstü soruda tamamlandı mesajı, Devam et ve filled=10', () => {
    const expected = {
      message: 'Bugünkü hedefini tamamladın! İstersen devam edebilirsin.',
      cta: 'Devam et',
      done: true,
      filled: 10,
    };
    expect(goalView(10)).toEqual(expected);
    expect(goalView(14)).toEqual(expected);
  });
});
