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
  test_id?: string | null; // numaralı konu testinde verildiyse (DECISIONS #8)
};

/** Konu testinin en iyi sonucu (test_results). Sunucu tetikleyicisi en iyiyi korur; burada son gönderilecek değer. */
export type ResultRow = {
  child_id: string;
  test_id: string;
  best_correct: number;
  best_stars: number;
  attempts: number;
};

export type Store = { get: () => Promise<string | null>; set: (value: string) => Promise<void> };
export type Sender = {
  answers: (rows: AnswerRow[]) => Promise<void>;
  profile: (childId: string, profile: Profile) => Promise<void>;
  results: (rows: ResultRow[]) => Promise<void>;
};
// results: çocuk:test anahtarıyla; aynı testin yeni sonucu eskisinin yerine geçer.
type State = { answers: AnswerRow[]; profiles: Record<string, Profile>; results: Record<string, ResultRow> };
const resultKey = (r: ResultRow) => `${r.child_id}:${r.test_id}`;

/** Postgres veri (22xxx) ve bütünlük (23xxx: CHECK, FK, ...) hataları ile RLS reddi (42501) tekrar denenince geçmez. */
export function isPermanent(error: unknown): boolean {
  const code = (error as { code?: unknown } | null)?.code;
  return typeof code === 'string' && (/^2[23]/.test(code) || code === '42501');
}

export function createOutbox(
  store: Store,
  send: Sender,
  onDrop: (kind: 'answer' | 'profile' | 'result', item: unknown, error: unknown) => void = () => {},
) {
  let state: State | null = null;
  let flushing: Promise<void> | null = null;
  let disposed = false; // clear() sonrası: süren gönderimin finally'si silinen kuyruğu diske geri yazmasın

  async function load(): Promise<State> {
    if (state) return state;
    try {
      const raw = await store.get();
      const parsed = raw ? JSON.parse(raw) : {};
      // Eski sürümün kuyruğunda results yok.
      state = { answers: parsed.answers ?? [], profiles: parsed.profiles ?? {}, results: parsed.results ?? {} };
    } catch {
      state = { answers: [], profiles: {}, results: {} };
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
      const results = Object.values(s.results);
      if (results.length) {
        try {
          await send.results(results);
        } catch (e) {
          if (!isPermanent(e)) throw e;
          // Toplu gönderimde bozuk satır: tek tek gönder, yalnızca reddedileni at.
          for (const r of results) {
            try {
              await send.results([r]);
            } catch (e2) {
              if (!isPermanent(e2)) throw e2;
              onDrop('result', r, e2);
            }
          }
        }
        for (const r of results) if (s.results[resultKey(r)] === r) delete s.results[resultKey(r)];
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
    /** Testin en iyi sonucunu kuyruğa yaz (aynı testin bekleyen sonucunun yerine geçer). */
    async enqueueResult(row: ResultRow) {
      const s = await load();
      s.results[resultKey(row)] = row;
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
      for (const [k, r] of Object.entries(s.results)) if (r.child_id === childId) delete s.results[k];
      await persist();
    },
    /** Hesap silindi: süren gönderimi bekle, kuyruğu boşalt ve bir daha diske yazma. */
    async clear() {
      disposed = true;
      await flushing?.catch(() => {});
      state = { answers: [], profiles: {}, results: {} };
    },
    /** Test/teşhis için kuyruktaki durum. */
    async pending() {
      const s = await load();
      return { answers: s.answers.length, profiles: Object.keys(s.profiles).length, results: Object.keys(s.results).length };
    },
  };
}
