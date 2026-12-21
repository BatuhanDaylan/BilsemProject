// Numaralı konu testlerini dizer (DECISIONS.md #8): üreteçten soru dondurur, hazır ve sözel banka sorularıyla
// 10'arlı testlere böler. Varsayılan: yalnızca plan ve özet. `--yukle`: frozen_questions + tests tablolarına yazar.
// Kullanım: npm run testler:olustur [-- --yukle] [-- --zorla]
// Gerekli: .env (EXPO_PUBLIC_SUPABASE_URL) + supabase/.env (SUPABASE_SERVICE_ROLE_KEY; git dışı, yalnız betik okur).
// Belirlenimci: aynı üreteç kodu + aynı hazır/banka havuzu → aynı testler. İçeriği değişecek bir testi çözmüş
// çocuk varsa durur (sonuçları başka sorulara ait olurdu); bilerek yapılacaksa --zorla.
import { readFile } from 'node:fs/promises';

import { createClient } from '@supabase/supabase-js';

import { generateQuestion } from '../../src/core/generators.ts';
import { mulberry32 } from '../../src/core/random.ts';
import { planPool, planProcedural } from '../../src/core/testPlan.ts';
import { BANK_SKILLS, PROCEDURAL_SKILLS } from '../../src/core/types.ts';

/** Üreteç kodu anlamlı biçimde değişince artır (dondurulmuş sorunun hangi sürümden geldiği). */
const GENERATOR_VERSION = '2026-12-21';
/**
 * Testlere üreteç sorusu katılsın mı? 2026-12-21 kullanıcı kararı: şimdilik HAYIR (üretecin kalitesine henüz
 * güvenilmiyor); testler yalnız hazır sorulardan. true yapılınca yarı hazır / yarı üreteç planına döner.
 */
const USE_GENERATOR = false;
const UPLOAD = process.argv.includes('--yukle');
const FORCE = process.argv.includes('--zorla');

const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.error('supabase/.env içinde SUPABASE_SERVICE_ROLE_KEY ve .env içinde EXPO_PUBLIC_SUPABASE_URL olmalı.');
  process.exit(1);
}
const db = createClient(url, key, { auth: { persistSession: false } });
const must = ({ data, error }) => {
  if (error) throw error;
  return data;
};

const manifest = JSON.parse(await readFile(new URL('../hazir-sorular/manifest.json', import.meta.url), 'utf8'));
const bank = must(await db.from('questions').select('id, skill, difficulty').eq('status', 'approved'));

/** Aynı soruyu iki kez dondurmamak için içerik anahtarı (şık sırası önemsiz). */
const contentKey = (q) =>
  JSON.stringify([q.prompt, q.stimulus, q.options.map((o) => JSON.stringify(o)).sort()]);

const frozen = []; // frozen_questions satırları
const tests = []; // tests satırları
const summary = [];

PROCEDURAL_SKILLS.forEach((skill, si) => {
  const ready = manifest.filter((r) => r.skill === skill).map((r) => ({ ref: `r:${r.id}`, difficulty: r.difficulty }));
  const seen = new Set();
  let seq = 0;
  let seedCounter = 0;
  const generate = (difficulty) => {
    for (let tries = 0; tries < 60; tries++) {
      const seed = (si + 1) * 1_000_000 + seedCounter++;
      const q = generateQuestion(mulberry32(seed), skill, difficulty);
      const k = contentKey(q);
      if (seen.has(k)) continue;
      seen.add(k);
      const id = `g-${skill}-${String(++seq).padStart(4, '0')}`;
      const { id: _drop, skill: _s, variant, difficulty: d, ...payload } = q;
      // status açıkça: daha önce reddedilmiş kimlik yeniden kullanılırsa onaylı olsun.
      frozen.push({ id, skill, variant, difficulty: d, payload, seed, generator_version: GENERATOR_VERSION, status: 'approved' });
      return { ref: `g:${id}`, difficulty: d };
    }
    return null; // bu zorlukta yeni soru çıkmıyor (küçük uzay): plan komşu zorluğu dener
  };
  const plan = USE_GENERATOR ? planProcedural(ready, generate) : planPool(ready);
  for (const t of plan) tests.push({ id: `${skill}-${String(t.number).padStart(2, '0')}`, skill, ...t });
  const used = plan.flatMap((t) => t.items);
  summary.push({ skill, test: plan.length, hazır: used.filter((i) => i.startsWith('r:')).length, üretilen: used.filter((i) => i.startsWith('g:')).length });
});

