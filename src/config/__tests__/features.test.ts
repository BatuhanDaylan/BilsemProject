import {
  FEATURES,
  isGuestLoginEnabled,
  isQuickLoginEnabled,
  quickLoginMethods,
  type Features,
  type QuickLoginState,
} from '../features';

const withQuick = (apple: QuickLoginState, google: QuickLoginState): Features => ({
  ...FEATURES,
  quickLogin: { apple, google },
});

describe('quickLoginMethods', () => {
  it('varsayılan ayarda ikisi de "soon" olduğu için görünür sıra: apple, google', () => {
    expect(quickLoginMethods(FEATURES)).toEqual(['apple', 'google']);
  });

  it('ikisi de "on" iken sıra: apple, google', () => {
    expect(quickLoginMethods(withQuick('on', 'on'))).toEqual(['apple', 'google']);
  });

  it('ikisi de "off" iken boş liste döner', () => {
    expect(quickLoginMethods(withQuick('off', 'off'))).toEqual([]);
  });

  it('yalnızca "off" olmayanlar döner ("on" ve "soon" görünür)', () => {
    expect(quickLoginMethods(withQuick('off', 'on'))).toEqual(['google']);
    expect(quickLoginMethods(withQuick('soon', 'off'))).toEqual(['apple']);
    expect(quickLoginMethods(withQuick('off', 'soon'))).toEqual(['google']);
    expect(quickLoginMethods(withQuick('on', 'off'))).toEqual(['apple']);
    expect(quickLoginMethods(withQuick('on', 'soon'))).toEqual(['apple', 'google']);
    expect(quickLoginMethods(withQuick('soon', 'on'))).toEqual(['apple', 'google']);
  });
});

describe('isQuickLoginEnabled', () => {
  it('varsayılan "soon" durumunda OAuth tetiklenmez (false döner)', () => {
    expect(isQuickLoginEnabled(FEATURES, 'apple')).toBe(false);
    expect(isQuickLoginEnabled(FEATURES, 'google')).toBe(false);
  });

  it('yalnızca "on" iken true, "soon" ve "off" iken false döner', () => {
    expect(isQuickLoginEnabled(withQuick('on', 'soon'), 'apple')).toBe(true);
    expect(isQuickLoginEnabled(withQuick('on', 'soon'), 'google')).toBe(false);
    expect(isQuickLoginEnabled(withQuick('off', 'on'), 'apple')).toBe(false);
    expect(isQuickLoginEnabled(withQuick('off', 'on'), 'google')).toBe(true);
    expect(isQuickLoginEnabled(withQuick('off', 'off'), 'apple')).toBe(false);
    expect(isQuickLoginEnabled(withQuick('off', 'off'), 'google')).toBe(false);
  });
});

describe('FEATURES', () => {
  it('hızlı giriş varsayılan olarak ikisi de "soon"', () => {
    expect(FEATURES.quickLogin).toEqual({ apple: 'soon', google: 'soon' });
  });

  it('konu anlatımı tanıtımda "yakında"', () => {
    expect(FEATURES.introTopicLessons).toBe('soon');
  });

  it('misafir girişi arka uç hazır olana kadar kapalı', () => {
    expect(FEATURES.guestLogin).toBe(false);
  });
});

describe('isGuestLoginEnabled', () => {
  it('bugünkü ayarla misafir girişi kapalı', () => {
    expect(isGuestLoginEnabled(FEATURES)).toBe(false);
  });

  it('anahtar açılınca true, kapalıyken false döner', () => {
    expect(isGuestLoginEnabled({ ...FEATURES, guestLogin: true })).toBe(true);
    expect(isGuestLoginEnabled({ ...FEATURES, guestLogin: false })).toBe(false);
  });
});
