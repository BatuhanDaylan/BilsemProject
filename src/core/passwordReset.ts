import { authErrorMessage } from './authCode';
import { isStrongEnough, MIN_PASSWORD_LENGTH } from './password';

/*
 * Şifre sıfırlamanın son adımı. Dikkat: kod doğrulanınca Supabase oturum açar ve kök düzen giriş ekranını HEMEN
 * kapatır; yeni şifre bundan sonra kaydedilir. Bu yüzden sonuç ekran içi mesajla değil, kapanmayan bir uyarıyla
 * (notify) bildirilir; şifre kaydedilemezse veli eski şifreyle içeride kalmasın diye çıkış yapılır.
 */
type AuthError = { code?: string; message: string } | null;
export type ResetDeps = {
  verify: (email: string, code: string) => Promise<{ error: AuthError }>;
  updatePassword: (password: string) => Promise<{ error: AuthError }>;
  signOut: () => Promise<unknown>;
  notify: (title: string, message: string) => void;
};

/** Ekranda gösterilecek hata mesajını döner; ekran kapanacaksa (kod doğrulandıysa) null. */
export async function resetPassword(deps: ResetDeps, email: string, code: string, password: string): Promise<string | null> {
  if (!isStrongEnough(password)) return `Yeni şifre en az ${MIN_PASSWORD_LENGTH} karakter olmalı.`;
  const { error } = await deps.verify(email, code);
  if (error) return authErrorMessage(error.code, error.message);

  const { error: updateError } = await deps.updatePassword(password);
  if (updateError) {
    try {
      await deps.signOut();
    } catch {
      /* Çıkış başarısız olsa da uyarıyı göster. */
    }
    deps.notify(
      'Şifre değiştirilemedi',
      `${authErrorMessage(updateError.code, updateError.message)} "Şifremi unuttum" ile tekrar deneyin.`,
    );
    return null;
  }
  deps.notify('Şifreniz değiştirildi', 'Yeni şifrenizle giriş yaptınız.');
  return null;
}
