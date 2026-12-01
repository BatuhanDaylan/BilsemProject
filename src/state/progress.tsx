import { createContext, useContext, useEffect, useRef, useState } from 'react';

import { newProfile, update, type Profile } from '@/core/adaptive';
import { loadProfile, saveProfile } from '@/core/storage';
import type { Skill } from '@/core/types';

export type Answer = { skill: Skill; difficulty: number; correct: boolean };
export type Session = { mode: 'study' | 'exam'; answers: Answer[]; timedOut?: boolean };

type Ctx = {
  profile: Profile;
  ready: boolean;
  /** Cevabı işler, kaydeder ve güncel profili döner (sıradaki soru seçimi için). */
  record: (a: Answer) => Profile;
  lastSession: Session | null;
  setLastSession: (s: Session) => void;
  reset: () => void;
};

const ProgressContext = createContext<Ctx | null>(null);

export function ProgressProvider({ children }: { children: React.ReactNode }) {
  const [profile, setProfile] = useState<Profile>(newProfile);
  const [ready, setReady] = useState(false);
  const [lastSession, setLastSession] = useState<Session | null>(null);
  // Aynı karede art arda gelen cevaplarda eski state'i okumamak için ref.
  const ref = useRef(profile);

  useEffect(() => {
    loadProfile().then((p) => {
      ref.current = p;
      setProfile(p);
      setReady(true);
    });
  }, []);

  const commit = (p: Profile) => {
    ref.current = p;
    setProfile(p);
    saveProfile(p);
    return p;
  };

  const value: Ctx = {
    profile,
    ready,
    record: (a) => commit(update(ref.current, a.skill, a.difficulty, a.correct)),
    lastSession,
    setLastSession,
    reset: () => commit(newProfile()),
  };
  return <ProgressContext.Provider value={value}>{children}</ProgressContext.Provider>;
}

export function useProgress() {
  const ctx = useContext(ProgressContext);
  if (!ctx) throw new Error('useProgress, ProgressProvider içinde kullanılmalı');
  return ctx;
}
