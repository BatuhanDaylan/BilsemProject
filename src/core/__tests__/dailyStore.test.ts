import AsyncStorage from '@react-native-async-storage/async-storage';

import { clearAllProfiles, clearProfile, introStore, loadDaily, saveDaily } from '../storage';

jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

beforeEach(async () => {
  jest.restoreAllMocks();
  await AsyncStorage.clear();
});

describe('dailyStore (günlük soru sayacı, çocuk başına cihaz önbelleği)', () => {
  it('kayıt yokken null döner', async () => {
    await expect(loadDaily('a')).resolves.toBeNull();
  });

  it('kaydedilen günlük sayacı aynı biçimde okur ve doğru anahtarı kullanır', async () => {
    const sample = { day: '2026-12-16', count: 4 };
    await saveDaily('a', sample);

    await expect(loadDaily('a')).resolves.toEqual(sample);
    await expect(AsyncStorage.getItem('bilsem.daily.v1.a')).resolves.toBe(JSON.stringify(sample));
  });

  it('iki çocuğun sayaçlarını ayrı tutar', async () => {
    await saveDaily('a', { day: '2026-12-16', count: 6 });
    await expect(loadDaily('b')).resolves.toBeNull();

    await saveDaily('b', { day: '2026-12-16', count: 2 });
    await expect(loadDaily('a')).resolves.toEqual({ day: '2026-12-16', count: 6 });
    await expect(loadDaily('b')).resolves.toEqual({ day: '2026-12-16', count: 2 });
  });

  it('bozuk JSON veya geçersiz biçimde null döner', async () => {
    await AsyncStorage.setItem('bilsem.daily.v1.a', '{bozuk-json');
    await expect(loadDaily('a')).resolves.toBeNull();

    await AsyncStorage.setItem('bilsem.daily.v1.a', JSON.stringify({ day: 5, count: -3 }));
    await expect(loadDaily('a')).resolves.toBeNull();
  });

  it('getItem hatası çökmez: null döner', async () => {
    jest.spyOn(AsyncStorage, 'getItem').mockRejectedValueOnce(new Error('disk'));
    await expect(loadDaily('a')).resolves.toBeNull();
  });

  it('setItem hatası sessiz geçer', async () => {
    jest.spyOn(AsyncStorage, 'setItem').mockRejectedValueOnce(new Error('disk'));
    await expect(saveDaily('a', { day: '2026-12-16', count: 1 })).resolves.toBeUndefined();
  });

  it('clearProfile yalnız ilgili çocuğun günlük kaydını siler', async () => {
    await saveDaily('a', { day: '2026-12-16', count: 5 });
    await saveDaily('b', { day: '2026-12-16', count: 3 });

    await clearProfile('a');

    await expect(loadDaily('a')).resolves.toBeNull();
    await expect(loadDaily('b')).resolves.toEqual({ day: '2026-12-16', count: 3 });
  });

  it('clearAllProfiles tüm çocukların günlük kayıtlarını siler, tanıtım kaydına dokunmaz', async () => {
    await saveDaily('a', { day: '2026-12-16', count: 5 });
    await saveDaily('b', { day: '2026-12-16', count: 8 });
    await introStore.save();

    await clearAllProfiles();

    await expect(loadDaily('a')).resolves.toBeNull();
    await expect(loadDaily('b')).resolves.toBeNull();
    await expect(introStore.load()).resolves.toBe(true);
  });
});
