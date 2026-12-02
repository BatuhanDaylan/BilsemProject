import AsyncStorage from '@react-native-async-storage/async-storage';

import { newProfile, sanitizeProfile, type Profile } from './adaptive';

/** Çocuk başına cihaz önbelleği; asıl kayıt Supabase'te. */
const key = (childId: string) => `bilsem.profile.v1.${childId}`;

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
    await AsyncStorage.removeItem(key(childId));
  } catch {
    // Silinemezse zararsız: çocuk kimliği bir daha kullanılmaz.
  }
}

export async function saveProfile(childId: string, profile: Profile): Promise<void> {
  try {
    await AsyncStorage.setItem(key(childId), JSON.stringify(profile));
  } catch {
    // Önbellek yazılamazsa oturum yine çalışsın.
  }
}
