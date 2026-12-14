import { authErrorMessage } from './authCode';
import type { StartMode } from './intro';

/**
 * Kayıt (`signUp`) yanıtının sınıflandırılması ve giriş ekranı mod kararları.
 * Saf TS → UI ve Supabase bağımlılığı olmadan birim test edilir.
 */
export const ALREADY_REGISTERED_MESSAGE = 'Bu e-postayla zaten bir hesap var.';

export type SignUpErrorLike = { code?: string; message: string };

export type SignUpDataLike = {
  session?: unknown | null;
  user?: { identities?: readonly unknown[] | null } | null;
};

export type SignUpOutcome =
  | { kind: 'signed_in' }
  | { kind: 'confirm_email' }
  | { kind: 'already_registered'; message: string }
  | { kind: 'error'; message: string };

/**
 * E-posta doğrulaması kapalıyken Supabase "User already registered" / `user_already_exists` hatası döner.
 */
export function isAlreadyRegisteredError(error: SignUpErrorLike): boolean {
  if (error.code === 'user_already_exists' || error.code === 'email_exists') return true;
  return /user already registered/i.test(error.message);
}

/**
 * `supabase.auth.signUp` sonucunu dört açık duruma indirger:
 * - Hata "zaten kayıtlı" ise veya e-posta doğrulaması açıkken hata dönmeden `user.identities` boş dizi geldiyse
 *   → `already_registered` (kullanıcıyı e-posta korunarak girişe yönlendirmek için).
 * - Oturum hemen açıldıysa → `signed_in`.
 * - Oturum açılmadıysa ve yeni kullanıcıysa → `confirm_email`.
 * - Diğer hatalar → `error` (Türkçe hata mesajıyla).
 */
export function classifySignUpResult(result: {
  data?: SignUpDataLike | null;
  error?: SignUpErrorLike | null;
}): SignUpOutcome {
  if (result.error) {
    if (isAlreadyRegisteredError(result.error)) {
      return { kind: 'already_registered', message: ALREADY_REGISTERED_MESSAGE };
    }
    return { kind: 'error', message: authErrorMessage(result.error.code, result.error.message) };
  }

  if (result.data?.session) {
    return { kind: 'signed_in' };
  }

  const identities = result.data?.user?.identities;
  if (Array.isArray(identities) && identities.length === 0) {
    return { kind: 'already_registered', message: ALREADY_REGISTERED_MESSAGE };
  }

  return { kind: 'confirm_email' };
}

/**
 * Giriş ekranı başlangıç modu: açık `mode` parametresi önceliklidir; parametresiz açılışta
 * bekletilen çocuk varsa kayıt (`up`), yoksa giriş (`in`) açılır.
 */
export function resolveInitialAuthMode(startMode: StartMode | null, hasPendingChild: boolean): StartMode {
  if (startMode !== null) return startMode;
  return hasPendingChild ? 'up' : 'in';
}

/**
 * `mode='in'` ekranındaki "Hesabınız yok mu? Kayıt olun" bağlantısı:
 * bekletilen çocuk yoksa önce çocuk tanıma adımına, varsa doğrudan kayıt moduna geçer.
 */
export function resolveSignUpSwitchTarget(hasPendingChild: boolean): 'up' | 'child-setup' {
  return hasPendingChild ? 'up' : 'child-setup';
}
