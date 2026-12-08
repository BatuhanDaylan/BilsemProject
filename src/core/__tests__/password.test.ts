import { isStrongEnough, MIN_PASSWORD_LENGTH } from '../password';

describe('yeni şifre kuralı', () => {
  test('en az 8 karakter', () => {
    expect(MIN_PASSWORD_LENGTH).toBe(8);
    expect(isStrongEnough('1234567')).toBe(false);
    expect(isStrongEnough('12345678')).toBe(true);
    expect(isStrongEnough('')).toBe(false);
  });
});
