import { suggestEmail } from '../emailSuggest';

describe('suggestEmail: yaygın sağlayıcı yazım hatası', () => {
  test('yakın yazımı düzeltir', () => {
    expect(suggestEmail('ali@gmial.com')).toBe('ali@gmail.com');
    expect(suggestEmail('ali@gmail.con')).toBe('ali@gmail.com');
    expect(suggestEmail('ali@gmail.co')).toBe('ali@gmail.com');
    expect(suggestEmail('ali@gmial.con')).toBe('ali@gmail.com');
    expect(suggestEmail('ali@hotmial.com')).toBe('ali@hotmail.com');
    expect(suggestEmail('ali@hotmal.com')).toBe('ali@hotmail.com');
    expect(suggestEmail('ali@outlok.com')).toBe('ali@outlook.com');
    expect(suggestEmail('ali@hotmail.com.rt')).toBe('ali@hotmail.com.tr');
    expect(suggestEmail('  Ali@GMIAL.com ')).toBe('Ali@gmail.com');
  });

  test('doğru veya bilinmeyen alan adında öneri yok', () => {
    expect(suggestEmail('ali@gmail.com')).toBeNull();
    expect(suggestEmail('ali@hotmail.com.tr')).toBeNull();
    expect(suggestEmail('ali@okul.k12.tr')).toBeNull();
    expect(suggestEmail('ali@meb.gov.tr')).toBeNull();
  });

  test('gerçek ama popüler birine benzeyen alan adları düzeltilmez', () => {
    for (const domain of [
      'mail.com',
      'me.com',
      'ymail.com',
      'email.com',
      'ms.com',
      'abn.com',
      'lime.com',
      'cloud.com',
      'msn.com',
      'live.com',
    ]) {
      expect(suggestEmail(`ali@${domain}`)).toBeNull();
    }
  });

  test('geçerli ülke uzantısı "düzeltilmez"', () => {
    for (const domain of ['yahoo.ca', 'hotmail.ca', 'live.ca', 'hotmail.com.br', 'outlook.com.au', 'gmail.de']) {
      expect(suggestEmail(`ali@${domain}`)).toBeNull();
    }
  });

  test('eksik adreste öneri yok', () => {
    expect(suggestEmail('ali')).toBeNull();
    expect(suggestEmail('@gmial.com')).toBeNull();
    expect(suggestEmail('ali@')).toBeNull();
    expect(suggestEmail('ali@gmail')).toBeNull();
    expect(suggestEmail('')).toBeNull();
  });
});
