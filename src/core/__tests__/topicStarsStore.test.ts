import AsyncStorage from '@react-native-async-storage/async-storage';

import { clearAllProfiles, clearProfile, introStore, loadTopicStars, saveTopicStars } from '../storage';
import type { TopicStars } from '../topicTest';

jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

beforeEach(async () => {
  jest.restoreAllMocks();
  await AsyncStorage.clear();
});

describe('topicStarsStore (konu testi yıldızları, çocuk başına cihaz kaydı)', () => {
  it('kayıt yokken boş nesne döner', async () => {
    await expect(loadTopicStars('a')).resolves.toEqual({});
  });

  it('kaydedilen yıldızları aynı biçimde okur ve doğru anahtarı kullanır', async () => {
    const sample: TopicStars = { pattern: 3, shadow: 2, verbal: 1 };
    await saveTopicStars('a', sample);

    await expect(loadTopicStars('a')).resolves.toEqual(sample);
    await expect(AsyncStorage.getItem('bilsem.topicStars.v1.a')).resolves.toBe(JSON.stringify(sample));
  });

  it('iki çocuğun yıldızlarını ayrı tutar', async () => {
    await saveTopicStars('a', { pattern: 3, matrix: 2 });
    await expect(loadTopicStars('b')).resolves.toEqual({});

    await saveTopicStars('b', { pattern: 1, memory: 3 });
    await expect(loadTopicStars('a')).resolves.toEqual({ pattern: 3, matrix: 2 });
    await expect(loadTopicStars('b')).resolves.toEqual({ pattern: 1, memory: 3 });
  });

  it('bozuk JSON için boş nesne döner, geçersiz alanları ayıklar', async () => {
    await AsyncStorage.setItem('bilsem.topicStars.v1.a', '{bozuk-json');
    await expect(loadTopicStars('a')).resolves.toEqual({});

    await AsyncStorage.setItem(
      'bilsem.topicStars.v1.a',
      JSON.stringify({ pattern: 7, nope: 2, mirror: -1, shadow: 2 }),
    );
    await expect(loadTopicStars('a')).resolves.toEqual({ shadow: 2 });
  });

  it('getItem hatası çökmez: boş nesne döner', async () => {
    jest.spyOn(AsyncStorage, 'getItem').mockRejectedValueOnce(new Error('disk'));
    await expect(loadTopicStars('a')).resolves.toEqual({});
  });

  it('setItem hatası sessiz geçer', async () => {
    jest.spyOn(AsyncStorage, 'setItem').mockRejectedValueOnce(new Error('disk'));
    await expect(saveTopicStars('a', { pattern: 2 })).resolves.toBeUndefined();
  });

  it('clearProfile yalnız ilgili çocuğun konu yıldızlarını siler', async () => {
    await saveTopicStars('a', { pattern: 3 });
    await saveTopicStars('b', { mirror: 2 });

    await clearProfile('a');

    await expect(loadTopicStars('a')).resolves.toEqual({});
    await expect(loadTopicStars('b')).resolves.toEqual({ mirror: 2 });
  });

  it('clearAllProfiles tüm çocukların konu yıldızlarını siler, tanıtım kaydına dokunmaz', async () => {
    await saveTopicStars('a', { pattern: 3 });
    await saveTopicStars('b', { cubes: 1 });
    await introStore.save();

    await clearAllProfiles();

    await expect(loadTopicStars('a')).resolves.toEqual({});
    await expect(loadTopicStars('b')).resolves.toEqual({});
    await expect(introStore.load()).resolves.toBe(true);
  });
});
