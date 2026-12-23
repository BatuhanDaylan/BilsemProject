// Gemini ile sözel soru üretir → doğrular → tekrarları eler → "pending" (onay bekliyor) olarak DB'ye yazar.
// Uygulamaya çıkması için `npm run bank:review` ile onaylanmalı.
//   npm run bank:generate                 → 10 soru
//   npm run bank:generate -- --count 20
// Sağlayıcı: supabase/.env'de GEMINI_API_KEY varsa Gemini API, yoksa Antigravity CLI (`agy`, aboneliğinle giriş).
// Gerekli: .env (EXPO_PUBLIC_SUPABASE_URL) + supabase/.env (SUPABASE_SERVICE_ROLE_KEY; git dışı, yalnız betik okur).
// HTTPS ile yazar (Postgres portu 5432 bazı ağlarda kapalı). İsteğe bağlı: GEMINI_API_KEY, GEMINI_MODEL.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { createClient } from '@supabase/supabase-js';

import { pictureView } from '../src/core/bank.ts';
import { itemKey, LIMITS, parsePictures, validateBankItem } from '../src/core/bankValidation.ts';
import { isAvatar, PICTURES } from '../src/core/pictures.ts';

const here = path.dirname(fileURLToPath(import.meta.url));
const envFile = (() => {
  try {
    return fs.readFileSync(path.join(here, '../supabase/.env'), 'utf8');
  } catch {
    return '';
  }
})();
const env = (name, fallback) =>
  process.env[name] || envFile.match(new RegExp(`^${name}=(.*)$`, 'm'))?.[1].trim() || fallback;

const apiKey = env('GEMINI_API_KEY');
const model = env('GEMINI_MODEL', apiKey ? 'gemini-flash-latest' : null); // agy: kendi varsayılan modeli (agy models)
const countArg = process.argv.indexOf('--count');
const count = Math.min(30, Math.max(1, Number(countArg > 0 ? process.argv[countArg + 1] : 10) || 10));

const SYSTEM = `Sen Türkiye'de BİLSEM tanılama sınavına hazırlanan 1-3. sınıf (6-9 yaş) çocuklar için
sözel akıl yürütme soruları yazan bir eğitim uzmanısın.

1. sınıflar okuma bilmez: her soru RESİMLİ gösterilir ve sesli okunur. Yalnız aşağıdaki resim anahtarlarını kullan
(anahtar = resim; listede olmayan kavramla soru YAZMA):
${Object.entries(PICTURES).filter(([k]) => !isAvatar(k)).map(([k, p]) => `${k}=${p.label}`).join(', ')}
Karakter (kişi) anahtarları: kiz1-kiz5 (kız), erkek1-erkek5 (erkek); bir soruda her kişiye farklı anahtar.

Soru türleri (karışık üret):
- Benzetme (pictures.kind="analogy"): "Kuş → Yuva / At → ?" a=kus, b=yuva, c=at; options = 4 şıkkın resim
  anahtarları (seçeneklerle aynı sırada). content "A → B\nC → ?" biçiminde.
- Sıralama/ilişki (pictures.kind="story"): "Ali Ece'den uzun, Ece Can'dan uzun. En kısa kim?" cast = her kişi
  {name, key}; varsa scene (ör. kosu, tren) ve things (ör. 4 meyve); options = şıklar kişi ise o kişinin
  karakter anahtarı, kavram ise kavram anahtarı (seçeneklerle aynı sırada).

Kurallar:
- TEK ve tartışmasız doğru cevap olmalı; çeldiriciler mantıklı ama kesin yanlış olmalı.
- Çocuğun bildiği günlük kelimeler; korkutucu, şiddet, din, siyaset, marka içeren içerik yok.
- Türkçe yazım kurallarına uy. Seçenekler 1-3 kelime.
- "instruction" kısa yönerge (en çok ${LIMITS.instruction} karakter), "content" sorunun kendisi
  (en çok 160 karakter; cevabı ele vermesin), "options" tam 4 seçenek
  (her biri en çok ${LIMITS.option} karakter), "answerIndex" doğru seçeneğin 0-3 indeksi,
  "explanation" veliye kısa açıklama (en çok ${LIMITS.explanation} karakter).
- "difficulty" 1 (en kolay) - 5 (en zor); zorlukları dengeli dağıt.
- Doğru cevabın konumunu değiştir (hep aynı indeks olmasın).`;

