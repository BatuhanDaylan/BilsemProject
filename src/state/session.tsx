import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Session } from '@supabase/supabase-js';
import { createContext, useContext, useEffect, useRef, useState } from 'react';

import { FEATURES, isGuestLoginEnabled } from '@/config/features';
import { clearParentVerification } from '@/core/parentGate';
import type { PendingChild } from '@/core/pendingChild';
import { resolvePostAuth, type PostAuthResult } from '@/core/postAuth';
import { pendingChildStore } from '@/core/storage';
import { addChild, listChildren, type Child } from '@/data/remote';
import { supabase } from '@/data/supabase';

export type GuestSignInResult =
  | { ok: true }
  | { ok: false; reason: 'unavailable' | 'error'; message: string };

export type BootstrapState =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'done'; result: PostAuthResult<Child> };

/** Veli oturumu + o cihazda seçili çocuk + kayıt öncesi bekletilen çocuk + oturum sonrası çözümleme. */
type Ctx = {
  session: Session | null;
  child: Child | null;
  loading: boolean;
  pendingChild: PendingChild | null;
  bootstrap: BootstrapState;
  selectChild: (c: Child | null) => void;
  setPendingChild: (c: PendingChild) => Promise<void>;
  clearPendingChild: () => Promise<void>;
  retryBootstrap: () => void;
  /** Kayıt başlatıldı: bu oturumda bekletilen çocuk otomatik kaydedilir (girişte veliye onaylatılır). */
  markSignUpIntent: () => void;
  /** Kayıt niyetini temizler (giriş denemesi veya başarısız kayıt sonrası). */
  clearSignUpIntent: () => void;
  signInAsGuest: () => Promise<GuestSignInResult>;
  signOut: () => Promise<void>;
};

const SessionContext = createContext<Ctx | null>(null);
const childKey = (userId: string) => `bilsem.activeChild.v1.${userId}`;
const GUEST_UNAVAILABLE_MESSAGE =
  'Misafir girişi yakında eklenecek. Şimdilik ücretsiz veli hesabıyla devam edebilirsiniz.';

