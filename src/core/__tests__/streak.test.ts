import { currentStreak } from '../streak';

const ans = (flags: boolean[]) => flags.map((correct) => ({ correct }));

test('boş dizide seri 0', () => {
  expect(currentStreak([])).toBe(0);
});

test('hepsi doğruysa toplam uzunluğu döndürür', () => {
  expect(currentStreak(ans([true]))).toBe(1);
  expect(currentStreak(ans([true, true, true, true, true]))).toBe(5);
});

test('sonda yanlış varsa seri sıfırlanır', () => {
  expect(currentStreak(ans([false]))).toBe(0);
  expect(currentStreak(ans([true, true, true, false]))).toBe(0);
});

test('ortada yanlış varsa yalnızca son kesintisiz doğruları sayar', () => {
  expect(currentStreak(ans([true, true, false, true, true, true]))).toBe(3);
  expect(currentStreak(ans([false, true, false, true]))).toBe(1);
});
