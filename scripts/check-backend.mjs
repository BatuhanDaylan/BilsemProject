// Supabase şemasını uygulamasız uçtan uca doğrular (RLS, trigger, kısıtlar, idempotent cevap).
// Çalıştır (proje kökünden): node --env-file=.env scripts/check-backend.mjs
// İki test velisi oluşturur; supabase/.env'de SUPABASE_DB_URL varsa sonunda yalnızca bunları siler.
import { randomUUID } from 'node:crypto';
import fs from 'node:fs';

import { createClient } from '@supabase/supabase-js';

const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const key = process.env.EXPO_PUBLIC_SUPABASE_KEY;
// Supabase example.com'u geçersiz sayar. Herkese açık test kutusu: yanlışlıkla posta gitse de gerçek kişiye ulaşmaz.
const domain = process.env.CHECK_EMAIL_DOMAIN ?? 'mailinator.com';
if (!url || !key) throw new Error('.env içinde EXPO_PUBLIC_SUPABASE_URL ve EXPO_PUBLIC_SUPABASE_KEY gerekli');

let failed = 0;
const check = (ok, name, detail = '') => {
  console.log(`${ok ? '✓' : '✗'} ${name}${ok ? '' : `  ${detail}`}`);
  if (!ok) failed++;
};

const createdEmails = [];
async function newParent(tag) {
  const client = createClient(url, key, { auth: { persistSession: false } });
  const email = `bilsem-check-${tag}-${Date.now()}@${domain}`;
  createdEmails.push(email);
  const { data, error } = await client.auth.signUp({ email, password: `Test-${randomUUID()}` });
  if (error) throw new Error(`signUp (${tag}): ${error.message}`);
  if (!data.session) throw new Error('signUp oturum döndürmedi: Authentication → Providers → Email → "Confirm email" kapat');
  return client;
}

const a = await newParent('a');
const b = await newParent('b');
const anon = createClient(url, key, { auth: { persistSession: false } });

// Hata TÜRÜNE bak: "bir hata oldu" yetmez (yetki hatası, kısıt testini yanlışlıkla geçirebilir).
const isCheckViolation = (r) => r.error?.code === '23514';
const isRlsViolation = (r) => r.error?.code === '42501' && /row-level security/i.test(r.error.message);
const why = (r) => (r.error ? `${r.error.code}: ${r.error.message}` : 'hata yok');

// Çocuk ekleme + kısıtlar
const { data: child, error: addErr } = await a.from('children').insert({ name: 'Test Çocuk', grade: 2 }).select().single();
check(!addErr && child, 'veli kendi çocuğunu ekler', addErr?.message);
if (!child) {
  console.log('\nÇocuk eklenemedi; kalan kontroller buna bağlı, durduruldu.');
  process.exit(1);
}
let r = await a.from('children').insert({ name: 'X', grade: 4 });
check(isCheckViolation(r), 'sınıf 1-3 dışı reddedilir (CHECK)', why(r));
r = await a.from('children').insert({ name: '   ', grade: 1 });
check(isCheckViolation(r), 'boş ad reddedilir (CHECK)', why(r));

// RLS: başka veli ve anonim göremez/yazamaz
r = await b.from('children').select('id').eq('id', child.id);
check(!r.error && r.data.length === 0, 'başka veli çocuğu göremez (RLS)', why(r));
r = await anon.from('children').select('id');
check(r.error?.code === '42501' || r.data?.length === 0, 'giriş yapmamış kullanıcı hiçbir çocuğu göremez', why(r));
const stat = (attempts, correct = 0) => ({ child_id: child.id, skill: 'memory', ability: 2.5, attempts, correct });
r = await b.from('skill_stats').insert(stat(1));
check(isRlsViolation(r), 'başka veli beceri özetine yazamaz (RLS)', why(r));
const answer = { id: randomUUID(), child_id: child.id, skill: 'memory', difficulty: 2, correct: true, mode: 'study' };
r = await b.from('answers').insert(answer);
check(isRlsViolation(r), 'başka veli cevap günlüğüne yazamaz (RLS)', why(r));

// Trigger: attempts geri gidemez
r = await a.from('skill_stats').upsert(stat(5, 3), { onConflict: 'child_id,skill' });
check(!r.error, 'veli beceri özetini yazar', why(r));
await a.from('skill_stats').upsert(stat(2, 1), { onConflict: 'child_id,skill' });
const { data: s } = await a.from('skill_stats').select('attempts').eq('child_id', child.id).single();
check(s?.attempts === 5, 'eski cihaz yeni özeti ezemez (attempts 5 kalır)', `attempts=${s?.attempts}`);
r = await a.from('skill_stats').upsert({ ...stat(1, 3), skill: 'number' });
check(isCheckViolation(r), 'doğru > deneme reddedilir (CHECK)', why(r));

// Cevap günlüğü: idempotent, güncellenemez
r = await a.from('answers').upsert(answer, { onConflict: 'id', ignoreDuplicates: true });
check(!r.error, 'veli cevap günlüğüne yazar', why(r));
r = await a.from('answers').insert({ ...answer, id: randomUUID(), skill: 'rotation' });
check(!r.error, 'yeni beceri adları kabul edilir (rotation)', why(r));

// Toplu ekleme atomik: tek bozuk satır hepsini düşürür → kuyruk (outboxCore) tek tek göndermeye geçmeli.
const goodId = randomUUID();
r = await a.from('answers').insert([{ ...answer, id: goodId }, { ...answer, id: randomUUID(), skill: 'yok' }]);
const { count: goodCount } = await a.from('answers').select('id', { count: 'exact', head: true }).eq('id', goodId);
check(isCheckViolation(r) && goodCount === 0, 'tek bozuk satır toplu eklemeyi tamamen reddeder', `${why(r)}, sağlam satır=${goodCount}`);
await a.from('answers').upsert(answer, { onConflict: 'id', ignoreDuplicates: true });
const { count } = await a.from('answers').select('id', { count: 'exact', head: true }).eq('id', answer.id);
check(count === 1, 'aynı cevap iki kez gönderilince tek kayıt', `count=${count}`);
r = await a.from('answers').update({ correct: false }).eq('id', answer.id).select();
check(r.error?.code === '42501' || r.data?.length === 0, 'cevap günlüğü güncellenemez', why(r));

// Temizlik (cascade: özet + cevaplar da silinir)
const { error: delErr } = await a.from('children').delete().eq('id', child.id);
check(!delErr, 'veli kendi çocuğunu siler', delErr?.message);

await deleteTestParents();
console.log(failed ? `\n${failed} kontrol BAŞARISIZ` : '\nTüm kontroller geçti');
process.exit(failed ? 1 : 0);

/** Test velilerini sil (auth.users publishable key ile silinemez → doğrudan DB bağlantısı). */
async function deleteTestParents() {
  const dbUrl = (() => {
    try {
      return fs.readFileSync('supabase/.env', 'utf8').match(/^SUPABASE_DB_URL=(.+)$/m)?.[1].trim();
    } catch {
      return undefined;
    }
  })();
  if (!dbUrl) return console.log(`(test velileri silinmedi: ${createdEmails.join(', ')})`);
  const { default: pg } = await import('pg');
  const db = new pg.Client({ connectionString: dbUrl, ssl: { rejectUnauthorized: false } });
  await db.connect();
  const { rowCount } = await db.query('delete from auth.users where email = any($1)', [createdEmails]);
  await db.end();
  console.log(`(${rowCount} test velisi silindi)`);
}