export function SessionProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [sessionLoaded, setSessionLoaded] = useState(false);
  // Çocuk, ait olduğu veliyle saklanır: veli değişince (çıkış/başka hesap) kendiliğinden null olur.
  const [stored, setStored] = useState<{ userId: string; child: Child | null } | null>(null);
  const [pendingChild, setPendingChildState] = useState<PendingChild | null>(null);
  const [pendingLoaded, setPendingLoaded] = useState(false);
  const [bootstrapAttempt, setBootstrapAttempt] = useState(0);
  // Bootstrap sonucu da veli ve deneme numarasıyla saklanır: effect içinde senkron setState gerekmez.
  const [bootstrapRecord, setBootstrapRecord] = useState<{
    userId: string;
    attempt: number;
    result: PostAuthResult<Child>;
  } | null>(null);

  const mountedRef = useRef(true);
  const activeUserIdRef = useRef<string | null>(null);
  const pendingRef = useRef<PendingChild | null>(null);
  const pendingTouchedRef = useRef(false);
  const signUpIntentRef = useRef(false);
  // Aynı oturumda (ör. StrictMode çift etkisi veya hızlı tekrar deneme) paralel bootstrap çalışmasın.
  const inFlightBootstrapRef = useRef<{
    userId: string;
    promise: Promise<PostAuthResult<Child>>;
  } | null>(null);

  const userId = session?.user.id ?? null;
  const activeLoaded = !userId || stored?.userId === userId;
  const child = userId && stored?.userId === userId ? stored.child : null;
  const hasChild = child !== null;
  // Seçili çocuk veya bekletilen çocuk okunmadan guard'lar kurulursa yanlış ekrana yönlendirir.
  const loading = !sessionLoaded || !pendingLoaded || !activeLoaded;

  const needsBootstrap = !!userId && activeLoaded && pendingLoaded && !hasChild;
  const matchedBootstrap =
    bootstrapRecord !== null &&
    bootstrapRecord.userId === userId &&
    bootstrapRecord.attempt === bootstrapAttempt
      ? bootstrapRecord.result
      : null;
  const bootstrapSettled = matchedBootstrap !== null;
  const bootstrap: BootstrapState = !needsBootstrap
    ? { status: 'idle' }
    : matchedBootstrap !== null
      ? { status: 'done', result: matchedBootstrap }
      : { status: 'loading' };

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    activeUserIdRef.current = userId;
  }, [userId]);

  useEffect(() => {
    let cancelled = false;
    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (cancelled) return;
        activeUserIdRef.current = data.session?.user.id ?? null;
        setSession(data.session);
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setSessionLoaded(true);
      });
    const { data } = supabase.auth.onAuthStateChange((_event, s) => {
      activeUserIdRef.current = s?.user.id ?? null;
      setSession(s);
      if (!s) {
        setStored(null);
        setBootstrapRecord(null);
      }
    });
    return () => {
      cancelled = true;
      data.subscription.unsubscribe();
    };
  }, []);

  // İlk açılışta hesap öncesi girilmiş çocuk bilgisini yerel depodan geri yükle.
  useEffect(() => {
    let cancelled = false;
    pendingChildStore
      .load()
      .catch(() => null)
      .then((p) => {
        if (cancelled) return;
        if (!pendingTouchedRef.current) {
          pendingRef.current = p;
          setPendingChildState(p);
        }
        setPendingLoaded(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Veli değişince o velinin son seçtiği çocuğu geri yükle.
  useEffect(() => {
    if (!userId) return;
    let cancelled = false;
    AsyncStorage.getItem(childKey(userId))
      .then((raw) => (raw ? (JSON.parse(raw) as Child) : null))
      .catch(() => null) // okunamazsa çocuk seçimine düş, açılışta takılma
      .then((c) => {
        if (!cancelled) setStored({ userId, child: c });
      });
    return () => {
      cancelled = true;
    };
  }, [userId]);

  // Oturum açılınca ve cihazda seçili çocuk yoksa sunucu profilleri + bekletilen çocuğu çözümle.
  useEffect(() => {
    if (!userId || !activeLoaded || !pendingLoaded || hasChild) return;
    if (bootstrapSettled) return;

    let cancelled = false;
    let promise: Promise<PostAuthResult<Child>>;
    const existing = inFlightBootstrapRef.current;

    if (existing && existing.userId === userId) {
      promise = existing.promise;
    } else {
      const uid = userId;
      promise = resolvePostAuth<Child>(
        {
          listChildren,
          addChild,
          selectChild: (c) => {
            if (!mountedRef.current || activeUserIdRef.current !== uid) return;
            setStored({ userId: uid, child: c });
            AsyncStorage.setItem(childKey(uid), JSON.stringify(c)).catch(() => {});
          },
          store: {
            clear: async () => {
              if (!mountedRef.current || activeUserIdRef.current !== uid) return;
              pendingTouchedRef.current = true;
              pendingRef.current = null;
              setPendingChildState(null);
              await pendingChildStore.clear();
            },
          },
        },
        pendingRef.current,
        { autoSavePending: signUpIntentRef.current },
      );
      inFlightBootstrapRef.current = { userId: uid, promise };
      void promise.finally(() => {
        if (inFlightBootstrapRef.current?.promise === promise) {
          inFlightBootstrapRef.current = null;
        }
      });
    }

    void promise.then((result) => {
      if (!cancelled) {
        setBootstrapRecord({ userId, attempt: bootstrapAttempt, result });
      }
    });

    return () => {
      cancelled = true;
    };
  }, [userId, activeLoaded, pendingLoaded, hasChild, bootstrapSettled, bootstrapAttempt]);

  const selectChild = (c: Child | null) => {
    if (!userId) return;
    setStored({ userId, child: c });
    if (c === null) setBootstrapRecord(null);
    (c ? AsyncStorage.setItem(childKey(userId), JSON.stringify(c)) : AsyncStorage.removeItem(childKey(userId))).catch(
      () => {},
    );
  };

  const setPendingChild = (c: PendingChild) => {
    const normalized: PendingChild = { name: c.name.trim(), grade: c.grade };
    pendingTouchedRef.current = true;
    pendingRef.current = normalized;
    setPendingChildState(normalized);
    return pendingChildStore.save(normalized);
  };

  const clearPendingChild = () => {
    pendingTouchedRef.current = true;
    pendingRef.current = null;
    setPendingChildState(null);
    return pendingChildStore.clear();
  };

  const retryBootstrap = () => {
    if (!needsBootstrap || !bootstrapSettled) return;
    if (inFlightBootstrapRef.current?.userId === userId) return;
    setBootstrapAttempt((n) => n + 1);
  };

  const signInAsGuest = async (): Promise<GuestSignInResult> => {
    if (!isGuestLoginEnabled(FEATURES)) {
      return { ok: false, reason: 'unavailable', message: GUEST_UNAVAILABLE_MESSAGE };
    }
    // Arka uç (Supabase Anonymous Sign-Ins + hesap bağlama) henüz etkin değil.
    return { ok: false, reason: 'unavailable', message: GUEST_UNAVAILABLE_MESSAGE };
  };

  const markSignUpIntent = () => {
    signUpIntentRef.current = true;
  };

  const clearSignUpIntent = () => {
    signUpIntentRef.current = false;
  };

  const signOut = async () => {
    const uid = userId;
    signUpIntentRef.current = false;
    activeUserIdRef.current = null;
    await clearPendingChild();
    clearParentVerification();
    if (uid) {
      await AsyncStorage.removeItem(childKey(uid)).catch(() => {});
    }
    const { error } = await supabase.auth.signOut();
    if (error && mountedRef.current) {
      activeUserIdRef.current = uid;
    }
  };

  const value: Ctx = {
    session,
    child,
    loading,
    pendingChild,
    bootstrap,
    selectChild,
    setPendingChild,
    clearPendingChild,
    retryBootstrap,
    markSignUpIntent,
    clearSignUpIntent,
    signInAsGuest,
    signOut,
  };
  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession() {
  const ctx = useContext(SessionContext);
  if (!ctx) throw new Error('useSession, SessionProvider içinde kullanılmalı');
  return ctx;
}
