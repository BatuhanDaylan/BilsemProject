// Yük testi: N sanal kullanıcı AYNI ANDA uygulamanın yaptığı istekleri yapar; gecikme ve hata ölçülür.
// Çalıştır (proje kökünden): npm run load:test -- --users 40 --minutes 3
//
// Gerçek, ortak Supabase'e yük bindirir → kısa tut, ekip arkadaşına haber ver.
// Her 5 sanal kullanıcı bir test velisi hesabını paylaşır (aynı velinin birden çok cihazı gibi): Supabase aynı IP'den
// kısa sürede açılan hesap sayısını sınırlar; ölçmek istediğimiz veritabanı yükü, her sanal kullanıcının kendi
// çocuğu ve kendi istekleri olduğu için aynı kalır. Sonunda test velileri (cascade: çocuk/cevap/özet) silinir.
import { randomUUID } from 'node:crypto';
import { performance } from 'node:perf_hooks';

import { createClient } from '@supabase/supabase-js';

import { connect } from '../supabase/db.mjs';

const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const key = process.env.EXPO_PUBLIC_SUPABASE_KEY;
if (!url || !key) throw new Error('.env içinde EXPO_PUBLIC_SUPABASE_URL ve EXPO_PUBLIC_SUPABASE_KEY gerekli');

const arg = (name, fallback) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > 0 ? Number(process.argv[i + 1]) : fallback;
};
const USERS = arg('users', 40);
const MINUTES = arg('minutes', 3);
const PER_ACCOUNT = 5;
const runId = Date.now().toString(36);
const domain = process.env.CHECK_EMAIL_DOMAIN ?? 'mailinator.com';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const between = (min, max) => min + Math.random() * (max - min);

// --- Ölçüm ---------------------------------------------------------------------------------------------------
const stats = new Map(); // işlem → { ms: number[], errors: Map<kod, sayı> }
async function timed(op, fn) {
  const s = stats.get(op) ?? { ms: [], errors: new Map() };
  stats.set(op, s);
  const t0 = performance.now();
  let r;
  try {
    r = await fn();
  } catch (e) {
    r = { error: { code: 'istisna', message: String(e) } };
  }
  const dt = performance.now() - t0;
  if (r?.error) {
    const code = r.error.code ?? r.error.status ?? 'hata';
    s.errors.set(code, (s.errors.get(code) ?? 0) + 1);
  } else s.ms.push(dt);
  return r;
}
const pct = (sorted, p) => (sorted.length ? sorted[Math.min(sorted.length - 1, Math.floor((p / 100) * sorted.length))] : 0);

// --- Test velileri -------------------------------------------------------------------------------------------
const createdEmails = [];
async function newAccount(i) {
  const client = createClient(url, key, { auth: { persistSession: false } });
  const email = `bilsem-load-${runId}-${i}@${domain}`;
  const password = `Load-${randomUUID()}`;
  createdEmails.push(email);
  for (let attempt = 0; ; attempt++) {
    const { data, error } = await client.auth.signUp({ email, password });
    if (!error) {
      if (data.session) return client;
      // "Confirm email" açık: test velisini DB'den onayla, sonra giriş yap.
      const db = await connect();
      if (!db) throw new Error('E-posta onayı açık ve supabase/.env yok');
      await db.query('update auth.users set email_confirmed_at = now() where email = $1', [email]);
      await db.end();
      const signIn = await client.auth.signInWithPassword({ email, password });
      if (signIn.error) throw new Error(`signIn: ${signIn.error.message}`);
      return client;
    }
    if (error.status !== 429 || attempt >= 5) throw new Error(`signUp ${i}: ${error.message}`);
    await sleep(2000 * 2 ** attempt); // kayıt hız sınırı: bekle, tekrar dene
  }
}

// --- Sanal kullanıcı: uygulamanın çalışma ekranındaki davranışı ------------------------------------------------
async function virtualUser(client, n, deadline) {
  const { data: child } = await timed('çocuk ekle', () =>
    client.from('children').insert({ name: `Yük ${n}`, grade: 1 + (n % 3) }).select('id').single(),
  );
  if (!child) return;
  let attempts = 0;
  let correct = 0;
  for (let i = 0; Date.now() < deadline; i++) {
    await sleep(between(2000, 5000)); // çocuk bir soruyu 2-5 sn'de cevaplar
    const ok = Math.random() < 0.7;
    attempts++;
    if (ok) correct++;
    await timed('cevap kaydet', () =>
      client.from('answers').insert({
        id: randomUUID(), child_id: child.id, skill: 'memory', difficulty: 2, correct: ok, mode: 'study',
      }),
    );
    await timed('beceri özeti', () =>
      client.from('skill_stats').upsert(
        { child_id: child.id, skill: 'memory', ability: 2.5, attempts, correct },
        { onConflict: 'child_id,skill' },
      ),
    );
    if (i % 10 === 9) await timed('veli raporu', () => client.rpc('child_report', { cid: child.id, p_days: 7 }));
  }
}

async function deleteTestAccounts() {
  const db = await connect();
  if (!db) return console.log(`(test velileri silinmedi: supabase/.env yok) ${createdEmails.join(', ')}`);
  const { rowCount } = await db.query('delete from auth.users where email = any($1)', [createdEmails]);
  await db.end();
  console.log(`(${rowCount} test velisi ve tüm verileri silindi)`);
}

// --- Çalıştır ------------------------------------------------------------------------------------------------
const accounts = Math.ceil(USERS / PER_ACCOUNT);
console.log(`Yük testi: ${USERS} eşzamanlı sanal kullanıcı, ${MINUTES} dk, ${accounts} test velisi hesabı`);
let failed = false;
const started = Date.now();
try {
  const clients = [];
  for (let i = 0; i < accounts; i++) clients.push(await newAccount(i));
  console.log('Hesaplar hazır; tüm sanal kullanıcılar aynı anda başlıyor...');
  const deadline = Date.now() + MINUTES * 60_000;
  await Promise.all(Array.from({ length: USERS }, (_, n) => virtualUser(clients[n % accounts], n, deadline)));
} catch (e) {
  failed = true;
  console.log(`✗ beklenmeyen hata, test durdu: ${e.message}`);
} finally {
  const rows = [...stats].map(([op, s]) => {
    const sorted = [...s.ms].sort((a, b) => a - b);
    const errs = [...s.errors.values()].reduce((a, b) => a + b, 0);
    return {
      işlem: op,
      istek: sorted.length + errs,
      hata: errs ? `${errs} (${[...s.errors].map(([c, k]) => `${c}×${k}`).join(', ')})` : 0,
      'p50 ms': Math.round(pct(sorted, 50)),
      'p95 ms': Math.round(pct(sorted, 95)),
      'p99 ms': Math.round(pct(sorted, 99)),
      'en uzun ms': Math.round(sorted.at(-1) ?? 0),
    };
  });
  const total = rows.reduce((a, r) => a + r.istek, 0);
  const totalErr = [...stats.values()].reduce((a, s) => a + [...s.errors.values()].reduce((x, y) => x + y, 0), 0);
  console.table(rows);
  const secs = (Date.now() - started) / 1000;
  console.log(`Toplam ${total} istek, ${totalErr} hata (%${total ? ((100 * totalErr) / total).toFixed(2) : 0}), ` +
    `${(total / secs).toFixed(1)} istek/sn, ${USERS} eşzamanlı kullanıcı`);
  await deleteTestAccounts();
  process.exit(failed || totalErr ? 1 : 0);
}
