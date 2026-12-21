import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useContext, useEffect, useState } from 'react';

import { parseFrozen, parseTest, type TopicTest } from '@/core/topicTests';
import type { Question } from '@/core/types';
import { fetchTestsRaw } from '@/data/remote';

const KEY = 'bilsem.tests.v1';

export type TestsState = {
  tests: TopicTest[];
  frozen: ReadonlyMap<string, Question>;
  /** Önbellek veya sunucudan en az bir kez yüklendi mi (yüklenmeden "test yok" denmesin). */
  loaded: boolean;
};

const EMPTY: TestsState = { tests: [], frozen: new Map(), loaded: false };
const TestsContext = createContext<TestsState>(EMPTY);

/** Ham satırlar → doğrulanmış testler ve sorular (önbellek de cihazda değiştirilebilir: her yüklemede süzülür). */
function parseRaw(raw: unknown): TestsState | null {
  if (!raw || typeof raw !== 'object') return null;
  const { tests, frozen } = raw as { tests?: unknown; frozen?: unknown };
  if (!Array.isArray(tests) || !Array.isArray(frozen)) return null;
  const qs = frozen.flatMap((r) => parseFrozen(r) ?? []);
  return {
    tests: tests.flatMap((r) => parseTest(r) ?? []),
    frozen: new Map(qs.map((q) => [q.id, q])),
    loaded: true,
  };
}

/** Numaralı konu testleri (DECISIONS #8): önce cihaz önbelleği (çevrimdışı), sonra sunucudan tazele. */
export function TestsProvider({ enabled, children }: { enabled: boolean; children: React.ReactNode }) {
  const [state, setState] = useState<TestsState>(EMPTY);

  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;
    (async () => {
      try {
        const cached = await AsyncStorage.getItem(KEY);
        const parsed = cached ? parseRaw(JSON.parse(cached)) : null;
        if (parsed && !cancelled) setState(parsed);
      } catch {
        // önbellek bozuksa sunucuyu bekle
      }
      try {
        const raw = await fetchTestsRaw();
        if (cancelled) return;
        const parsed = parseRaw(raw);
        if (parsed) setState(parsed);
        AsyncStorage.setItem(KEY, JSON.stringify(raw)).catch(() => {});
      } catch {
        // Çevrimdışı: önbellekle devam. Hiç yüklenmediyse konu ekranı eski tek testi gösterir.
        if (!cancelled) setState((s) => (s.loaded ? s : { ...s, loaded: true }));
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [enabled]);

  return <TestsContext.Provider value={state}>{children}</TestsContext.Provider>;
}

export const useTests = () => useContext(TestsContext);
