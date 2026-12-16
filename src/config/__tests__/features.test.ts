import { FEATURES, quickLoginMethods, type Features } from '../features';

const withQuick = (apple: boolean, google: boolean): Features => ({
  ...FEATURES,
  quickLogin: { apple, google },
});

describe('quickLoginMethods', () => {
  it('bugünkü ayarla hızlı giriş yok (hesaplar açılmadı)', () => {
    expect(quickLoginMethods(FEATURES)).toEqual([]);
  });

  it('ikisi açıkken sıra: apple, google', () => {
    expect(quickLoginMethods(withQuick(true, true))).toEqual(['apple', 'google']);
  });

  it('yalnızca açık olan döner', () => {
    expect(quickLoginMethods(withQuick(false, true))).toEqual(['google']);
  });
});

describe('FEATURES', () => {
  it('hızlı giriş kazara açılmasın: ikisi de kapalı', () => {
    expect(FEATURES.quickLogin).toEqual({ apple: false, google: false });
  });

  it('konu anlatımı tanıtımda "yakında"', () => {
    expect(FEATURES.introTopicLessons).toBe('soon');
  });
});
