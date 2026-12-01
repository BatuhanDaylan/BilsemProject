import { formatClock } from '../format';

test('saniyeyi dk:sn biçiminde döndürür', () => {
  expect(formatClock(75)).toBe('1:15');
  expect(formatClock(5)).toBe('0:05');
  expect(formatClock(900)).toBe('15:00');
});

test('sıfır ve negatif değerler 0:00 döner', () => {
  expect(formatClock(0)).toBe('0:00');
  expect(formatClock(-1)).toBe('0:00');
  expect(formatClock(-75)).toBe('0:00');
});
