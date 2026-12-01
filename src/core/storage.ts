import AsyncStorage from '@react-native-async-storage/async-storage';

import { newProfile, sanitizeProfile, type Profile } from './adaptive';

const KEY = 'bilsem.profile.v1';

export async function loadProfile(): Promise<Profile> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    return raw ? sanitizeProfile(JSON.parse(raw)) : newProfile();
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
