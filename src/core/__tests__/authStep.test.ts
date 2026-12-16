import {
  EDGE_SWIPE_MAX_START_X,
  effectiveAuthStep,
  emailMethodButtonLabel,
  isEdgeSwipeStart,
  quickMethodButtonLabel,
  quickMethodUnavailableNotice,
  resolveEmailBackAction,
  resolveInitialAuthStep,
  shouldCommitEdgeSwipe,
  type AuthModeLike,
} from '../authStep';

describe('resolveInitialAuthStep', () => {
  it('in ve up modlarında hızlı yöntem varken ve yapılandırma hatası yokken "methods" döner', () => {
    expect(resolveInitialAuthStep('in', true)).toBe('methods');
    expect(resolveInitialAuthStep('up', true)).toBe('methods');
    expect(resolveInitialAuthStep('in', true, false)).toBe('methods');
    expect(resolveInitialAuthStep('up', true, false)).toBe('methods');
  });

  it('hızlı yöntem yoksa in ve up modlarında doğrudan "email" döner', () => {
    expect(resolveInitialAuthStep('in', false)).toBe('email');
    expect(resolveInitialAuthStep('up', false)).toBe('email');
  });

  it('yapılandırma hatası varsa hızlı yöntem olsa bile "email" döner', () => {
    expect(resolveInitialAuthStep('in', true, true)).toBe('email');
    expect(resolveInitialAuthStep('up', true, true)).toBe('email');
    expect(resolveInitialAuthStep('in', false, true)).toBe('email');
  });

  it.each<AuthModeLike>(['forgot', 'reset', 'confirm'])(
    '%s modunda her koşulda "email" döner',
    (mode) => {
      expect(resolveInitialAuthStep(mode, true, false)).toBe('email');
      expect(resolveInitialAuthStep(mode, false, false)).toBe('email');
      expect(resolveInitialAuthStep(mode, true, true)).toBe('email');
    },
  );
});

describe('effectiveAuthStep', () => {
  it('in ve up modlarında hızlı yöntem varken verilen adımı korur', () => {
    expect(effectiveAuthStep('methods', 'in', true)).toBe('methods');
    expect(effectiveAuthStep('email', 'in', true)).toBe('email');
    expect(effectiveAuthStep('methods', 'up', true)).toBe('methods');
    expect(effectiveAuthStep('email', 'up', true)).toBe('email');
  });

  it('hızlı yöntem yoksa step "methods" olsa bile "email" döner', () => {
    expect(effectiveAuthStep('methods', 'in', false)).toBe('email');
    expect(effectiveAuthStep('methods', 'up', false)).toBe('email');
    expect(effectiveAuthStep('email', 'in', false)).toBe('email');
  });

  it.each<AuthModeLike>(['forgot', 'reset', 'confirm'])(
    '%s modunda step ne olursa olsun "email" döner',
    (mode) => {
      expect(effectiveAuthStep('methods', mode, true)).toBe('email');
      expect(effectiveAuthStep('email', mode, true)).toBe('email');
      expect(effectiveAuthStep('methods', mode, false)).toBe('email');
    },
  );
});

describe('resolveEmailBackAction', () => {
  it.each<AuthModeLike>(['forgot', 'reset', 'confirm'])(
    '%s modunda hızlı yöntemden bağımsız giriş moduna döner',
    (mode) => {
      expect(resolveEmailBackAction(mode, true)).toEqual({ type: 'to_mode', mode: 'in' });
      expect(resolveEmailBackAction(mode, false)).toEqual({ type: 'to_mode', mode: 'in' });
    },
  );

  it('in ve up modlarında hızlı yöntem varsa yöntem seçimine döner', () => {
    expect(resolveEmailBackAction('in', true)).toEqual({ type: 'to_methods' });
    expect(resolveEmailBackAction('up', true)).toEqual({ type: 'to_methods' });
  });

  it('in ve up modlarında hızlı yöntem yoksa geri eylemi yoktur', () => {
    expect(resolveEmailBackAction('in', false)).toEqual({ type: 'none' });
    expect(resolveEmailBackAction('up', false)).toEqual({ type: 'none' });
  });
});

