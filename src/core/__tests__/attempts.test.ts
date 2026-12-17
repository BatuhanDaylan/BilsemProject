import { initialAttempt, isFinished, MAX_TRIES, pickOption } from '../attempts';

const ANSWER = 2;

describe('pickOption (iki şans)', () => {
  test('iki şans var', () => {
    expect(MAX_TRIES).toBe(2);
  });

  test('ilk seçim doğru → çözüldü, ilk deneme doğru', () => {
    const s = pickOption(initialAttempt, ANSWER, ANSWER);
    expect(s).toEqual({ wrong: [], solved: true, revealed: false, firstTryCorrect: true });
    expect(isFinished(s)).toBe(true);
  });

  test('ilk yanlış → aynı soruda kalır, doğru gösterilmez', () => {
    const s = pickOption(initialAttempt, 0, ANSWER);
    expect(s).toEqual({ wrong: [0], solved: false, revealed: false, firstTryCorrect: false });
    expect(isFinished(s)).toBe(false);
  });

  test('ilk yanlış, sonra doğru → çözüldü ama ilk deneme yanlış sayılır', () => {
    const s = pickOption(pickOption(initialAttempt, 0, ANSWER), ANSWER, ANSWER);
    expect(s).toEqual({ wrong: [0], solved: true, revealed: false, firstTryCorrect: false });
  });

  test('iki yanlış → doğru gösterilir', () => {
    const s = pickOption(pickOption(initialAttempt, 0, ANSWER), 1, ANSWER);
    expect(s).toEqual({ wrong: [0, 1], solved: false, revealed: true, firstTryCorrect: false });
    expect(isFinished(s)).toBe(true);
  });

  test('soluk (zaten yanlış) karta tekrar basmak ikinci şansı harcamaz', () => {
    const once = pickOption(initialAttempt, 0, ANSWER);
    expect(pickOption(once, 0, ANSWER)).toBe(once);
  });

  test('bitmiş soruda seçim yok sayılır (çift dokunma)', () => {
    const solved = pickOption(initialAttempt, ANSWER, ANSWER);
    expect(pickOption(solved, 1, ANSWER)).toBe(solved);
    const revealed = pickOption(pickOption(initialAttempt, 0, ANSWER), 1, ANSWER);
    expect(pickOption(revealed, ANSWER, ANSWER)).toBe(revealed);
  });
});
