import { EXAM_SECONDS, remainingSeconds } from '../exam';

const START = 1_700_000_000_000;

describe('remainingSeconds', () => {
  test('başlangıçta tam süreyi döndürür', () => {
    expect(remainingSeconds(START, START, EXAM_SECONDS)).toBe(EXAM_SECONDS);
  });

  test('61.9 saniye sonra tam saniyeyi aşağı yuvarlar', () => {
    expect(remainingSeconds(START, START + 61_900, EXAM_SECONDS)).toBe(EXAM_SECONDS - 61);
  });

  test('arka planda 10 dakika geçince 600 saniye düşer', () => {
    expect(remainingSeconds(START, START + 10 * 60 * 1000, EXAM_SECONDS)).toBe(EXAM_SECONDS - 600);
  });

  test('süre dolunca ve aşılınca 0 döndürür, negatif olmaz', () => {
    expect(remainingSeconds(START, START + EXAM_SECONDS * 1000, EXAM_SECONDS)).toBe(0);
    expect(remainingSeconds(START, START + (EXAM_SECONDS + 300) * 1000, EXAM_SECONDS)).toBe(0);
  });

  test('saat geriye giderse toplam süreyi aşmaz', () => {
    expect(remainingSeconds(START, START - 500, EXAM_SECONDS)).toBe(EXAM_SECONDS);
    expect(remainingSeconds(START, START - 5 * 60 * 1000, EXAM_SECONDS)).toBe(EXAM_SECONDS);
  });
});
