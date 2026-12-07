/** Yeni şifre kuralı (kayıt, sıfırlama, değiştirme). Supabase panelindeki "Minimum password length" ile aynı olmalı. */
export const MIN_PASSWORD_LENGTH = 8;

export const isStrongEnough = (password: string) => password.length >= MIN_PASSWORD_LENGTH;
