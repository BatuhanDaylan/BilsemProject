// Paketten gelen sözel sorulara resim eşlemesi yazar (questions.pictures). Kuru çalışma varsayılan; --yukle yazar.
// Çalıştır: node --no-warnings --import ./scripts/testler/ts-cozumle.mjs --env-file=.env --env-file=supabase/.env scripts/sozel-resim/esle.mjs [--yukle]
// Karakterler cinsiyete göre sırayla (kiz1, kiz2… / erkek1…): aynı soruda iki kişi aynı görünmesin.
import { createRequire } from 'node:module';

import { pictureView } from '../../src/core/bank.ts';
import { parsePictures, validateBankItem } from '../../src/core/bankValidation.ts';
import { connect } from '../../supabase/db.mjs';

const { createClient } = createRequire(import.meta.url)('@supabase/supabase-js');

// id öneki → resim. Kelime ilişkisi: [a, b, c, şık anahtarları]; mantık: kişiler "Ad:k|e", sahne, kavramlar, şıklar.
const ANALOGY = {
  '13e96422': ['kus', 'yuva', 'at', ['ahir', 'kumes', 'yuva', 'magara']],
  '2171f84b': ['kalem', 'yazmak', 'makas', ['kesmek', 'boyamak', 'silmek', 'olcmek']],
  '2bc2684f': ['kus', 'tuy', 'balik', ['kanat', 'pul', 'kurk', 'kabuk']],
  '66758340': ['firca', 'boyamak', 'supurge', ['yikamak', 'supurmek', 'kesmek', 'dikmek']],
  '7e64a1c8': ['ari', 'bal', 'inek', ['sut', 'yumurta', 'yun', 'ekmek']],
  b8d68a68: ['doktor', 'hastane', 'ogretmen', ['okul', 'market', 'firin', 'park']],
};
const STORY = {
  '0b8bd098': ['Aslı:k Bora:e Cenk:e Duru:k', 'apartman', []],
  '2017104f': ['Demir:e İdil:k Ömer:e Serra:k Tuna:e', 'cadir', []],
  '25d267e1': ['Atlas:e Eylül:k Kuzey:e Lara:k', null, ['ilkbahar', 'yaz', 'sonbahar', 'kis']],
  '292b0353': ['Arda:e Bilge:k Kerem:e Zeynep:k', null, ['elma', 'muz', 'cilek', 'portakal']],
  '426e1b85': ['Batu:e Ceyda:k Gökhan:e Rüya:k Yusuf:e', 'bilet', []],
  '5569adc9': ['Ece:k Kaan:e Nil:k Umut:e', null, ['gitar', 'keman', 'piyano', 'flut']],
  '61fb3bfe': ['Cansu:k Eren:e Hasan:e Melek:k Onur:e', 'tren', []],
  '6203c94a': ['Defne:k Efe:e Mert:e Sude:k', 'boy', []],
  '7dda5cc1': ['Ali:e Burcu:k Can:e Derin:k', 'kosu', []],
  '903099a9': ['Ahmet:e Buse:k Kadir:e Zehra:k', 'kitaplar', []],
  a6b78f6c: ['Caner:e Melis:k Nehir:k Yiğit:e', 'bank', []],
  a86b5b5f: ['Azra:k Çınar:e Doruk:e Miray:k', 'takvim', []],
  ae0f6dad: ['Ada:k Berk:e Can:e Doğa:k', 'kitaplar', ['bilim', 'hikaye', 'siir', 'macera'], ['hikaye', 'bilim', 'macera', 'siir']],
  c8cb874c: ['Aylin:k Barış:e Furkan:e Gamze:k', 'sapka', ['kirmizi', 'mavi', 'sari', 'yesil']],
  d35fb4c2: ['Alp:e Beril:k Ege:e Mina:k', 'yas', []],
  e5494f38: ['Berk:e Ela:k Emre:e Selin:k', null, ['basketbol', 'futbol', 'tenis', 'yuzme']],
  ef2196ee: ['İrem:k Ozan:e Pelin:k Tarık:e', 'yuzme-yarisi', []],
};

function storyPictures([people, scene, things, optionKeys], options) {
  const n = { k: 0, e: 0 };
  const cast = Object.fromEntries(
    people.split(' ').map((p) => {
      const [name, g] = p.split(':');
      return [name, `${g === 'k' ? 'kiz' : 'erkek'}${++n[g]}`];
    }),
  );
  const opts = optionKeys ?? options.map((o) => cast[o]);
  if (opts.some((k) => !k)) throw new Error(`şık karaktere eşlenemedi: ${options.join(',')}`);
  return { kind: 'story', ...(scene ? { scene } : {}), cast, things, options: opts };
}

const db = createClient(process.env.EXPO_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
const { data, error } = await db.from('questions').select('*').eq('skill', 'verbal').eq('status', 'approved');
if (error) throw error;

const updates = [];
for (const row of data) {
  const pre = row.id.slice(0, 8);
  const spec = ANALOGY[pre] ? { kind: 'analogy', a: ANALOGY[pre][0], b: ANALOGY[pre][1], c: ANALOGY[pre][2], options: ANALOGY[pre][3] }
    : STORY[pre] ? storyPictures(STORY[pre], row.options) : null;
  if (!spec) { console.log(`- ${pre} eşleme yok (metin kalır)`); continue; }
  if (!parsePictures(spec)) throw new Error(`${pre}: biçim bozuk`);
  const v = validateBankItem({ ...row, answerIndex: row.answer_index, pictures: spec }, 'verbal');
  if (!v.ok) throw new Error(`${pre}: ${v.reason}`);
  const view = pictureView({ ...v.item, id: row.id });
  console.log(`${view ? '✓' : '○'} ${pre} ${spec.kind}${view ? '' : '  (çizimi gelene kadar metin: yanıltıcı ya da aynı görünen emoji)'}`);
  updates.push({ id: row.id, pictures: spec });
}
if (!process.argv.includes('--yukle')) {
  console.log(`\nKuru çalışma: ${updates.length} soru. Yazmak için --yukle`);
} else {
  // Soru tablosuna yazma betik rolüne açık değil (onay akışı gibi doğrudan DB bağlantısıyla).
  const pg = await connect();
  if (!pg) throw new Error('supabase/.env içinde SUPABASE_DB_URL gerekli');
  try {
    for (const u of updates) await pg.query('update public.questions set pictures = $2 where id = $1', [u.id, u.pictures]);
  } finally {
    await pg.end();
  }
  console.log(`\nYazıldı: ${updates.length} soru.`);
}
