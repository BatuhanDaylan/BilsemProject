import type { PendingChild } from './pendingChild';
import type { PostAuthChild, PostAuthResult } from './postAuth';

/**
 * Oturum sonrası çocuk çözümleme (bootstrap) durumunun UI'dan bağımsız görünümü.
 * `SessionProvider`'daki `BootstrapState` ile yapısal olarak uyumludur.
 */
export type HomeBootstrapState<C extends PostAuthChild = PostAuthChild> =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'done'; result: PostAuthResult<C> };

export type HomeGateDecision =
  | { kind: 'home' }
  | { kind: 'loading' }
  | { kind: 'redirect'; href: '/child-setup' | '/children' }
  | { kind: 'retry_load' }
  | { kind: 'retry_pending'; pending: PendingChild };

/**
 * Ana sayfa (`index.tsx`) kapı kararı: seçili çocuk varsa ana sayfa; yoksa bootstrap durumuna göre
 * yükleme, yönlendirme (`/child-setup` veya `/children`) ya da kurtarma kartı döner.
 */
export function homeGateDecision<C extends PostAuthChild = PostAuthChild>(
  hasChild: boolean,
  bootstrap: HomeBootstrapState<C>,
): HomeGateDecision {
  if (hasChild) return { kind: 'home' };
  if (bootstrap.status !== 'done') return { kind: 'loading' };

  switch (bootstrap.result.action) {
    case 'ready':
      // `resolvePostAuth` çocuğu seçti; state yansıyana kadar yanlış yönlendirme/hata gösterme.
      return { kind: 'loading' };
    case 'child_setup':
      return { kind: 'redirect', href: '/child-setup' };
    case 'choose_child':
      return { kind: 'redirect', href: '/children' };
    case 'retry_load':
      return { kind: 'retry_load' };
    case 'retry_pending':
      return { kind: 'retry_pending', pending: bootstrap.result.pending };
  }
}

/** Bekletilen çocuk profili sunucuya kaydedilemediğinde gösterilecek açıklama metni. */
export function retryPendingMessage(childName: string): string {
  return `Hesabınız oluşturuldu! ${childName} profilini kaydetmek için internet bağlantınızı kontrol edip tekrar deneyin.`;
}
