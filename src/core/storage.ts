import AsyncStorage from '@react-native-async-storage/async-storage';

import { newProfile, sanitizeProfile, type Profile } from './adaptive';
import { initialAdventure, sanitizeAdventure, type AdventureState } from './adventure';
import { sanitizeDaily, type DailyCount } from './dailyGoal';
import { sanitizeDayStreak, type DayStreak } from './dayStreak';
import { sanitizeExamBest, type ExamBest } from './exam';
import type { IntroStore } from './intro';
import { sanitizeMissionCounts, type MissionCounts } from './missions';
import { parsePendingChild, serializePendingChild, type PendingChildStore } from './pendingChild';
import { sanitizeTopicStars, type TopicStars } from './topicTest';
import { sanitizeResults, type TestResults } from './topicTests';
import { sanitizeVariantStats, type VariantStats } from './variantStats';

/** Çocuk başına cihaz önbelleği; asıl kayıt Supabase'te. */
const key = (childId: string) => `bilsem.profile.v1.${childId}`;
/** Ses aç/kapa ayarı: cihazda çocuk başına, testler arasında kalır. */
const soundKey = (childId: string) => `bilsem.sound.v1.${childId}`;
/** Soru tipi başarısı (variantStats.ts): cihaz önbelleği, asıl kaynak sunucudaki cevap günlüğü. */
const variantsKey = (childId: string) => `bilsem.variants.v1.${childId}`;
/** Günlük soru sayacı (dailyGoal.ts): cihazda çocuk başına, İstanbul günüyle. */
const dailyKey = (childId: string) => `bilsem.daily.v1.${childId}`;
/** Konu testi en iyi yıldızları (topicTest.ts): cihazda çocuk başına. */
const topicStarsKey = (childId: string) => `bilsem.topicStars.v1.${childId}`;
const testResultsKey = (childId: string) => `bilsem.testResults.v1.${childId}`;
/** Günlük hedef serisi (dayStreak.ts): cihazda çocuk başına. */
const streakKey = (childId: string) => `bilsem.streak.v1.${childId}`;
/** Numaralı denemelerin en iyi doğru sayıları (exam.ts): cihazda çocuk başına. */
const examBestKey = (childId: string) => `bilsem.examBest.v1.${childId}`;
/** Macera yolu ilerlemesi (adventure.ts): cihazda çocuk başına. */
const adventureKey = (childId: string) => `bilsem.adventure.v1.${childId}`;
/** Günlük görev sayaçları (missions.ts): cihazda çocuk başına, İstanbul günüyle. */
const missionsKey = (childId: string) => `bilsem.missions.v1.${childId}`;

export async function loadAdventure(childId: string): Promise<AdventureState> {
  try {
    const raw = await AsyncStorage.getItem(adventureKey(childId));
    return raw ? sanitizeAdventure(JSON.parse(raw)) : { reached: initialAdventure.reached, stars: {} };
  } catch {
    return { reached: initialAdventure.reached, stars: {} };
  }
}

export async function saveAdventure(childId: string, a: AdventureState): Promise<void> {
  try {
    await AsyncStorage.setItem(adventureKey(childId), JSON.stringify(a));
  } catch {
    // Yazılamazsa bu oturumda bellek içi macera durumu çalışır.
  }
}

export async function loadMissions(childId: string): Promise<MissionCounts | null> {
  try {
    const raw = await AsyncStorage.getItem(missionsKey(childId));
    return raw ? sanitizeMissionCounts(JSON.parse(raw)) : null;
  } catch {
    return null;
  }
}

export async function saveMissions(childId: string, m: MissionCounts): Promise<void> {
  try {
    await AsyncStorage.setItem(missionsKey(childId), JSON.stringify(m));
  } catch {
    // Yazılamazsa bu oturumda bellek içi görev sayacı çalışır.
  }
}

export async function loadExamBest(childId: string): Promise<ExamBest> {
  try {
    const raw = await AsyncStorage.getItem(examBestKey(childId));
    return raw ? sanitizeExamBest(JSON.parse(raw)) : {};
  } catch {
    return {};
  }
}

export async function saveExamBest(childId: string, b: ExamBest): Promise<void> {
  try {
    await AsyncStorage.setItem(examBestKey(childId), JSON.stringify(b));
  } catch {
    // Yazılamazsa bu oturumda bellek içi rekor çalışır.
  }
}

export async function loadStreak(childId: string): Promise<DayStreak | null> {
  try {
    const raw = await AsyncStorage.getItem(streakKey(childId));
    return raw ? sanitizeDayStreak(JSON.parse(raw)) : null;
  } catch {
    return null;
  }
}

export async function saveStreak(childId: string, s: DayStreak): Promise<void> {
  try {
    await AsyncStorage.setItem(streakKey(childId), JSON.stringify(s));
  } catch {
    // Yazılamazsa bu oturumda bellek içi seri çalışır.
  }
}

export async function loadTopicStars(childId: string): Promise<TopicStars> {
  try {
    const raw = await AsyncStorage.getItem(topicStarsKey(childId));
    return raw ? sanitizeTopicStars(JSON.parse(raw)) : {};
  } catch {
    return {};
  }
}

export async function saveTopicStars(childId: string, s: TopicStars): Promise<void> {
  try {
    await AsyncStorage.setItem(topicStarsKey(childId), JSON.stringify(s));
  } catch {
    // Önbellek yazılamazsa bellek içi yıldızlar bu oturumda yine çalışır.
  }
}

export async function loadTestResults(childId: string): Promise<TestResults> {
  try {
    const raw = await AsyncStorage.getItem(testResultsKey(childId));
    return raw ? sanitizeResults(JSON.parse(raw)) : {};
  } catch {
    return {};
  }
}