describe('emailMethodButtonLabel', () => {
  it('giriş ve kayıt modlarına göre doğru etiketleri döner', () => {
    expect(emailMethodButtonLabel('in')).toBe('E-posta ile giriş yap');
    expect(emailMethodButtonLabel('up')).toBe('E-posta ile hesap oluştur');
  });
});

describe('quickMethodButtonLabel', () => {
  it('Apple ve Google için giriş ve kayıt etiketlerini döner', () => {
    expect(quickMethodButtonLabel('apple', 'in')).toBe('Apple ile giriş yap');
    expect(quickMethodButtonLabel('apple', 'up')).toBe('Apple ile devam et');
    expect(quickMethodButtonLabel('google', 'in')).toBe('Google ile giriş yap');
    expect(quickMethodButtonLabel('google', 'up')).toBe('Google ile devam et');
  });
});

describe('quickMethodUnavailableNotice', () => {
  it('devre dışıyken sağlayıcıya özel yakında uyarısı döner', () => {
    expect(quickMethodUnavailableNotice('apple', false)).toEqual({
      title: 'Apple ile giriş yakında',
      message: 'Apple ile hızlı giriş yakında açılacak. Şimdilik e-posta ile devam edebilirsiniz.',
    });
    expect(quickMethodUnavailableNotice('google', false)).toEqual({
      title: 'Google ile giriş yakında',
      message: 'Google ile hızlı giriş yakında açılacak. Şimdilik e-posta ile devam edebilirsiniz.',
    });
  });

  it('etkinken henüz hazır değil uyarısı döner', () => {
    expect(quickMethodUnavailableNotice('apple', true)).toEqual({
      title: 'Hızlı giriş',
      message: 'Bu giriş yöntemi henüz hazır değil.',
    });
    expect(quickMethodUnavailableNotice('google', true)).toEqual({
      title: 'Hızlı giriş',
      message: 'Bu giriş yöntemi henüz hazır değil.',
    });
  });
});

describe('iOS kenardan geri kaydırma kararları', () => {
  it('kenar eşiği sabiti 44 pikseldir ve sınırda doğru çalışır', () => {
    expect(EDGE_SWIPE_MAX_START_X).toBe(44);
    expect(isEdgeSwipeStart(EDGE_SWIPE_MAX_START_X, 15, 0)).toBe(true);
    expect(isEdgeSwipeStart(EDGE_SWIPE_MAX_START_X + 1, 15, 0)).toBe(false);
  });

  it('sol kenardan başlayan belirgin sağa kaydırmayı yakalar', () => {
    expect(isEdgeSwipeStart(16, 20, 4)).toBe(true);
    expect(isEdgeSwipeStart(44, 15, 0)).toBe(true);
  });

  it('ekran ortasından başlayan veya dikey baskın kaydırmayı reddeder', () => {
    expect(isEdgeSwipeStart(120, 30, 0)).toBe(false);
    expect(isEdgeSwipeStart(10, 20, 20)).toBe(false);
    expect(isEdgeSwipeStart(10, -20, 0)).toBe(false);
    expect(isEdgeSwipeStart(10, 8, 0)).toBe(false);
  });

  it('yeterli mesafe veya hızlı savurmada geri dönüşü onaylar', () => {
    expect(shouldCommitEdgeSwipe(70, 0.1)).toBe(true);
    expect(shouldCommitEdgeSwipe(32, 0.5)).toBe(true);
    expect(shouldCommitEdgeSwipe(40, 0.1)).toBe(false);
    expect(shouldCommitEdgeSwipe(20, 0.9)).toBe(false);
  });
});