const SCHEMA = {
  type: 'OBJECT',
  properties: {
    questions: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: {
          difficulty: { type: 'INTEGER' },
          instruction: { type: 'STRING' },
          content: { type: 'STRING' },
          options: { type: 'ARRAY', items: { type: 'STRING' } },
          answerIndex: { type: 'INTEGER' },
          explanation: { type: 'STRING' },
          pictures: {
            type: 'OBJECT',
            properties: {
              kind: { type: 'STRING' },
              a: { type: 'STRING' },
              b: { type: 'STRING' },
              c: { type: 'STRING' },
              scene: { type: 'STRING' },
              cast: {
                type: 'ARRAY',
                items: { type: 'OBJECT', properties: { name: { type: 'STRING' }, key: { type: 'STRING' } }, required: ['name', 'key'] },
              },
              things: { type: 'ARRAY', items: { type: 'STRING' } },
              options: { type: 'ARRAY', items: { type: 'STRING' } },
            },
            required: ['kind', 'options'],
          },
        },
        required: ['difficulty', 'instruction', 'content', 'options', 'answerIndex', 'explanation', 'pictures'],
      },
    },
  },
  required: ['questions'],
};

const userPrompt = (avoid) =>
  `${count} yeni soru üret.${avoid.length ? `\nŞunlara benzeyenleri TEKRAR ETME:\n- ${avoid.join('\n- ')}` : ''}`;

