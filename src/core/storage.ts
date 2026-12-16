import AsyncStorage from '@react-native-async-storage/async-storage';

import { newProfile, sanitizeProfile, type Profile } from './adaptive';
import type { IntroStore } from './intro';
import { parsePendingChild, serializePendingChild, type PendingChildStore } from './pendingChild';
import { sanitizeVariantStats, type VariantStats } from './variantStats';

/** Çocuk başına cihaz önbelleği; asıl kayıt Supabase'te. */
const key = (childId: string) => `bilsem.profile.v1.${childId}`;
/** Ses aç/kapa ayarı: cihazda çocuk başına, testler arasında kalır. */
const soundKey = (childId: string) => `bilsem.sound.v1.${childId}`;
/** Soru tipi başarısı (variantStats.ts): cihaz önbelleği, asıl kaynak sunucudaki cevap günlüğü. */
const variantsKey = (childId: string) => `bilsem.variants.v1.${childId}`;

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
    await AsyncStorage.multiRemove([key(childId), soundKey(childId), variantsKey(childId)]);
  } catch {
    // Silinemezse zararsız: çocuk kimliği bir daha kullanılmaz.
  }
}

/** Hesap silinince bu cihazdaki bütün profil önbellekleri (o an listede olmayan çocuklar dahil). Önbellek: sunucudan yeniden gelir. */
export async function clearAllProfiles(): Promise<void> {
  try {
    const keys = (await AsyncStorage.getAllKeys()).filter(
      (k) => k.startsWith(key('')) || k.startsWith(soundKey('')) || k.startsWith(variantsKey('')),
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
