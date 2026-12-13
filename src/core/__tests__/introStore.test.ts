import AsyncStorage from '@react-native-async-storage/async-storage';

import { introStore } from '../storage';

jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

beforeEach(async () => {
  jest.restoreAllMocks();
  await AsyncStorage.clear();
});

describe('introStore (tanıtım görüldü mü, cihazda)', () => {
  it('ilk açılışta görülmedi', async () => {
    await expect(introStore.load()).resolves.toBe(false);
  });

  it('kaydedince sonraki açılışta görüldü', async () => {
    await introStore.save();
    await expect(introStore.load()).resolves.toBe(true);
  });

  it('okuma hatası açılışı takmaz: görülmedi sayılır', async () => {
    jest.spyOn(AsyncStorage, 'getItem').mockRejectedValueOnce(new Error('disk'));
    await expect(introStore.load()).resolves.toBe(false);
  });

  it('yazma hatası sessiz geçer', async () => {
    jest.spyOn(AsyncStorage, 'setItem').mockRejectedValueOnce(new Error('disk'));
    await expect(introStore.save()).resolves.toBeUndefined();
  });
});
