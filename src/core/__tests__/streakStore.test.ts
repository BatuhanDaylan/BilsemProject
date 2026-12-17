import AsyncStorage from '@react-native-async-storage/async-storage';

import { clearAllProfiles, clearProfile, loadStreak, saveStreak } from '../storage';

jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

beforeEach(async () => {
  jest.restoreAllMocks();
  await AsyncStorage.clear();
});

describe('seri önbelleği (çocuk başına)', () => {
  it('kaydedilen seri okunur, çocuklar ayrı', async () => {
    await saveStreak('a', { lastDay: '2026-12-17', count: 3 });
    await expect(loadStreak('a')).resolves.toEqual({ lastDay: '2026-12-17', count: 3 });
    await expect(loadStreak('b')).resolves.toBeNull();
  });

  it('bozuk kayıt ve okuma hatası null', async () => {
    await AsyncStorage.setItem('bilsem.streak.v1.a', '{bozuk');
    await expect(loadStreak('a')).resolves.toBeNull();
    jest.spyOn(AsyncStorage, 'getItem').mockRejectedValueOnce(new Error('disk'));
    await expect(loadStreak('a')).resolves.toBeNull();
  });

  it('yazma hatası sessiz geçer', async () => {
    jest.spyOn(AsyncStorage, 'setItem').mockRejectedValueOnce(new Error('disk'));
    await expect(saveStreak('a', { lastDay: '2026-12-17', count: 1 })).resolves.toBeUndefined();
  });

  it('çocuk ya da hesap silinince seri de silinir', async () => {
    await saveStreak('a', { lastDay: '2026-12-17', count: 3 });
    await saveStreak('b', { lastDay: '2026-12-17', count: 2 });
    await clearProfile('a');
    await expect(loadStreak('a')).resolves.toBeNull();
    await expect(loadStreak('b')).resolves.not.toBeNull();
    await clearAllProfiles();
    await expect(loadStreak('b')).resolves.toBeNull();
  });
});
