import { newProfile } from '@/core/adaptive';

import { createOutbox, isPermanent, type AnswerRow, type ResultRow, type Sender, type Store } from '../outboxCore';

const memoryStore = (): Store & { value: string | null } => {
  const s = { value: null as string | null, get: async () => s.value, set: async (v: string) => void (s.value = v) };
  return s;
};

let n = 0;
const answer = (over: Partial<AnswerRow> = {}): AnswerRow => ({
  id: `a${++n}`,
  child_id: 'c1',
  skill: 'memory',
  difficulty: 2,
  correct: true,
  mode: 'study',
  answered_at: '2026-12-01T00:00:00Z',
  ...over,
});

const pgError = (code: string) => Object.assign(new Error(code), { code });
const networkError = () => Object.assign(new Error('Failed to fetch'), { code: '' });

/** Sunucu taklidi: `bad` id'li satırı içeren her gönderim kalıcı hatayla reddedilir (DB toplu insert gibi). */
function fakeServer(opts: { bad?: Set<string>; offline?: boolean; badProfiles?: Set<string> } = {}) {
  const saved = new Map<string, AnswerRow>();
  const profiles: string[] = [];
  const results: string[] = [];
  const send: Sender = {
    answers: async (rows) => {
      if (opts.offline) throw networkError();
      if (rows.some((r) => opts.bad?.has(r.id))) throw pgError('23514');
      rows.forEach((r) => saved.set(r.id, r));
    },
    profile: async (childId) => {
      if (opts.offline) throw networkError();
      if (opts.badProfiles?.has(childId)) throw pgError('42501');
      profiles.push(childId);
    },
    results: async (rows) => {
      if (opts.offline) throw networkError();
      if (rows.some((r) => r.test_id === 'bozuk-01')) throw pgError('23503');
      rows.forEach((r) => results.push(`${r.test_id}:${r.best_correct}`));
    },
  };
  return { send, saved, profiles, results };
}

test('kalıcı/geçici hata ayrımı', () => {
  expect(isPermanent(pgError('23514'))).toBe(true); // CHECK
  expect(isPermanent(pgError('23503'))).toBe(true); // FK: çocuk silinmiş
  expect(isPermanent(pgError('22P02'))).toBe(true); // geçersiz veri
  expect(isPermanent(pgError('42501'))).toBe(true); // RLS
  expect(isPermanent(networkError())).toBe(false);
  expect(isPermanent(pgError('PGRST301'))).toBe(false); // oturum süresi doldu
  expect(isPermanent(null)).toBe(false);
});

test('tek bozuk cevap kuyruğu kilitlemez: diğerleri gider, bozuk olan atılır', async () => {
  const [ok1, bad, ok2] = [answer(), answer(), answer()];
  const server = fakeServer({ bad: new Set([bad.id]) });
  const dropped: unknown[] = [];
  const box = createOutbox(memoryStore(), server.send, (_k, item) => dropped.push(item));
  for (const a of [ok1, bad, ok2]) await box.enqueue(a, newProfile());
  await box.flush();
  expect([...server.saved.keys()]).toEqual([ok1.id, ok2.id]);
  expect(dropped).toEqual([bad]);
  expect(await box.pending()).toEqual({ answers: 0, profiles: 0, results: 0 });
});

test('çevrimdışıyken hiçbir şey kaybolmaz; bağlantı gelince hepsi gider', async () => {
  const store = memoryStore();
  const offline = fakeServer({ offline: true });
  const box = createOutbox(store, offline.send);
  await box.enqueue(answer(), newProfile());
  await box.enqueue(answer(), newProfile());
  await box.flush();
  expect(await box.pending()).toEqual({ answers: 2, profiles: 1, results: 0 });

  // Uygulama yeniden açıldı (yeni örnek, aynı depolama) ve internet geldi.
  const online = fakeServer();
  const reopened = createOutbox(store, online.send);
  await reopened.flush();
  expect(online.saved.size).toBe(2);
  expect(online.profiles).toEqual(['c1']);
  expect(await reopened.pending()).toEqual({ answers: 0, profiles: 0, results: 0 });
});

test('gönderim sürerken gelen cevap kaybolmaz', async () => {
  let release!: () => void;
  const gate = new Promise<void>((r) => (release = r));
  const saved: string[] = [];
  const send: Sender = {
    answers: async (rows) => {
      await gate;
      saved.push(...rows.map((r) => r.id));
    },
    profile: async () => {},
    results: async () => {},
  };
  const box = createOutbox(memoryStore(), send);
  const first = answer();
  await box.enqueue(first, newProfile());
  const flushing = box.flush();
  const late = answer();
  await box.enqueue(late, newProfile()); // gönderim beklerken
  release();
  await flushing;
  expect(saved).toEqual([first.id]);
  // Geç gelen cevap kuyrukta kalır. (Profil, cevaplardan sonra okunduğu için en güncel hali zaten gitti.)
  expect((await box.pending()).answers).toBe(1);
  await box.flush();
  expect(saved).toEqual([first.id, late.id]);
});

