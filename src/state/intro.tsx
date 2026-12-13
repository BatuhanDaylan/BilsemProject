import { createContext, useContext, useEffect, useState } from 'react';

import type { IntroStore } from '@/core/intro';

/** İlk açılış tanıtımı görüldü mü. Depo dışarıdan verilir (cihazda AsyncStorage; testte sahtesi). */
type Ctx = { seen: boolean; loaded: boolean; markSeen: () => void };

const IntroContext = createContext<Ctx | null>(null);

export function IntroProvider({ store, children }: { store: IntroStore; children: React.ReactNode }) {
  const [stored, setStored] = useState<boolean | null>(null);
  const [marked, setMarked] = useState(false);

  useEffect(() => {
    let active = true;
    void store.load().then((v) => {
      if (active) setStored(v);
    });
    return () => {
      active = false;
    };
  }, [store]);

  const value: Ctx = {
    seen: marked || stored === true,
    loaded: stored !== null || marked,
    markSeen: () => {
      setMarked(true);
      void store.save();
    },
  };
  return <IntroContext.Provider value={value}>{children}</IntroContext.Provider>;
}

export function useIntro() {
  const ctx = useContext(IntroContext);
  if (!ctx) throw new Error('useIntro, IntroProvider içinde kullanılmalı');
  return ctx;
}
