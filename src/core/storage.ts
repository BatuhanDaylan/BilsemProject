import AsyncStorage from '@react-native-async-storage/async-storage';

import { newProfile, type Profile } from './adaptive';
import { SKILLS } from './types';

const KEY = 'bilsem.profile.v1';

export async function loadProfile(): Promise<Profile> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    if (!raw) return newProfile();
    const saved = JSON.parse(raw);
    // Yeni beceri eklenmişse eksikleri varsayılanla doldur.
    return { ...newProfile(), ...Object.fromEntries(SKILLS.filter((s) => saved?.[s]).map((s) => [s, saved[s]])) };
  } catch {
    return newProfile();
  }
}

export async function saveProfile(profile: Profile): Promise<void> {
  try {
    await AsyncStorage.setItem(KEY, JSON.stringify(profile));
  } catch {
    // Kayıt başarısızsa oturum yine çalışsın; prototipte sessiz geç.
  }
}
