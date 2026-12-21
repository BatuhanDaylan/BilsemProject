// Hazır soruları Supabase'e yükler: görseller "hazir-sorular" kovasına, satırlar ready_questions tablosuna.
// Kullanım: npm run hazir:yukle -- <hazirla.py çıktı klasörü>   (manifest: scripts/hazir-sorular/manifest.json)
// Gerekli: .env (EXPO_PUBLIC_SUPABASE_URL) + supabase/.env (SUPABASE_SERVICE_ROLE_KEY; git dışı, yalnız bu betik okur).
// Tekrar çalıştırılabilir: kovada olan görsel atlanır, satırlar kimliğe göre güncellenir.
import { readFile } from 'node:fs/promises';
import path from 'node:path';

import { createClient } from '@supabase/supabase-js';

import { itemKey, validateBankItem } from '../../src/core/bankValidation.ts';

const OUT = process.argv[2];
const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!OUT || !url || !key) {
  console.error('Kullanım: npm run hazir:yukle -- <çıktı klasörü>; supabase/.env içinde SUPABASE_SERVICE_ROLE_KEY olmalı.');
  process.exit(1);
}
const BUCKET = 'hazir-sorular';
const db = createClient(url, key, { auth: { persistSession: false } });
const manifest = JSON.parse(await readFile(new URL('./manifest.json', import.meta.url), 'utf8'));

// Kovada zaten olan dosyalar (sayfa sayfa listele).
const existing = new Set();
for (let offset = 0; ; offset += 1000) {
  const { data, error } = await db.storage.from(BUCKET).list('', { limit: 1000, offset });
  if (error) throw error;
  for (const f of data) existing.add(f.name);
  if (data.length < 1000) break;
}

const files = new Set();
for (const q of manifest) {
  if (q.image) files.add(q.image.file);
  if (q.study) files.add(q.study.image.file);
  for (const o of q.options) if (o.image) files.add(o.image.file);
}
const todo = [...files].filter((f) => !existing.has(f));
console.log(`${files.size} görsel; ${existing.size} kovada var, ${todo.length} yüklenecek.`);

let done = 0;
async function worker() {
  while (todo.length) {
    const f = todo.pop();
    const body = await readFile(path.join(OUT, 'img', f));
    // Geçici ağ kopmaları ("fetch failed") olur: 3 kez dene, sonra dur (yeniden çalıştırınca kaldığı yerden sürer).
    for (let attempt = 1; ; attempt++) {
      const { error } = await db.storage
        .from(BUCKET)
        .upload(f, body, { contentType: 'image/webp', cacheControl: '31536000', upsert: true });
      if (!error) break;
      if (attempt === 3) throw new Error(`${f}: ${error.message}`);
      await new Promise((r) => setTimeout(r, 2000 * attempt));
    }
    if (++done % 250 === 0) console.log(`  ${done} görsel yüklendi`);
  }
}
await Promise.all(Array.from({ length: 8 }, worker));

const rows = manifest.map((q) => ({
  id: q.id,
  skill: q.skill,
  variant: q.variant,
  difficulty: q.difficulty,
  prompt: q.prompt,
  note: q.note,
  image: q.image,
  study: q.study,
  options: q.options,
  answer: q.answer,
  explanation: q.explanation,
  source: q.source,
  active: true,
}));
for (let i = 0; i < rows.length; i += 200) {
  const { error } = await db.from('ready_questions').upsert(rows.slice(i, i + 200), { onConflict: 'id' });
  if (error) throw error;
}
console.log(`${rows.length} soru tabloya yazıldı.`);

// Sözel/Sayısal paketinin sözel soruları: mevcut sözel bankaya onaylı (kullanıcı paketi eklemeye karar verdi).
const sozel = JSON.parse(await readFile(new URL('./sozel-sayisal.json', import.meta.url), 'utf8')).filter((q) => q.kind === 'bank');
const bankRows = sozel.map((q) => {
  const v = validateBankItem(q, 'verbal');
  if (!v.ok) throw new Error(`${q.id}: ${v.reason}`);
  const it = v.item;
  return {
    skill: 'verbal', difficulty: it.difficulty, instruction: it.instruction, content: it.content, options: it.options,
    answer_index: it.answerIndex, explanation: it.explanation, status: 'approved', source: 'paket:BILSEM_Sorular_Parca',
    dedupe_key: itemKey(it), reviewed_at: new Date().toISOString(), review_note: 'hazır paket (cevap anahtarıyla doğrulandı)',
  };
});
const { error: bankError } = await db.from('questions').upsert(bankRows, { onConflict: 'dedupe_key', ignoreDuplicates: true });
if (bankError) throw bankError;
console.log(`${bankRows.length} sözel soru bankaya yazıldı (önceden olanlar atlandı).`);
