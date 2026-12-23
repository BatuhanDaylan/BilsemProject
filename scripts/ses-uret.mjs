// Veritabanındaki soruları (onaylı banka, hazır sorular, konu testleri) ElevenLabs v4 ile "Gökçe Deniz" sesinde seslendirir:
// assets/sesler/<anahtar>.mp3 + src/components/speechClips.ts. Anahtar ekrandaki metnin özetidir; sese verilen metin
// scripts/ses/okunus.mjs ile düzenlenmiş okunuştur (ekrandaki metin değişmez). Okunuşu değişmeyen ses yeniden üretilmez.
// Şıklar "Birinci seçenek:" + değer olarak ayrı dosyalardır (speechClipCandidates): her değer bir kez ücretlendirilir.
// Her ses Gemini ile yazıya döktürülüp karşılaştırılır. Kullanım: npm run ses:uret [-- --kuru] [-- --sinir N]
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { createClient } from '@supabase/supabase-js';

import { toQuestion } from '../src/core/bank.ts';
import { validateBankItem } from '../src/core/bankValidation.ts';
import { mulberry32 } from '../src/core/random.ts';
import { parseReady, readyToQuestion } from '../src/core/ready.ts';
import { MEMORIZE_PROMPT, questionSpeechParts, speechClipCandidates, speechClipKey } from '../src/core/speech.ts';
import { parseFrozen } from '../src/core/topicTests.ts';
import { spoken, spokenValue } from './ses/okunus.mjs';

const VOICE = 'oPC5I9GKjMReiaM29gjY'; // Gökçe Deniz - Joyful, Friendly and Warm
const MODEL = 'eleven_v4';
const VOICE_SETTINGS = { stability: 0.5, similarity_boost: 0.75, style: 0.3, use_speaker_boost: true };
const FORMAT = 'mp3_22050_32'; // konuşma için yeterli; uygulama boyutu küçük kalır (~4 KB/sn)
const CHECK_MODEL = 'gemini-3.5-flash-lite';
const DIR = 'assets/sesler';
const LIST = 'assets/sesler/liste.json'; // anahtar -> { metin, okunus }: okunuş değişince ses yeniden üretilir
const MAP = 'src/components/speechClips.ts';
const ORDINALS = ['Birinci', 'İkinci', 'Üçüncü', 'Dördüncü'];
const dry = process.argv.includes('--kuru');
const limitArg = process.argv.indexOf('--sinir');
const limit = limitArg > 0 ? Number(process.argv[limitArg + 1]) : Infinity;

async function allRows(db, table, cols, filter) {
  const out = [];
  for (let from = 0; ; from += 1000) {
    let q = db.from(table).select(cols).order('id').range(from, from + 999);
    if (filter) q = filter(q);
    const { data, error } = await q;
    if (error) throw new Error(`${table}: ${error.message}`);
    out.push(...data);
    if (data.length < 1000) return out;
  }
}

// Yalnızca veritabanındaki sorular; prosedürel sorular (sınırsız) şimdilik cihaz sesiyle okunur.
// Dönen harita: ekrandaki metin -> { say: okunuş, prev?: bağlam }.
async function collect() {
  const db = createClient(process.env.EXPO_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
  const texts = new Map(ORDINALS.map((o) => [`${o} seçenek:`, { say: `${o} seçenek:` }]));
  const add = (part) => {
    const cands = speechClipCandidates(part);
    if (cands.length === 1) texts.set(cands[0][0], { say: spoken(cands[0][0]) });
    // Şık: yalnızca değer (sıra ifadeleri yukarıda). Tek kelime bağlamsız söylenince kesik/belirsiz çıkıyor:
    // "Birinci seçenek:" önceki metin olarak verilir (seslendirilmez, yalnızca tonlamayı yönlendirir).
    else texts.set(cands[1][1], { say: `${spokenValue(cands[1][1])}.`, prev: 'Birinci seçenek:' });
  };
  [MEMORIZE_PROMPT, 'Resimleri aklında tut!', 'Eşleri aklında tut!'].forEach(add);
  for (const row of await allRows(db, 'questions', 'id, skill, difficulty, instruction, content, options, answer_index, explanation, pictures', (q) => q.eq('status', 'approved'))) {
    const v = validateBankItem({ ...row, answerIndex: row.answer_index }, row.skill);
    if (v.ok) questionSpeechParts(toQuestion(mulberry32(1), { ...v.item, id: row.id })).forEach(add);
  }
  for (const row of await allRows(db, 'ready_questions', 'id, skill, variant, difficulty, prompt, note, image, study, options, answer', (q) => q.eq('active', true))) {
    const r = parseReady(row);
    if (r) [...(r.study ? [r.study.prompt] : []), ...questionSpeechParts(readyToQuestion(r))].forEach(add);
  }
  for (const row of await allRows(db, 'frozen_questions', 'id, skill, variant, difficulty, payload')) {
    const q = parseFrozen(row);
    if (q) questionSpeechParts(q).forEach(add);
  }
  texts.delete('');
  return texts;
}

async function tts(text, prev) {
  for (let attempt = 0; ; attempt++) {
    const r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${VOICE}?output_format=${FORMAT}`, {
      method: 'POST',
      headers: { 'xi-api-key': process.env.ELEVENLABS_API_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({ text, model_id: MODEL, language_code: 'tr', voice_settings: VOICE_SETTINGS, ...(prev ? { previous_text: prev } : {}) }),
    });
    if (r.ok) return Buffer.from(await r.arrayBuffer());
    const body = (await r.text()).slice(0, 300);
    // Kota bitince durmak gerekir; yeniden denemek boşuna.
    if (r.status === 401 || /quota/i.test(body)) throw Object.assign(new Error(`${r.status} ${body}`), { fatal: true });
    if (attempt >= 3 || (r.status !== 429 && r.status < 500)) throw new Error(`${r.status} ${body}`);
    await new Promise((res) => setTimeout(res, 5000 * (attempt + 1)));
  }
}

// Karşılaştırmada rakamları ve noktalamayı at, harf benzerliğine bak (sayılar yazıya "üç" ya da "3" diye geçebilir).
const norm = (s) => s.toLocaleLowerCase('tr').replace(/[^a-zçğıöşü ]/g, ' ').replace(/\s+/g, ' ').trim();
function similarity(a, b) {
  const x = norm(a), y = norm(b);
  if (!x && !y) return 1;
  const d = Array.from({ length: y.length + 1 }, (_, j) => j);
  for (let i = 1; i <= x.length; i++) {
    let prev = d[0];
    d[0] = i;
    for (let j = 1; j <= y.length; j++) {
      const t = d[j];
      d[j] = Math.min(d[j] + 1, d[j - 1] + 1, prev + (x[i - 1] === y[j - 1] ? 0 : 1));
      prev = t;
    }
  }
  return 1 - d[y.length] / Math.max(x.length, y.length, 1);
}

async function transcribe(mp3) {
  const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${CHECK_MODEL}:generateContent`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': process.env.GEMINI_API_KEY },
    body: JSON.stringify({
      contents: [{ parts: [{ inlineData: { mimeType: 'audio/mpeg', data: mp3.toString('base64') } }, { text: 'Bu ses kaydındaki konuşmayı kelimesi kelimesine yaz. Yalnızca dökümü yaz.' }] }],
    }),
  });
  const j = await r.json();
  if (!r.ok) throw new Error(`${r.status} ${j.error?.message ?? ''}`.slice(0, 200));
  return j.candidates?.[0]?.content?.parts?.[0]?.text?.trim() ?? '';
}

