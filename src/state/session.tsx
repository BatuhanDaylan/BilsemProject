import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Session } from '@supabase/supabase-js';
import { createContext, useContext, useEffect, useState } from 'react';

import type { Child } from '@/data/remote';
import { supabase } from '@/data/supabase';

/** Veli oturumu + o cihazda seçili çocuk (çocuk her açılışta tekrar seçmesin). */
type Ctx = {
  session: Session | null;
  child: Child | null;
  loading: boolean;
  selectChild: (c: Child | null) => void;
  signOut: () => Promise<void>;
};

const SessionContext = createContext<Ctx | null>(null);
const childKey = (userId: string) => `bilsem.activeChild.v1.${userId}`;

export function SessionProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  // Çocuk, ait olduğu veliyle saklanır: veli değişince (çıkış/başka hesap) kendiliğinden null olur.
  const [stored, setStored] = useState<{ userId: string; child: Child | null } | null>(null);
  const [loading, setLoading] = useState(true);
  const userId = session?.user.id;
  const child = userId && stored?.userId === userId ? stored.child : null;

  useEffect(() => {
    supabase.auth
      .getSession()
      .then(({ data }) => setSession(data.session))
      .finally(() => setLoading(false));
    const { data } = supabase.auth.onAuthStateChange((_event, s) => setSession(s));
    return () => data.subscription.unsubscribe();
  }, []);

  // Veli değişince o velinin son seçtiği çocuğu geri yükle.
  useEffect(() => {
    if (!userId) return;
    let cancelled = false;
    AsyncStorage.getItem(childKey(userId))
      .then((raw) => (raw ? JSON.parse(raw) : null))
      .catch(() => null) // okunamazsa çocuk seçimine düş, açılışta takılma
      .then((c) => !cancelled && setStored({ userId, child: c }));
    return () => {
      cancelled = true;
    };
  }, [userId]);

  const selectChild = (c: Child | null) => {
    if (!userId) return;
    setStored({ userId, child: c });
    (c ? AsyncStorage.setItem(childKey(userId), JSON.stringify(c)) : AsyncStorage.removeItem(childKey(userId))).catch(
      () => {},
    );
  };

  const value: Ctx = {
    session,
    child,
    // Seçili çocuk okunmadan guard'lar çalışırsa her açılışta çocuk seçimine düşerdi.
    loading: loading || (!!userId && stored?.userId !== userId),
    selectChild,
    signOut: async () => {
      selectChild(null);
      await supabase.auth.signOut();
    },
  };
  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession() {
  const ctx = useContext(SessionContext);
  if (!ctx) throw new Error('useSession, SessionProvider içinde kullanılmalı');
  return ctx;
}
