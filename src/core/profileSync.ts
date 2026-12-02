import { mergeProfiles, type Profile } from './adaptive';

/*
 * Çocuk profilini yükleme sırası (React/AsyncStorage/Supabase'den bağımsız → birim test edilir).
 * 1. Cihaz önbelleği → hemen göster.  2. Bekleyen cevapları gönder.  3. Sunucu profilini çek.
 * 4. Sunucu cevabı GELDİKTEN SONRA o anki profille birleştir: beklerken verilen cevaplar kaybolmaz.
 * Her beklemeden sonra iptal (çocuk değişti) kontrolü: iptalse ne uygulanır ne kaydedilir.
 */
export type SyncDeps = {
  loadLocal: (childId: string) => Promise<Profile>;
  saveLocal: (childId: string, p: Profile) => void | Promise<void>;
  flush: () => Promise<void>;
  fetchRemote: (childId: string) => Promise<Profile>;
};
export type SyncHooks = {
  /** O anki profil (cevaplarla ilerleyen ref). */
  current: () => Profile;
  apply: (p: Profile) => void;
  onLocalLoaded: () => void;
  cancelled: () => boolean;
};

export async function syncProfile(childId: string, deps: SyncDeps, hooks: SyncHooks): Promise<void> {
  const local = await deps.loadLocal(childId);
  if (hooks.cancelled()) return;
  hooks.apply(local);
  hooks.onLocalLoaded();

  await deps.flush().catch(() => {}); // gönderilemeyen kuyrukta kalır; birleştirmeyi engellemez
  if (hooks.cancelled()) return; // çocuk değiştiyse eski çocuk için sunucuya hiç sorma

  let remote: Profile;
  try {
    remote = await deps.fetchRemote(childId);
  } catch {
    return; // çevrimdışı: önbellekle devam
  }
  if (hooks.cancelled()) return;
  const merged = mergeProfiles(hooks.current(), remote);
  hooks.apply(merged);
  await deps.saveLocal(childId, merged);
}