function writeMap() {
  const keys = fs.readdirSync(DIR).filter((f) => f.endsWith('.mp3')).map((f) => f.slice(0, -4)).sort();
  const lines = keys.map((k) => `  '${k}': require('@/assets/sesler/${k}.mp3'),`);
  fs.writeFileSync(MAP, `// Otomatik üretildi: npm run ses:uret. Elle düzenleme.\nexport const SPEECH_CLIPS: Record<string, number> = {\n${lines.join('\n')}\n};\n`);
  return keys.length;
}

const texts = await collect();
fs.mkdirSync(DIR, { recursive: true });
const list = fs.existsSync(LIST) ? JSON.parse(fs.readFileSync(LIST, 'utf8')) : {};
const todo = [...texts]
  .filter(([t, { say, prev }]) => {
    const key = speechClipKey(t);
    return !fs.existsSync(path.join(DIR, `${key}.mp3`)) || list[key]?.okunus !== say || (list[key]?.baglam ?? undefined) !== prev;
  })
  .slice(0, limit);
console.log(`parça: ${texts.size}, üretilecek: ${todo.length} (${todo.map(([, v]) => v.say).join('').length} karakter)`);
if (dry || !todo.length) {
  if (!dry) console.log('harita:', writeMap());
  process.exit(0);
}
if (!process.env.ELEVENLABS_API_KEY) {
  console.error('ELEVENLABS_API_KEY yok (supabase/.env)');
  process.exit(1);
}

const report = [];
let next = 0;
let stop = false;
async function worker() {
  while (!stop && next < todo.length) {
    const [original, { say: text, prev }] = todo[next++];
    const key = speechClipKey(original);
    let best = null;
    // En fazla bir yeniden deneme: her deneme kotadan düşer.
    for (let attempt = 0; attempt < 2 && !stop; attempt++) {
      try {
        const mp3 = await tts(text, prev);
        const seconds = mp3.length / 4000;
        const heard = await transcribe(mp3).catch((e) => `?? ${e.message}`);
        // Kodlar ("38BS3") yazıya ekrandaki gibi geçebilir: okunuşa ya da ekrandaki metne benzerlik yeter.
        let score = heard.startsWith('??') ? -1 : Math.max(similarity(text, heard), similarity(original, heard));
        if (seconds > text.length / 6 + 3) score = 0; // fazladan konuşma
        if (!best || score > best.score) best = { mp3, heard, score };
        if (score >= 0.75 || score < 0) break; // kontrol yapılamadıysa sesi tut
      } catch (e) {
        console.error(`HATA ${key}: ${e.message}`);
        if (e.fatal) stop = true;
        break;
      }
    }
    if (!best) continue;
    fs.writeFileSync(path.join(DIR, `${key}.mp3`), best.mp3);
    list[key] = { metin: original, okunus: text, ...(prev ? { baglam: prev } : {}) };
    fs.writeFileSync(LIST, JSON.stringify(list, null, 1));
    report.push({ key, text, heard: best.heard, score: Number(best.score.toFixed(2)) });
    console.log(`${report.length}/${todo.length} ${best.score.toFixed(2)} ${text.slice(0, 60)}`);
  }
}
// ElevenLabs Starter planı aynı anda 3 istek kabul eder.
await Promise.all(Array.from({ length: 3 }, worker));
const weak = report.filter((r) => r.score < 0.75);
const reportPath = path.join(os.tmpdir(), 'ses-rapor.json');
fs.writeFileSync(reportPath, JSON.stringify(report, null, 1));
console.log(`bitti: ${report.length} ses, harita: ${writeMap()}, şüpheli: ${weak.length} (rapor: ${reportPath})`);
for (const w of weak) console.log(`  ${w.score} ${w.key} | ${w.text} | duyulan: ${w.heard}`);
