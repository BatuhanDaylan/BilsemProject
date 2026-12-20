import AsyncStorage from '@react-native-async-storage/async-storage';

import { createOutbox } from './outboxCore';
import { pushAnswers, pushProfile, pushTestResults } from './remote';
import { supabase } from './supabase';

/*
 * Her velinin kendi kuyruğu. Tek ortak kuyruk olsaydı: A çevrimdışı cevap biriktirip çıkar, B girer →
 * A'nın cevapları B'nin oturumuyla gider, RLS reddeder (kalıcı hata) ve silinirdi.
 * A'nın kuyruğu A tekrar giriş yapınca gönderilir. Mantık: outboxCore.ts
 */
const boxes = new Map<string, ReturnType<typeof createOutbox>>();
const forgotten = new Set<string>(); // silinen hesaplar: yeniden açılan kutu bile diske yazmasın

/**
 * Gönderim sürerken veli çıkış yaparsa kalan istekler anon oturumla gider, 42501 alır ve "kalıcı" sayılıp
 * silinirdi. Oturum o veliye ait değilse kodsuz (geçici) hata at: kayıt kuyrukta kalır.
 */
const asUser =
  <A extends unknown[]>(userId: string, fn: (...args: A) => Promise<void>) =>
  async (...args: A) => {
    const { data } = await supabase.auth.getSession();
    if (data.session?.user.id !== userId) throw new Error('Oturum bu veliye ait değil; gönderim ertelendi');
    return fn(...args);
  };

/** Hesap silinince bekleyen kuyruk da silinsin (artık gönderilecek veli yok). */
export async function forgetOutbox(userId: string): Promise<void> {
  forgotten.add(userId);
  const box = boxes.get(userId);
  boxes.delete(userId);
  await box?.clear(); // süren gönderim bitsin ve kuyruğu geri yazmasın; sonra diskten sil
  await AsyncStorage.removeItem(`bilsem.outbox.v1.${userId}`).catch(() => {});
}

/** Silinen çocuğun bekleyen kayıtlarını kuyruktan at. */
export async function purgeChildFromOutbox(userId: string, childId: string): Promise<void> {
  await outboxFor(userId).purgeChild(childId);
}

export function outboxFor(userId: string) {
  let box = boxes.get(userId);
  if (!box) {
    const key = `bilsem.outbox.v1.${userId}`;
    box = createOutbox(
      { get: () => AsyncStorage.getItem(key), set: (v) => (forgotten.has(userId) ? Promise.resolve() : AsyncStorage.setItem(key, v)) },
      {
        answers: asUser(userId, pushAnswers),
        profile: asUser(userId, pushProfile),
        results: asUser(userId, pushTestResults),
      },
      (kind, item, error) => console.warn(`[outbox] kalıcı hata, ${kind} atıldı`, error, item),
    );
    boxes.set(userId, box);
  }
  return box;
}