/** Yanıt metnindeki JSON'u ayıkla: fence veya baş/son açıklama metni gelebilir. */
function parseQuestions(text) {
  const unfenced = text.replace(/```(?:json)?/g, '');
  try {
    return JSON.parse(unfenced.slice(unfenced.indexOf('{'), unfenced.lastIndexOf('}') + 1)).questions ?? [];
  } catch {
    throw new Error(`Gemini yanıtı JSON değil: ${text.slice(0, 300)}`);
  }
}

/** API şeması (OBJECT/STRING...) → standart JSON Schema (object/string...): tek şema, iki sağlayıcı. */
const toJsonSchema = (s) =>
  JSON.parse(JSON.stringify(s), (k, v) => (k === 'type' && typeof v === 'string' ? v.toLowerCase() : v));

/** agy yolu: PATH (yeni terminaller) veya kurulum klasörü (kurulumdan önce açılmış terminaller PATH'i görmez). */
function agyPath() {
  const installed = path.join(process.env.LOCALAPPDATA ?? '', 'agy', 'bin', 'agy.exe');
  return fs.existsSync(installed) ? installed : 'agy';
}

/**
 * Antigravity CLI (agy, aboneliğinle giriş). --json-schema ile yanıt şemaya uyar (structured_output).
 * Ajan olduğu için boş geçici klasörde çalışır (proje dosyalarını görmez); --mode plan ve etkileşimsiz modda
 * onay verilemediği için araç gerektiren her eylem reddedilir (dokümana göre "soft-deny").
 * agy.exe gerçek bir program: shell olmadan başlatılır, argümanlar güvenle geçer.
 */
async function generateViaAgy(avoid) {
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'bilsem-agy-'));
  const schemaFile = path.join(cwd, 'schema.json');
  fs.writeFileSync(schemaFile, JSON.stringify(toJsonSchema(SCHEMA)));
  const prompt = `${SYSTEM}\n\n${userPrompt(avoid)}`;
  const args = ['-p', prompt, '--output-format', 'json', '--json-schema', schemaFile, '--mode', 'plan', '--print-timeout', '10m'];
  if (model) args.push('--model', model);
  try {
    const out = await new Promise((resolve, reject) => {
      const child = spawn(agyPath(), args, { cwd, stdio: ['ignore', 'pipe', 'pipe'] });
      let stdout = '';
      let stderr = '';
      child.stdout.on('data', (d) => (stdout += d));
      child.stderr.on('data', (d) => (stderr += d));
      child.on('error', (e) =>
        reject(e.code === 'ENOENT' ? new Error('agy bulunamadı: Antigravity CLI kurulu değil') : e),
      );
      child.on('close', (code) =>
        code === 0 ? resolve({ stdout, stderr }) : reject(new Error(`agy çıkış kodu ${code}: ${(stderr || stdout).slice(-600)}`)),
      );
    });
    if (!out.stdout.trim()) throw new Error(`agy boş çıktı verdi (stderr: ${out.stderr.slice(-400) || 'yok'})`);
    const envelope = JSON.parse(out.stdout.trim().split('\n').pop()); // tek satır JSON zarfı
    if (envelope.status !== 'SUCCESS') throw new Error(`agy durumu ${envelope.status}: ${JSON.stringify(envelope.error ?? '')}`);
    return envelope.structured_output?.questions ?? parseQuestions(envelope.response ?? '');
  } finally {
    fs.rmSync(cwd, { recursive: true, force: true });
  }
}

/** Gemini API. Boş yanıt = içerik bloğu (net hata); 429'da API'nin söylediği kadar bekle, bir kez yeniden dene. */
async function generateViaApi(avoid, retried = false) {
  const prompt = userPrompt(avoid);
  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey }, // anahtar URL'de değil (loglara düşmesin)
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: SYSTEM }] },
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: { temperature: 0.9, responseMimeType: 'application/json', responseSchema: SCHEMA },
    }),
  });
  const body = await res.json().catch(() => ({}));
  if (res.status === 429 && !retried) {
    const wait = Number(String(body.error?.message ?? '').match(/retry in ([\d.]+)s/i)?.[1] ?? 30);
    console.log(`Kota doldu (429), ${Math.ceil(wait)} sn bekleniyor...`);
    await new Promise((r) => setTimeout(r, Math.ceil(wait) * 1000));
    return generateViaApi(avoid, true);
  }
  if (!res.ok) throw new Error(`Gemini ${res.status}: ${body.error?.message ?? 'bilinmeyen hata'}`);
  const candidate = body.candidates?.[0];
  const blocked = body.promptFeedback?.blockReason ?? (candidate?.finishReason !== 'STOP' ? candidate?.finishReason : null);
  if (!candidate || blocked) throw new Error(`Gemini üretimi durdurdu: ${blocked ?? 'aday yok'}`);
  return parseQuestions(candidate.content?.parts?.map((p) => p.text ?? '').join('') ?? '');
}

const source = apiKey ? `gemini-api:${model}` : `antigravity-cli${model ? `:${model}` : ''}`;
const generate = apiKey ? generateViaApi : generateViaAgy;

const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.error('.env içinde EXPO_PUBLIC_SUPABASE_URL ve supabase/.env içinde SUPABASE_SERVICE_ROLE_KEY olmalı.');
  process.exit(1);
}
const db = createClient(url, key, { auth: { persistSession: false } });
const must = ({ data, error }) => {
  if (error) throw new Error(`${error.code ?? ''} ${error.message}`);
  return data;
};

// Tekrar kontrolü için bankanın tamamı gerekir (PostgREST istek başına en çok 1000 satır döndürür).
const existing = [];
for (let from = 0; ; from += 1000) {
  const page = must(
    await db.from('questions').select('dedupe_key, content').order('created_at', { ascending: false }).order('id').range(from, from + 999),
  );
  existing.push(...page);
  if (page.length < 1000) break;
}
const keys = new Set(existing.map((r) => r.dedupe_key));
console.log(`Üretiliyor (${source})...`);
const raw = await generate(existing.slice(0, 40).map((r) => r.content));

const rejected = {};
let inserted = 0;
for (const item of raw) {
  // Şemadaki cast dizisi → {isim: anahtar}; resim bozuk/bilinmiyor/aynı görünüyorsa soru elenir (1. sınıf okuyamaz).
  const pic = item?.pictures;
  const pictures = parsePictures(
    pic && Array.isArray(pic.cast) ? { ...pic, cast: Object.fromEntries(pic.cast.map((c) => [c?.name, c?.key])) } : pic,
  );
  const v = validateBankItem({ ...item, pictures }, 'verbal');
  const reason = !v.ok
    ? v.reason
    : !pictures || !pictureView({ ...v.item, id: 'yeni' })
      ? 'resim eksik/geçersiz'
      : keys.has(itemKey(v.item))
        ? 'tekrar'
        : null;
  if (reason) {
    rejected[reason] = (rejected[reason] ?? 0) + 1;
    continue;
  }
  const q = v.item;
  keys.add(itemKey(q));
  // Tekrarda (aynı dedupe_key) satır dönmez: sayaç gerçeği göstersin.
  const added = must(
    await db
      .from('questions')
      .upsert(
        {
          skill: q.skill,
          difficulty: q.difficulty,
          instruction: q.instruction,
          content: q.content,
          options: q.options,
          answer_index: q.answerIndex,
          explanation: q.explanation,
          source,
          dedupe_key: itemKey(q),
          pictures: q.pictures,
        },
        { onConflict: 'dedupe_key', ignoreDuplicates: true },
      )
      .select('id'),
  );
  inserted += added.length;
}
const { count: pending, error } = await db.from('questions').select('id', { count: 'exact', head: true }).eq('status', 'pending');
if (error) throw new Error(error.message);
console.log(`Gemini ${raw.length} soru döndürdü → ${inserted} eklendi (onay bekliyor).`);
if (Object.keys(rejected).length) console.log('Elenenler:', rejected);
console.log(`Onay bekleyen toplam: ${pending}. İncelemek için: npm run bank:review`);
