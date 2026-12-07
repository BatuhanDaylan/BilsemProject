import { authErrorMessage } from './authCode';
import { isStrongEnough, MIN_PASSWORD_LENGTH } from './password';

/*
 * Veli panelinden şifre değiştirme. Açık oturum tek başına yetmez (telefon başkasının elinde olabilir):
 * önce mevcut şifre doğrulanır. Başarıda diğer cihazlardaki oturumlar kapatılır (şifre çalındıysa koruma).
 */
type AuthError = { code?: string; message: string } | null;
export type ChangeDeps = {
  verifyCurrent: (password: string) => Promise<{ error: AuthError }>;
  update: (password: string) => Promise<{ error: AuthError }>;
  /** supabase-js sunucu hatasında fırlatmaz, `{ error }` döner. */
  signOutOthers: () => Promise<{ error: AuthError }>;
};

export type ChangeResult = { ok: true; othersSignedOut: boolean } | { ok: false; message: string };

export async function changePassword(deps: ChangeDeps, current: string, next: string): Promise<ChangeResult> {
  if (!current) return { ok: false, message: 'Mevcut şifrenizi girin.' };
  if (!isStrongEnough(next)) return { ok: false, message: `Yeni şifre en az ${MIN_PASSWORD_LENGTH} karakter olmalı.` };
  if (next === current) return { ok: false, message: 'Yeni şifre eskisinden farklı olmalı.' };

  const { error } = await deps.verifyCurrent(current);
  if (error) {
    const message = error.code === 'invalid_credentials' ? 'Mevcut şifre hatalı.' : authErrorMessage(error.code, error.message);
    return { ok: false, message };
  }

  const { error: updateError } = await deps.update(next);
  if (updateError) return { ok: false, message: authErrorMessage(updateError.code, updateError.message) };

  // Şifre değişti; diğer oturumlar kapatılamadıysa veliye söylenir (o cihazlarda açık kalabilirler).
  try {
    const { error: signOutError } = await deps.signOutOthers();
    return { ok: true, othersSignedOut: !signOutError };
  } catch {
    return { ok: true, othersSignedOut: false };
  }
}
