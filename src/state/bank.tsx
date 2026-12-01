import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useContext, useEffect, useState } from 'react';

import type { BankQuestion } from '@/core/bank';
import { fetchBank } from '@/data/remote';

const KEY = 'bilsem.bank.v1';
const BankContext = createContext<BankQuestion[]>([]);

/** Onaylı soru bankası: önce cihaz önbelleği (çevrimdışı çalışsın), sonra sunucudan tazele. */
export function BankProvider({ enabled, children }: { enabled: boolean; children: React.ReactNode }) {
  const [bank, setBank] = useState<BankQuestion[]>([]);

  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;
    (async () => {
      try {
        const cached = await AsyncStorage.getItem(KEY);
        if (cached && !cancelled) setBank(JSON.parse(cached));
      } catch {
        // önbellek bozuksa sunucuyu bekle
      }
      try {
        const fresh = await fetchBank();
        if (cancelled) return;
        setBank(fresh);
        AsyncStorage.setItem(KEY, JSON.stringify(fresh)).catch(() => {});
      } catch {
        // çevrimdışı: önbellekle devam (boşsa sözel beceri gösterilmez)
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [enabled]);

  return <BankContext.Provider value={bank}>{children}</BankContext.Provider>;
}

export const useBank = () => useContext(BankContext);
