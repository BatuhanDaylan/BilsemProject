// Yük testi: N sanal kullanıcı AYNI ANDA uygulamanın yaptığı istekleri yapar; gecikme ve hata ölçülür.
// Çalıştır (proje kökünden): npm run load:test -- --users 40 --minutes 3
//
// Gerçek, ortak Supabase'e yük bindirir → kısa tut, ekip arkadaşına haber ver. Ctrl+C güvenli: test velileri yine silinir.
// Her 5 sanal kullanıcı bir test velisi hesabını paylaşır (aynı velinin birden çok cihazı gibi): Supabase aynı IP'den
// kısa sürede açılan hesap sayısını sınırlar; ölçmek istediğimiz veritabanı yükü, her sanal kullanıcının kendi
// çocuğu ve kendi istekleri olduğu için aynı kalır. Sonunda test velileri (cascade: çocuk/cevap/özet) silinir.
// Sınırlar: tüm trafik tek bilgisayardan (tek IP, ortak bağlantılar → TLS el sıkışması yok, gecikme biraz iyimser);
// açılış okumaları (çocuk listesi, profil, soru bankası) modellenmez.
import { randomUUID } from 'node:crypto';
import { performance } from 'node:perf_hooks';

import { createClient } from '@supabase/supabase-js';

import { connect } from '../supabase/db.mjs';

const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const key = process.env.EXPO_PUBLIC_SUPABASE_KEY;
if (!url || !key) throw new Error('.env içinde EXPO_PUBLIC_SUPABASE_URL ve EXPO_PUBLIC_SUPABASE_KEY gerekli');

const arg = (name, fallback) => {
  const i = process.argv.indexOf(`--${name}`);
  if (i < 0) return fallback;
  const n = Number(process.argv[i + 1]);
  if (!Number.isFinite(n) || n <= 0) throw new Error(`--${name} pozitif bir sayı olmalı`);
  return n;
};
const USERS = Math.round(arg('users', 40));
const MINUTES = arg('minutes', 3);
const PER_ACCOUNT = 5;
// Uygulamadaki beceriler (src/core/types.ts SKILLS): pushProfile her cevapta profilin TÜM satırlarını gönderir.
const SKILLS = [
  'pattern', 'matrix', 'number', 'memory', 'mirror', 'rotation', 'verbal', 'analogy', 'cipher',
  'subgrid', 'complete', 'odd', 'shadow', 'assemble', 'cubes',
  'relation', 'closure', 'puzzle', 'hidden', 'count', 'balance', 'fold',
  'topview', 'span', 'difference', 'constancy', 'negative', 'cubenet', 'path',
];
const runId = Date.now().toString(36);
const domain = process.env.CHECK_EMAIL_DOMAIN ?? 'mailinator.com';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const between = (min, max) => min + Math.random() * (max - min);

// --- Durdurma: Ctrl+C / SIGTERM'de sanal kullanıcılar durur, temizlik yine çalışır ------------------------------
let stopping = false;
const onSignal = async () => {
  if (stopping) {
    // İkinci Ctrl+C: beklemeden temizle ve çık.
    await cleanup();
    process.exit(130);
  }
  stopping = true;
  console.log('\nDurduruluyor... (temizlik için bekleyin; zorla çıkmak için tekrar Ctrl+C)');
};
process.on('SIGINT', onSignal);
process.on('SIGTERM', onSignal);

// --- Ölçüm ---------------------------------------------------------------------------------------------------
const stats = new Map(); // işlem → { ms: number[] (yalnızca başarılı), errors: Map<etiket, sayı> }
async function timed(op, fn) {
  const s = stats.get(op) ?? { ms: [], errors: new Map() };
  stats.set(op, s);
  const t0 = performance.now();
  let r;
  try {
    r = await fn();
  } catch (e) {
    r = { error: { name: e?.name ?? 'istisna', message: String(e) } };
  }
  const dt = performance.now() - t0;
  if (r?.error) {
    // postgrest ağ hatasında code '' verir; JSON olmayan ağ geçidi cevabında (502/503/504) code hiç yoktur.
    const label = r.error.code || (r.status ? `HTTP ${r.status}` : '') || r.error.name || 'hata';
    s.errors.set(label, (s.errors.get(label) ?? 0) + 1);
  } else s.ms.push(dt);
  return r;
}
// En yakın sıra yöntemi: p50 = ⌈0,5·n⌉. sıradaki değer.
const pct = (sorted, p) => (sorted.length ? sorted[Math.max(0, Math.ceil((p / 100) * sorted.length) - 1)] : 0);

// --- Test velileri -------------------------------------------------------------------------------------------
const createdEmails = [];
async function newAccount(i) {
  const client = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  const email = `bilsem-load-${runId}-${i}@${domain}`;
  const password = `Load-${randomUUID()}`;
  createdEmails.push(email); // signUp yarıda kalsa da temizlikte silinsin
  for (let attempt = 0; ; attempt++) {
    const { data, error } = await client.auth.signUp({ email, password });
    if (!error) {
      if (data.session) return client;
      // "Confirm email" açık: test velisini DB'den onayla, sonra giriş yap.
      const db = await connect();
      if (!db) throw new Error('E-posta onayı açık ve supabase/.env yok');
      try {
        await db.query('update auth.users set email_confirmed_at = now() where email = $1', [email]);
      } finally {
        await db.end();
      }
      const signIn = await client.auth.signInWithPassword({ email, password });
      if (signIn.error) throw new Error(`signIn: ${signIn.error.message}`);
      return client;
    }
    if (error.status !== 429 || attempt >= 5 || stopping) throw new Error(`signUp ${i}: ${error.message}`);
    await sleep(2000 * 2 ** attempt); // kayıt hız sınırı: bekle, tekrar dene
  }
}

