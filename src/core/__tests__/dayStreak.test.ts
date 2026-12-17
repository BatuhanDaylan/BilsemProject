import { currentDayStreak, previousDayKey, recordGoalDay, sanitizeDayStreak } from '../dayStreak';

describe('previousDayKey', () => {
  it('ay ve yıl sınırını geçer', () => {
    expect(previousDayKey('2026-12-17')).toBe('2026-12-16');
    expect(previousDayKey('2026-03-01')).toBe('2026-02-28');
    expect(previousDayKey('2027-01-01')).toBe('2026-12-31');
  });
});

describe('recordGoalDay (hedef tamamlanan gün)', () => {
  it('ilk gün 1', () => {
    expect(recordGoalDay(null, '2026-12-17')).toEqual({ lastDay: '2026-12-17', count: 1 });
  });

  it('aynı gün ikinci kez artmaz', () => {
    const s = { lastDay: '2026-12-17', count: 3 };
    expect(recordGoalDay(s, '2026-12-17')).toBe(s);
  });

  it('ardışık gün +1', () => {
    expect(recordGoalDay({ lastDay: '2026-12-16', count: 3 }, '2026-12-17')).toEqual({ lastDay: '2026-12-17', count: 4 });
  });

  it('bir gün atlanınca 1den başlar', () => {
    expect(recordGoalDay({ lastDay: '2026-12-15', count: 5 }, '2026-12-17')).toEqual({ lastDay: '2026-12-17', count: 1 });
  });
});

describe('currentDayStreak (üst çubukta gösterilen)', () => {
  it('bugün tamamlandıysa sayı', () => {
    expect(currentDayStreak({ lastDay: '2026-12-17', count: 4 }, '2026-12-17')).toBe(4);
  });

  it('dün tamamlandıysa seri sürer (bugün henüz çözmedi)', () => {
    expect(currentDayStreak({ lastDay: '2026-12-16', count: 4 }, '2026-12-17')).toBe(4);
  });

  it('daha eskiyse 0', () => {
    expect(currentDayStreak({ lastDay: '2026-12-15', count: 4 }, '2026-12-17')).toBe(0);
    expect(currentDayStreak(null, '2026-12-17')).toBe(0);
  });
});

describe('sanitizeDayStreak', () => {
  it('bozuk kayıtlar null', () => {
    expect(sanitizeDayStreak('x')).toBeNull();
    expect(sanitizeDayStreak([])).toBeNull();
    expect(sanitizeDayStreak({ lastDay: 5, count: 1 })).toBeNull();
    expect(sanitizeDayStreak({ lastDay: '2026-12-17', count: 0 })).toBeNull();
    expect(sanitizeDayStreak({ lastDay: '2026-12-17', count: 1.5 })).toBeNull();
  });

  it('geçerli kayıt aynen', () => {
    expect(sanitizeDayStreak({ lastDay: '2026-12-17', count: 2 })).toEqual({ lastDay: '2026-12-17', count: 2 });
  });
});
