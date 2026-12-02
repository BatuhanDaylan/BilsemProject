import * as Crypto from 'expo-crypto';
import { createContext, useContext, useEffect, useRef, useState } from 'react';

import { newProfile, update, type Profile } from '@/core/adaptive';
import { syncProfile } from '@/core/profileSync';
import { loadProfile, saveProfile } from '@/core/storage';
import type { Skill } from '@/core/types';
import { outboxFor } from '@/data/outbox';
import { fetchProfile } from '@/data/remote';

export type Answer = { skill: Skill; difficulty: number; correct: boolean };
export type Mode = 'study' | 'exam';
export type Session = { mode: Mode; answers: Answer[]; timedOut?: boolean };

type Ctx = {
  profile: Profile;
  ready: boolean;
  /** Cevabı işler, kaydeder ve güncel profili döner (sıradaki soru seçimi için). */
  record: (a: Answer, mode: Mode) => Profile;
  lastSession: Session | null;
  setLastSession: (s: Session) => void;
};

const ProgressContext = createContext<Ctx | null>(null);

/** Seçili çocuğun ilerlemesi: önce cihaz önbelleği, sonra sunucuyla birleştirme. */
export function ProgressProvider({
  userId,
  childId,
  children,
}: {
  userId: string | null; // kuyruk veli başına (outbox.ts)
  childId: string | null;
  children: React.ReactNode;
}) {
  const [profile, setProfile] = useState<Profile>(newProfile);
  const [loadedFor, setLoadedFor] = useState<string | null>(null); // önbelleği yüklenen çocuk
  const ready = childId !== null && loadedFor === childId;
  const [lastSession, setLastSession] = useState<Session | null>(null);
  // Aynı karede art arda gelen cevaplarda eski state'i okumamak için ref.
  const ref = useRef(profile);

  useEffect(() => {
    if (!childId || !userId) return;
    const outbox = outboxFor(userId);
    let cancelled = false;
    const apply = (p: Profile) => {
      if (cancelled) return;
      ref.current = p;
      setProfile(p);
    };
    // Sıra ve iptal kuralları: src/core/profileSync.ts (birim testli).
    syncProfile(
      childId,
      { loadLocal: loadProfile, saveLocal: saveProfile, flush: () => outbox.flush(), fetchRemote: fetchProfile },
      { current: () => ref.current, apply, onLocalLoaded: () => setLoadedFor(childId), cancelled: () => cancelled },
    ).catch(() => {}); // önbellek okuma/yazma hatası: eldeki profille devam
    return () => {
      cancelled = true;
    };
  }, [userId, childId]);

  const record = (a: Answer, mode: Mode) => {
    const p = update(ref.current, a.skill, a.difficulty, a.correct);
    ref.current = p;
    setProfile(p);
    if (childId && userId) {
      const outbox = outboxFor(userId);
      saveProfile(childId, p);
      const row = { id: Crypto.randomUUID(), child_id: childId, mode, answered_at: new Date().toISOString(), ...a };
      outbox.enqueue(row, p).then(outbox.flush);
    }
    return p;
  };

  const value: Ctx = { profile, ready, record, lastSession, setLastSession };
  return <ProgressContext.Provider value={value}>{children}</ProgressContext.Provider>;
}

export function useProgress() {
  const ctx = useContext(ProgressContext);
  if (!ctx) throw new Error('useProgress, ProgressProvider içinde kullanılmalı');
  return ctx;
}
