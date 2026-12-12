import type { Profile } from '@/core/adaptive';
import type { Skill } from '@/core/types';

/*
 * Çevrimdışı kuyruk çekirdeği (Supabase/AsyncStorage'dan bağımsız → birim test edilir).
 * - Geçici hata (ağ yok, 5xx, oturum süresi): her şey kuyrukta kalır, sonra yeniden denenir.
 * - Kalıcı hata (DB veriyi reddetti): o kayıt atılır; tek bozuk kayıt kuyruğu KİLİTLEMEZ.
 * - Gönderim sürerken gelen yeni kayıt kaybolmaz: yalnızca işlenenler silinir.
 */
export type AnswerRow = {
  id: string;
  child_id: string;
  skill: Skill;
  difficulty: number;
  correct: boolean;
  variant?: string | null; // soru tipi (variants.ts); eski kayıtlarda yok
  mode: 'study' | 'exam';
  answered_at: string;
};

export type Store = { get: () => Promise<string | null>; set: (value: string) => Promise<void> };
export type Sender = {
  answers: (rows: AnswerRow[]) => Promise<void>;
  profile: (childId: string, profile: Profile) => Promise<void>;
};
type State = { answers: AnswerRow[]; profiles: Record<string, Profile> };

/** Postgres veri (22xxx) ve bütünlük (23xxx: CHECK, FK, ...) hataları ile RLS reddi (42501) tekrar denenince geçmez. */
export function isPermanent(error: unknown): boolean {
  const code = (error as { code?: unknown } | null)?.code;
  return typeof code === 'string' && (/^2[23]/.test(code) || code === '42501');
}

export function createOutbox(
  store: Store,
  send: Sender,
  onDrop: (kind: 'answer' | 'profile', item: unknown, error: unknown) => void = () => {},
) {
  let state: State | null = null;
  let flushing: Promise<void> | null = null;
  let disposed = false; // clear() sonrası: süren gönderimin finally'si silinen kuyruğu diske geri yazmasın

  async function load(): Promise<State> {
    if (state) return state;
    try {
      const raw = await store.get();
      state = raw ? JSON.parse(raw) : { answers: [], profiles: {} };
    } catch {
      state = { answers: [], profiles: {} };
    }
    return state!;
  }
  const persist = () => (disposed ? Promise.resolve() : store.set(JSON.stringify(state)).catch(() => {}));

  async function sendAnswers(rows: AnswerRow[], done: Set<string>) {
    try {
      await send.answers(rows);
      rows.forEach((r) => done.add(r.id));
    } catch (e) {
      if (!isPermanent(e)) throw e;
      // Toplu gönderimde kalıcı hatalı satır var: tek tek gönder, yalnızca bozuk olanı at.
      for (const r of rows) {
        try {
          await send.answers([r]);
        } catch (e2) {
          if (!isPermanent(e2)) throw e2;
          onDrop('answer', r, e2);
        }
        done.add(r.id);
      }
    }
  }

  async function run() {
    const s = await load();
    const batch = [...s.answers];
    const done = new Set<string>();
    try {
      await sendAnswers(batch, done);
      for (const [childId, p] of Object.entries({ ...s.profiles })) {
        try {
          await send.profile(childId, p);
        } catch (e) {
          if (!isPermanent(e)) throw e;
          onDrop('profile', { childId, profile: p }, e);
        }
        if (s.profiles[childId] === p) delete s.profiles[childId]; // gönderim sırasında değişmediyse
      }
    } catch {
      // Geçici hata: işlenmeyenler kuyrukta kalır, sonraki cevapta veya açılışta yeniden denenir.
    } finally {
      s.answers = s.answers.filter((a) => !done.has(a.id));
      await persist();
    }
  }

  return {
    async enqueue(answer: AnswerRow, profile: Profile) {
      const s = await load();
      s.answers.push(answer);
      s.profiles[answer.child_id] = profile;
      await persist();
    },
    /** Aynı anda tek gönderim; çağıran mevcut gönderimi bekler. */
    flush(): Promise<void> {
      flushing ??= run().finally(() => {
        flushing = null;
      });
      return flushing;
    },
    /** Silinen çocuğun bekleyen cevap ve profilini at (artık gönderilecek çocuk yok). */
    async purgeChild(childId: string) {
      const s = await load();
      s.answers = s.answers.filter((a) => a.child_id !== childId);
      delete s.profiles[childId];
      await persist();
    },
    /** Hesap silindi: süren gönderimi bekle, kuyruğu boşalt ve bir daha diske yazma. */
    async clear() {
      disposed = true;
      await flushing?.catch(() => {});
      state = { answers: [], profiles: {} };
    },
    /** Test/teşhis için kuyruktaki durum. */
    async pending() {
      const s = await load();
      return { answers: s.answers.length, profiles: Object.keys(s.profiles).length };
    },
  };
}
