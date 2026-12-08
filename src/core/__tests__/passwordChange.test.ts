import { changePassword, type ChangeDeps } from '../passwordChange';

type Err = { code?: string; message: string } | null;

function setup(verifyError: Err = null, updateError: Err = null, signOutFails = false) {
  const calls: string[] = [];
  const deps: ChangeDeps = {
    verifyCurrent: async () => {
      calls.push('verify');
      return { error: verifyError };
    },
    update: async () => {
      calls.push('update');
      return { error: updateError };
    },
    signOutOthers: async () => {
      calls.push('signOutOthers');
      return { error: signOutFails ? { message: 'ağ' } : null };
    },
  };
  return { deps, calls };
}

describe('changePassword: veli panelinden şifre değiştirme', () => {
  test('kısa yeni şifrede hiçbir istek atılmaz', async () => {
    const t = setup();
    expect(await changePassword(t.deps, 'eskisifre', '1234567')).toEqual({
      ok: false,
      message: 'Yeni şifre en az 8 karakter olmalı.',
    });
    expect(t.calls).toEqual([]);
  });

  test('mevcut şifre boşsa istek atılmaz', async () => {
    const t = setup();
    expect(await changePassword(t.deps, '', 'yenisifre1')).toEqual({ ok: false, message: 'Mevcut şifrenizi girin.' });
    expect(t.calls).toEqual([]);
  });

  test('yeni şifre eskisiyle aynıysa istek atılmaz', async () => {
    const t = setup();
    expect(await changePassword(t.deps, 'aynisifre1', 'aynisifre1')).toEqual({
      ok: false,
      message: 'Yeni şifre eskisinden farklı olmalı.',
    });
    expect(t.calls).toEqual([]);
  });

  test('mevcut şifre yanlışsa yeni şifre kaydedilmez', async () => {
    const t = setup({ code: 'invalid_credentials', message: 'x' });
    expect(await changePassword(t.deps, 'yanlis', 'yenisifre1')).toEqual({ ok: false, message: 'Mevcut şifre hatalı.' });
    expect(t.calls).toEqual(['verify']);
  });

  test('mevcut şifre doğrulanamazsa (ağ, sınır) sunucu mesajı Türkçe gösterilir', async () => {
    const t = setup({ code: 'over_request_rate_limit', message: 'x' });
    expect(await changePassword(t.deps, 'eskisifre', 'yenisifre1')).toEqual({
      ok: false,
      message: 'Çok fazla deneme yapıldı; biraz sonra tekrar deneyin.',
    });
    expect(t.calls).toEqual(['verify']);
  });

  test('kaydetme hatası Türkçe mesajla döner, diğer oturumlar kapatılmaz', async () => {
    const t = setup(null, { code: 'weak_password', message: 'x' });
    expect(await changePassword(t.deps, 'eskisifre', 'yenisifre1')).toEqual({
      ok: false,
      message: 'Şifre çok zayıf; en az 8 karakter kullanın.',
    });
    expect(t.calls).toEqual(['verify', 'update']);
  });

  test('başarıda diğer cihazlardaki oturumlar kapatılır', async () => {
    const t = setup();
    expect(await changePassword(t.deps, 'eskisifre', 'yenisifre1')).toEqual({ ok: true, othersSignedOut: true });
    expect(t.calls).toEqual(['verify', 'update', 'signOutOthers']);
  });

  test('diğer oturumlar kapatılamazsa (hata döner) şifre değişmiştir ama bu söylenir', async () => {
    const t = setup(null, null, true);
    expect(await changePassword(t.deps, 'eskisifre', 'yenisifre1')).toEqual({ ok: true, othersSignedOut: false });
  });

  test('diğer oturumları kapatma isteği fırlatırsa da şifre değişmiştir', async () => {
    const t = setup();
    t.deps.signOutOthers = async () => {
      throw new Error('ağ');
    };
    expect(await changePassword(t.deps, 'eskisifre', 'yenisifre1')).toEqual({ ok: true, othersSignedOut: false });
  });
});