let cleanedUp = false;
/** Bir kez çalışır; önce silinecek adresleri yazar ki silme başarısız olursa elle silinebilsin. */
async function cleanup() {
  if (cleanedUp || !createdEmails.length) return;
  cleanedUp = true;
  console.log(`Test velileri siliniyor (${createdEmails.length}): ${createdEmails.join(', ')}`);
  let db = null;
  try {
    db = await connect();
    if (!db) return console.log('✗ supabase/.env yok: yukarıdaki test velileri SİLİNMEDİ (Supabase → Authentication → Users)');
    const { rowCount } = await db.query('delete from auth.users where email = any($1)', [createdEmails]);
    console.log(`(${rowCount} test velisi ve tüm verileri silindi)`);
  } catch (e) {
    console.log(`✗ Temizlik başarısız (${e.message}): yukarıdaki test velilerini elle silin`);
  } finally {
    await db?.end().catch(() => {});
  }
}

// --- Sanal kullanıcı: uygulamanın çalışma ekranındaki davranışı ------------------------------------------------
let activeUsers = 0;
async function virtualUser(client, n, deadline) {
  const { data: child } = await timed('çocuk ekle', () =>
    client.from('children').insert({ name: `Yük ${n}`, grade: 1 + (n % 3) }).select('id').single(),
  );
  if (!child) return; // çocuk eklenemedi → bu sanal kullanıcı hiç çalışmadı (etkin sayısına girmez)
  activeUsers++;
  const profile = Object.fromEntries(SKILLS.map((s) => [s, { ability: 2.5, attempts: 0, correct: 0 }]));
  for (let i = 0; !stopping; i++) {
    await sleep(between(2000, 5000)); // çocuk bir soruyu 2-5 sn'de cevaplar
    if (stopping || Date.now() >= deadline) break;
    const skill = SKILLS[i % SKILLS.length];
    const ok = Math.random() < 0.7;
    profile[skill] = { ...profile[skill], attempts: profile[skill].attempts + 1, correct: profile[skill].correct + (ok ? 1 : 0) };
    await timed('cevap kaydet', () =>
      client.from('answers').insert({
        id: randomUUID(), child_id: child.id, skill, difficulty: 2, correct: ok, mode: 'study',
      }),
    );
    // Uygulama gibi (src/data/remote.ts pushProfile): her cevapta tüm becerilerin özeti tek upsert'te.
    await timed('beceri özeti (29 satır)', () =>
      client.from('skill_stats').upsert(
        SKILLS.map((s) => ({ child_id: child.id, skill: s, ...profile[s] })),
        { onConflict: 'child_id,skill' },
      ),
    );
    // Varsayım: veli raporu her 10 cevapta bir (uygulamada yalnızca veli paneli açılınca çağrılır → gerçekte daha seyrek).
    if (i % 10 === 9) await timed('veli raporu', () => client.rpc('child_report', { cid: child.id, p_days: 7 }));
  }
}

// --- Çalıştır ------------------------------------------------------------------------------------------------
const accounts = Math.ceil(USERS / PER_ACCOUNT);
console.log(`Yük testi: ${USERS} sanal kullanıcı, ${MINUTES} dk, ${accounts} test velisi hesabı`);
let failed = false;
let loadStarted = 0;
let loadEnded = 0;
try {
  const clients = [];
  for (let i = 0; i < accounts && !stopping; i++) clients.push(await newAccount(i));
  if (!stopping) {
    console.log('Hesaplar hazır; tüm sanal kullanıcılar aynı anda başlıyor...');
    loadStarted = Date.now(); // istek/sn yalnızca yük süresinden hesaplanır (hesap açma hariç)
    const deadline = loadStarted + MINUTES * 60_000;
    await Promise.all(Array.from({ length: USERS }, (_, n) => virtualUser(clients[n % accounts], n, deadline)));
    loadEnded = Date.now();
  }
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
  if (rows.length) {
    console.table(rows);
    console.log('Süreler yalnızca başarılı isteklerin; hatalı istekler "hata" sütununda.');
    const secs = loadStarted ? ((loadEnded || Date.now()) - loadStarted) / 1000 : 0;
    console.log(`Toplam ${total} istek, ${totalErr} hata (%${total ? ((100 * totalErr) / total).toFixed(2) : 0}), ` +
      `${secs ? (total / secs).toFixed(1) : '-'} istek/sn, ${activeUsers}/${USERS} sanal kullanıcı etkin`);
  }
  await cleanup();
  process.exitCode = failed || totalErr || stopping ? 1 : 0;
  process.exit();
}
