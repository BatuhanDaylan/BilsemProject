/**
 * Giriş/kayıt ekranı adım mantığı (saf TypeScript — React/Supabase bağımlılığı yok).
 * Yöntem seçimi ('methods') ile e-posta formu ('email') arasındaki geçiş kurallarını belirler.
 */
export type AuthStep = 'methods' | 'email';

export type AuthModeLike = 'in' | 'up' | 'forgot' | 'reset' | 'confirm';

export type QuickMethodLike = 'apple' | 'google';

export type EmailBackAction =
  | { type: 'to_methods' }
  | { type: 'to_mode'; mode: 'in' }
  | { type: 'none' };

const isMethodSelectableMode = (mode: AuthModeLike): boolean => mode === 'in' || mode === 'up';

/** Ekran ilk açıldığında hangi adımda başlanacağını belirler. */
export function resolveInitialAuthStep(
  mode: AuthModeLike,
  hasQuickMethods: boolean,
  hasConfigError = false,
): AuthStep {
  if (!isMethodSelectableMode(mode)) return 'email';
  if (hasConfigError || !hasQuickMethods) return 'email';
  return 'methods';
}

/** Mevcut duruma göre gerçekte gösterilmesi gereken adımı hesaplar. */
export function effectiveAuthStep(
  step: AuthStep,
  mode: AuthModeLike,
  hasQuickMethods: boolean,
): AuthStep {
  if (!isMethodSelectableMode(mode)) return 'email';
  if (!hasQuickMethods) return 'email';
  return step;
}

/** E-posta adımındaki geri butonunun yapacağı işlemi belirler. */
export function resolveEmailBackAction(
  mode: AuthModeLike,
  hasQuickMethods: boolean,
): EmailBackAction {
  if (mode === 'forgot' || mode === 'reset' || mode === 'confirm') {
    return { type: 'to_mode', mode: 'in' };
  }
  return hasQuickMethods ? { type: 'to_methods' } : { type: 'none' };
}

/** Yöntem seçimi adımındaki e-posta butonunun metni. */
export function emailMethodButtonLabel(mode: 'in' | 'up'): string {
  return mode === 'up' ? 'E-posta ile hesap oluştur' : 'E-posta ile giriş yap';
}

const PROVIDER_NAME: Record<QuickMethodLike, string> = {
  apple: 'Apple',
  google: 'Google',
};

/** Yöntem seçimi adımındaki hızlı giriş butonunun metni. */
export function quickMethodButtonLabel(method: QuickMethodLike, mode: 'in' | 'up'): string {
  const provider = PROVIDER_NAME[method];
  return mode === 'up' ? `${provider} ile devam et` : `${provider} ile giriş yap`;
}

/** Hızlı giriş yöntemi henüz kullanılamıyorken gösterilecek uyarı başlığı ve mesajı. */
export function quickMethodUnavailableNotice(
  method: QuickMethodLike,
  enabled: boolean,
): { title: string; message: string } {
  if (!enabled) {
    const provider = PROVIDER_NAME[method];
    return {
      title: `${provider} ile giriş yakında`,
      message: `${provider} ile hızlı giriş yakında açılacak. Şimdilik e-posta ile devam edebilirsiniz.`,
    };
  }
  return {
    title: 'Hızlı giriş',
    message: 'Bu giriş yöntemi henüz hazır değil.',
  };
}

export const EDGE_SWIPE_MAX_START_X = 44;
const EDGE_SWIPE_MIN_START_DX = 12;
const EDGE_SWIPE_HORIZONTAL_RATIO = 1.5;
const EDGE_SWIPE_COMMIT_DX = 60;
const EDGE_SWIPE_FLICK_DX = 28;
const EDGE_SWIPE_FLICK_VX = 0.35;

/** iOS sol kenardan sağa geri kaydırma hareketi mi başladı? (Dikey kaydırma ve metin seçimiyle çakışmaz.) */
export function isEdgeSwipeStart(startX: number, dx: number, dy: number): boolean {
  return startX <= EDGE_SWIPE_MAX_START_X && dx > EDGE_SWIPE_MIN_START_DX && dx > Math.abs(dy) * EDGE_SWIPE_HORIZONTAL_RATIO;
}

/** Sol kenar kaydırması bırakılınca geri dönülmeli mi? */
export function shouldCommitEdgeSwipe(dx: number, vx: number): boolean {
  return dx > EDGE_SWIPE_COMMIT_DX || (dx > EDGE_SWIPE_FLICK_DX && vx > EDGE_SWIPE_FLICK_VX);
}