export async function saveTestResults(childId: string, r: TestResults): Promise<void> {
  try {
    await AsyncStorage.setItem(testResultsKey(childId), JSON.stringify(r));
  } catch {
    // Önbellek yazılamazsa sonuçlar bu oturumda bellek içi çalışır; sunucuya kuyrukla gider.
  }
}

export async function loadDaily(childId: string): Promise<DailyCount | null> {
  try {
    const raw = await AsyncStorage.getItem(dailyKey(childId));
    return raw ? sanitizeDaily(JSON.parse(raw)) : null;
  } catch {
    return null;
  }
}

export async function saveDaily(childId: string, d: DailyCount): Promise<void> {
  try {
    await AsyncStorage.setItem(dailyKey(childId), JSON.stringify(d));
  } catch {
    // Önbellek yazılamazsa bellek içi sayaç bu oturumda yine çalışır.
  }
}

export async function loadVariants(childId: string): Promise<VariantStats> {
  try {
    const raw = await AsyncStorage.getItem(variantsKey(childId));
    return raw ? sanitizeVariantStats(JSON.parse(raw)) : {};
  } catch {
    return {};
  }
}

export async function saveVariants(childId: string, stats: VariantStats): Promise<void> {
  try {
    await AsyncStorage.setItem(variantsKey(childId), JSON.stringify(stats));
  } catch {
    // Önbellek yazılamazsa sunucudan yeniden hesaplanır.
  }
}

export async function loadProfile(childId: string): Promise<Profile> {
  try {
    const raw = await AsyncStorage.getItem(key(childId));
    return raw ? sanitizeProfile(JSON.parse(raw)) : newProfile();
  } catch {
    return newProfile();
  }
}

/** Silinen çocuğun cihazdaki önbelleği de kalmasın. */
export async function clearProfile(childId: string): Promise<void> {
  try {
    await AsyncStorage.multiRemove([
      key(childId),
      soundKey(childId),
      variantsKey(childId),
      dailyKey(childId),
      topicStarsKey(childId),
      testResultsKey(childId),
      streakKey(childId),
      examBestKey(childId),
      adventureKey(childId),
      missionsKey(childId),
    ]);
  } catch {
    // Silinemezse zararsız: çocuk kimliği bir daha kullanılmaz.
  }
}

/** Hesap silinince bu cihazdaki bütün profil önbellekleri (o an listede olmayan çocuklar dahil). Önbellek: sunucudan yeniden gelir. */
export async function clearAllProfiles(): Promise<void> {
  try {
    const keys = (await AsyncStorage.getAllKeys()).filter(
      (k) =>
        k.startsWith(key('')) ||
        k.startsWith(soundKey('')) ||
        k.startsWith(variantsKey('')) ||
        k.startsWith(dailyKey('')) ||
        k.startsWith(topicStarsKey('')) ||
        k.startsWith(testResultsKey('')) ||
        k.startsWith(streakKey('')) ||
        k.startsWith(examBestKey('')) ||
        k.startsWith(adventureKey('')) ||
        k.startsWith(missionsKey('')),
    );
    await AsyncStorage.multiRemove(keys);
  } catch {
    // Silinemezse zararsız.
  }
}

export async function saveProfile(childId: string, profile: Profile): Promise<void> {
  try {
    await AsyncStorage.setItem(key(childId), JSON.stringify(profile));
  } catch {
    // Önbellek yazılamazsa oturum yine çalışsın.
  }
}

/** Kayıtlı ses ayarı ('1'/'0') ya da null; yorumu `parseSoundSetting`. */
export async function loadSound(childId: string): Promise<string | null> {
  try {
    return await AsyncStorage.getItem(soundKey(childId));
  } catch {
    return null;
  }
}

export async function saveSound(childId: string, on: boolean): Promise<void> {
  try {
    await AsyncStorage.setItem(soundKey(childId), on ? '1' : '0');
  } catch {
    // Yazılamazsa ayar yalnızca bu ekranda geçerli kalır.
  }
}

/** İlk açılış tanıtımı bu cihazda görüldü mü (veliden bağımsız; çıkış yapınca da kalır). */
const INTRO_KEY = 'bilsem.introSeen.v1';

export const introStore: IntroStore = {
  async load() {
    try {
      return (await AsyncStorage.getItem(INTRO_KEY)) === '1';
    } catch {
      return false; // okunamazsa tanıtım bir kez daha görünür; açılış takılmaz
    }
  },
  async save() {
    try {
      await AsyncStorage.setItem(INTRO_KEY, '1');
    } catch {
      // Yazılamazsa tanıtım sonraki açılışta yeniden görünür; zararsız.
    }
  },
};

/** Hesap oluşturmadan önce girilen çocuk bilgisi (kayıt / e-posta onayı bitince sunucuya yazılır). */
const PENDING_CHILD_KEY = 'bilsem.pendingChild.v1';

export const pendingChildStore: PendingChildStore = {
  async load() {
    try {
      return parsePendingChild(await AsyncStorage.getItem(PENDING_CHILD_KEY));
    } catch {
      return null;
    }
  },
  async save(child) {
    try {
      await AsyncStorage.setItem(PENDING_CHILD_KEY, serializePendingChild(child));
    } catch {
      // Yazılamazsa bellek içi durum bu oturumda yine çalışır.
    }
  },
  async clear() {
    try {
      await AsyncStorage.removeItem(PENDING_CHILD_KEY);
    } catch {
      // Silinemezse sunucuda çocuk görülünce zaten yok sayılır.
    }
  },
};
