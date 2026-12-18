import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useContext, useEffect, useState } from 'react';

import { parseReady, type ReadyQuestion } from '@/core/ready';
import { fetchReady } from '@/data/remote';

const KEY = 'bilsem.ready.v1';
const ReadyContext = createContext<ReadyQuestion[]>([]);

/** Hazır görselli sorular: önce cihaz önbelleği (çevrimdışı), sonra sunucudan tazele. Görseller expo-image disk önbelleğinde. */
export function ReadyProvider({ enabled, children }: { enabled: boolean; children: React.ReactNode }) {
  const [ready, setReady] = useState<ReadyQuestion[]>([]);

  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;
    (async () => {
      try {
        const cached = await AsyncStorage.getItem(KEY);
        // Önbellek de cihazda değiştirilebilir: satırları yeniden doğrula.
        if (cached && !cancelled) {
          const rows: unknown = JSON.parse(cached);
          if (Array.isArray(rows)) setReady(rows.flatMap((r) => parseReady(r) ?? []));
        }
      } catch {
        // önbellek bozuksa sunucuyu bekle
      }
      try {
        const fresh = await fetchReady();
        if (cancelled) return;
        setReady(fresh);
        AsyncStorage.setItem(KEY, JSON.stringify(fresh)).catch(() => {});
      } catch {
        // çevrimdışı: önbellekle devam (boşsa yalnız üreteç soruları gelir)
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [enabled]);

  return <ReadyContext.Provider value={ready}>{children}</ReadyContext.Provider>;
}

export const useReady = () => useContext(ReadyContext);
