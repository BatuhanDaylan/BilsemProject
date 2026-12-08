import { resetPassword, type ResetDeps } from '../passwordReset';

type Err = { code?: string; message: string } | null;

function setup(verifyError: Err = null, updateError: Err = null) {
  const calls: string[] = [];
  const notes: [string, string][] = [];
  const deps: ResetDeps = {
    verify: async () => {
      calls.push('verify');
      return { error: verifyError };
    },
    updatePassword: async () => {
      calls.push('update');
      return { error: updateError };
    },
    signOut: async () => {
      calls.push('signOut');
    },
    notify: (title, message) => notes.push([title, message]),
  };
  return { deps, calls, notes };
}

describe('resetPassword: kod doğrulanınca ekran kapanır, sonuç kalıcı uyarıyla bildirilir', () => {
  test('kısa şifrede kod hiç doğrulanmaz (yoksa veli eski şifreyle içeri alınır)', async () => {
    const t = setup();
    expect(await resetPassword(t.deps, 'a@b.c', '123456', '1234567')).toBe('Yeni şifre en az 8 karakter olmalı.');
    expect(t.calls).toEqual([]);
  });

  test('yanlış kod: ekranda kalır, satır içi mesaj döner, şifre denenmez', async () => {
    const t = setup({ code: 'otp_expired', message: 'x' });
    expect(await resetPassword(t.deps, 'a@b.c', '123456', 'yenisifre')).toMatch(/süresi dolmuş/);
    expect(t.calls).toEqual(['verify']);
    expect(t.notes).toEqual([]);
  });

  test('şifre kaydedilemezse çıkış yapılır ve neden uyarıyla söylenir', async () => {
    const t = setup(null, { code: 'same_password', message: 'x' });
    expect(await resetPassword(t.deps, 'a@b.c', '123456', 'eskisifre')).toBeNull();
    expect(t.calls).toEqual(['verify', 'update', 'signOut']);
    expect(t.notes).toHaveLength(1);
    expect(t.notes[0][1]).toMatch(/farklı/);
  });

  test('çıkış reddedilse bile uyarı gösterilir ve hata fırlatılmaz', async () => {
    const t = setup(null, { code: 'same_password', message: 'x' });
    t.deps.signOut = async () => {
      t.calls.push('signOut');
      throw new Error('ağ hatası');
    };
    expect(await resetPassword(t.deps, 'a@b.c', '123456', 'eskisifre')).toBeNull();
    expect(t.calls).toEqual(['verify', 'update', 'signOut']);
    expect(t.notes).toHaveLength(1);
    expect(t.notes[0][0]).toBe('Şifre değiştirilemedi');
    expect(t.notes[0][1]).toMatch(/farklı/);
  });

  test('başarı: şifre değişti uyarısı, çıkış yok', async () => {
    const t = setup();
    expect(await resetPassword(t.deps, 'a@b.c', '123456', 'yenisifre')).toBeNull();
    expect(t.calls).toEqual(['verify', 'update']);
    expect(t.notes[0][0]).toMatch(/değiştirildi/);
  });
});