for (const skill of BANK_SKILLS) {
  const pool = bank.filter((b) => b.skill === skill).map((b) => ({ ref: `b:${b.id}`, difficulty: b.difficulty }));
  const plan = planPool(pool);
  for (const t of plan) tests.push({ id: `${skill}-${String(t.number).padStart(2, '0')}`, skill, ...t });
  summary.push({ skill, test: plan.length, banka: plan.length * 10, havuz: pool.length });
}

console.table(summary);
console.log(`${tests.length} test, ${frozen.length} dondurulmuş soru.`);
if (!UPLOAD) {
  console.log('Kuru çalışma: veritabanına yazılmadı. Yazmak için: npm run testler:olustur -- --yukle');
  process.exit(0);
}

// Güvenlik: içeriği değişecek testlerin sonucu var mı? Değişim iki türlü olur: testin soru listesi değişir ya da
// üreteç kodu değiştiği için aynı kimlikli dondurulmuş sorunun içeriği değişir (liste aynı kalsa da).
// jsonb anahtar sırasını değiştirir → karşılaştırma anahtarları sıralı (kanonik) JSON ile.
const canon = (v) =>
  Array.isArray(v) ? `[${v.map(canon).join(',')}]`
  : v && typeof v === 'object' ? `{${Object.keys(v).filter((k) => v[k] !== undefined).sort().map((k) => `${JSON.stringify(k)}:${canon(v[k])}`).join(',')}}`
  : JSON.stringify(v);
const old = new Map(must(await db.from('tests').select('id, items')).map((t) => [t.id, t.items]));
const oldFrozen = new Map();
for (let from = 0; ; from += 1000) {
  const page = must(await db.from('frozen_questions').select('id, payload').order('id').range(from, from + 999));
  for (const r of page) oldFrozen.set(r.id, canon(r.payload));
  if (page.length < 1000) break;
}
const alteredFrozen = new Set(frozen.filter((f) => oldFrozen.has(f.id) && oldFrozen.get(f.id) !== canon(f.payload)).map((f) => `g:${f.id}`));
const changed = tests
  .filter((t) => old.has(t.id) && (JSON.stringify(old.get(t.id)) !== JSON.stringify(t.items) || t.items.some((i) => alteredFrozen.has(i))))
  .map((t) => t.id);
if (changed.length && !FORCE) {
  const solved = must(await db.from('test_results').select('test_id').in('test_id', changed).limit(1));
  if (solved.length) {
    console.error(`${changed.length} testin içeriği değişecek ve çözülmüş olanlar var (ör. ${solved[0].test_id}). Bilerek yapılacaksa --zorla.`);
    process.exit(1);
  }
}

for (let i = 0; i < frozen.length; i += 200) must(await db.from('frozen_questions').upsert(frozen.slice(i, i + 200)));
for (let i = 0; i < tests.length; i += 200) {
  must(await db.from('tests').upsert(tests.slice(i, i + 200).map((t) => ({ ...t, active: true }))));
}
const gone = [...old.keys()].filter((id) => !tests.some((t) => t.id === id));
if (gone.length) must(await db.from('tests').update({ active: false }).in('id', gone));
// Hiçbir testin kullanmadığı dondurulmuş sorular cihazlara inmesin (RLS yalnız approved döndürür).
const usedFrozen = new Set(tests.flatMap((t) => t.items).filter((i) => i.startsWith('g:')).map((i) => i.slice(2)));
const unused = [...oldFrozen.keys()].filter((id) => !usedFrozen.has(id));
for (let i = 0; i < unused.length; i += 200) {
  must(await db.from('frozen_questions').update({ status: 'rejected' }).in('id', unused.slice(i, i + 200)));
}
console.log(`Yazıldı: ${frozen.length} soru, ${tests.length} test; ${gone.length} eski test pasif.${changed.length ? ` İçeriği değişen: ${changed.length}.` : ''}`);
