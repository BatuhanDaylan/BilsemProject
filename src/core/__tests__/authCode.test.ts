import { authErrorMessage, isValidCode, normalizeCode } from '../authCode';

describe('normalizeCode: e-postadan kopyalanan kod', () => {
  test('boşluk ve tireler silinir', () => {
    expect(normalizeCode('123 456')).toBe('123456');
    expect(normalizeCode(' 123-456 ')).toBe('123456');
  });
  test('rakam olmayan her şey atılır', () => {
    expect(normalizeCode('Kod: 12a34b56')).toBe('123456');
  });
});

describe('isValidCode: tam 6 rakam', () => {
  test('6 rakam geçerli', () => expect(isValidCode('123456')).toBe(true));
  test('eksik, fazla veya harfli geçersiz', () => {
    expect(isValidCode('12345')).toBe(false);
    expect(isValidCode('1234567')).toBe(false);
    expect(isValidCode('12345a')).toBe(false);
    expect(isValidCode('')).toBe(false);
  });
});

describe('authErrorMessage: Supabase hata kodu → Türkçe', () => {
  test('mevcut giriş/kayıt hataları korunur', () => {
    expect(authErrorMessage('invalid_credentials', 'x')).toBe('E-posta veya şifre hatalı.');
    expect(authErrorMessage('weak_password', 'x')).toMatch(/en az 8 karakter/);
    expect(authErrorMessage('validation_failed', 'x')).toMatch(/geçerli.*e-posta/i);
  });
  test('kod akışı hataları Türkçe', () => {
    expect(authErrorMessage('otp_expired', 'x')).toMatch(/kod/i);
    expect(authErrorMessage('email_not_confirmed', 'x')).toMatch(/onay/i);
    expect(authErrorMessage('over_email_send_rate_limit', 'x')).toMatch(/biraz sonra/);
    expect(authErrorMessage('same_password', 'x')).toMatch(/farklı/);
  });
  test('bilinmeyen veya eksik kod → yedek mesaj', () => {
    expect(authErrorMessage('bilinmeyen_kod', 'Sunucu mesajı')).toBe('Sunucu mesajı');
    expect(authErrorMessage(undefined, 'Sunucu mesajı')).toBe('Sunucu mesajı');
  });
});