test('silinmiş çocuğun özeti (RLS reddi) atılır, diğer çocuğunki gider', async () => {
  const server = fakeServer({ badProfiles: new Set(['gone']) });
  const box = createOutbox(memoryStore(), server.send);
  await box.enqueue(answer({ child_id: 'gone' }), newProfile());
  await box.enqueue(answer({ child_id: 'c1' }), newProfile());
  await box.flush();
  expect(server.profiles).toEqual(['c1']);
  expect(await box.pending()).toEqual({ answers: 0, profiles: 0, results: 0 });
});

test('oturum değişince (kodsuz hata) kuyruk silinmez', async () => {
  const box = createOutbox(memoryStore(), {
    answers: async () => {
      throw new Error('Oturum bu veliye ait değil; gönderim ertelendi'); // outbox.ts asUser
    },
    profile: async () => {},
    results: async () => {},
  });
  await box.enqueue(answer(), newProfile());
  await box.flush();
  expect(await box.pending()).toEqual({ answers: 1, profiles: 1, results: 0 });
});

test('aynı anda iki flush tek gönderim yapar', async () => {
  let calls = 0;
  const box = createOutbox(memoryStore(), { answers: async () => void calls++, profile: async () => {}, results: async () => {} });
  await box.enqueue(answer(), newProfile());
  await Promise.all([box.flush(), box.flush()]);
  expect(calls).toBe(1);
});

test('purgeChild silinen çocuğun bekleyen cevap ve profilini atar, diğerlerini tutar', async () => {
  const store = memoryStore();
  const box = createOutbox(store, fakeServer({ offline: true }).send);
  await box.enqueue(answer({ child_id: 'c1' }), newProfile());
  await box.enqueue(answer({ child_id: 'c2' }), newProfile());
  await box.purgeChild('c1');
  expect(await box.pending()).toEqual({ answers: 1, profiles: 1, results: 0 });
  expect(JSON.parse(store.value!).answers.map((a: AnswerRow) => a.child_id)).toEqual(['c2']);
});

test('clear: süren gönderim bitince silinen kuyruk diske geri yazılmaz', async () => {
  const store = memoryStore();
  let release!: () => void;
  const gate = new Promise<void>((r) => (release = r));
  const box = createOutbox(store, {
    answers: async () => {
      await gate;
      throw networkError(); // geçici hata: normalde kuyruk diske geri yazılırdı
    },
    profile: async () => {},
    results: async () => {},
  });
  await box.enqueue(answer(), newProfile());
  const flushing = box.flush();
  const cleared = box.clear();
  store.value = null; // forgetOutbox'ın diskten silmesi
  release();
  await Promise.all([flushing, cleared]);
  expect(store.value).toBeNull();
  expect(await box.pending()).toEqual({ answers: 0, profiles: 0, results: 0 });
});

const result = (test_id: string, best_correct: number, over: Partial<ResultRow> = {}): ResultRow => ({
  child_id: 'c1', test_id, best_correct, best_stars: 0, attempts: 1, ...over,
});

test('test sonucu: aynı testin yeni sonucu eskisinin yerine geçer, çevrimdışıyken kalır', async () => {
  const store = memoryStore();
  const box = createOutbox(store, fakeServer({ offline: true }).send);
  await box.enqueueResult(result('rotation-01', 5));
  await box.enqueueResult(result('rotation-01', 8, { attempts: 2 }));
  await box.enqueueResult(result('rotation-02', 4));
  await box.flush();
  expect(await box.pending()).toEqual({ answers: 0, profiles: 0, results: 2 });
  const online = fakeServer();
  await createOutbox(store, online.send).flush();
  expect(online.results.sort()).toEqual(['rotation-01:8', 'rotation-02:4']);
});

test('reddedilen test sonucu atılır, diğerleri gider; silinen çocuğun sonucu kuyruktan çıkar', async () => {
  const server = fakeServer();
  const dropped: unknown[] = [];
  const box = createOutbox(memoryStore(), server.send, (k, item) => dropped.push([k, item]));
  const bad = result('bozuk-01', 3);
  await box.enqueueResult(bad);
  await box.enqueueResult(result('rotation-01', 9));
  await box.flush();
  expect(server.results).toEqual(['rotation-01:9']);
  expect(dropped).toEqual([['result', bad]]);
  await box.enqueueResult(result('rotation-03', 7, { child_id: 'c2' }));
  await box.purgeChild('c2');
  expect(await box.pending()).toEqual({ answers: 0, profiles: 0, results: 0 });
});

test('eski sürümün kuyruğu (results alanı yok) okunur', async () => {
  const store = memoryStore();
  store.value = JSON.stringify({ answers: [answer()], profiles: {} });
  const server = fakeServer();
  const box = createOutbox(store, server.send);
  expect(await box.pending()).toEqual({ answers: 1, profiles: 0, results: 0 });
  await box.flush();
  expect(server.saved.size).toBe(1);
});
