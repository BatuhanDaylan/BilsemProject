/*
 * Veli girişi: e-postayla gelen 6 haneli kod (şifre sıfırlama + e-posta onayı) ve Supabase hata mesajları.
 * Saf TS → birim test edilir. Kod uzunluğu Supabase panelindeki "Email OTP length" ile aynı olmalı (6).
 */
export const CODE_LENGTH = 6;

/** E-postadan kopyalanan "123 456" / "123-456" gibi girişleri yalnızca rakama indirger. */
export const normalizeCode = (input: string) => input.replace(/\D/g, '');

export const isValidCode = (code: string) => new RegExp(`^\\d{${CODE_LENGTH}}$`).test(code);

const MESSAGES: Record<string, string> = {
  invalid_credentials: 'E-posta veya şifre hatalı.',
  user_already_exists: 'Bu e-posta ile zaten bir hesap var. Giriş yapmayı deneyebilirsiniz.',
  weak_password: 'Şifre çok zayıf; en az 8 karakter kullanın.',
  email_address_invalid: 'Geçerli bir e-posta adresi girin.',
  validation_failed: 'Geçerli bir e-posta adresi girin.',
  over_request_rate_limit: 'Çok fazla deneme yapıldı; biraz sonra tekrar deneyin.',
  over_email_send_rate_limit: 'Kısa sürede çok fazla e-posta istendi; biraz sonra tekrar deneyin.',
  otp_expired: 'Kod hatalı veya süresi dolmuş. Yeni kod isteyip tekrar deneyin.',
  email_not_confirmed: 'E-posta adresiniz henüz onaylanmadı. E-postanıza gelen kodu girin.',
  same_password: 'Yeni şifre eskisinden farklı olmalı.',
};

/** Supabase hata kodunu Türkçe mesaja çevirir; bilinmeyen kodda sunucunun mesajı gösterilir. */
export const authErrorMessage = (code: string | undefined, fallback: string) => (code && MESSAGES[code]) || fallback;
