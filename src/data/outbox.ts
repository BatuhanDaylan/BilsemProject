import AsyncStorage from '@react-native-async-storage/async-storage';

import { createOutbox } from './outboxCore';
import { pushAnswers, pushProfile } from './remote';

const KEY = 'bilsem.outbox.v1';

/** Uygulamanın tek kuyruğu: AsyncStorage'da kalıcı, Supabase'e gönderir. Mantık: outboxCore.ts */
const outbox = createOutbox(
  { get: () => AsyncStorage.getItem(KEY), set: (v) => AsyncStorage.setItem(KEY, v) },
  { answers: pushAnswers, profile: pushProfile },
  (kind, item, error) => console.warn(`[outbox] kalıcı hata, ${kind} atıldı`, error, item),
);

export const enqueue = outbox.enqueue;
export const flush = outbox.flush;
