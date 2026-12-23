// Onay bekleyen soruları tek tek gösterir; onayla / reddet / atla. Onaylanan soru uygulamada görünür.
//   npm run bank:review
// Etkileşimli: kendi terminalinde çalıştır. Gerekli: .env (EXPO_PUBLIC_SUPABASE_URL) + supabase/.env
// (SUPABASE_SERVICE_ROLE_KEY; git dışı, yalnız betik okur).
import readline from 'node:readline/promises';

import { createClient } from '@supabase/supabase-js';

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
/** Yalnızca hâlâ pending ise günceller (başka bir inceleyicinin kararı ezilmesin); değiştiyse true. */
const decide = async (id, fields) =>
  must(
    await db
      .from('questions')
      .update({ ...fields, reviewed_at: new Date().toISOString() })
      .eq('id', id)
      .eq('status', 'pending')
      .select('id'),
  ).length > 0;

const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
const LETTERS = ['A', 'B', 'C', 'D'];
const tally = { approved: 0, rejected: 0, skipped: 0 };

try {
  const rows = must(
    await db
      .from('questions')
      .select('id, difficulty, instruction, content, options, answer_index, explanation, source')
      .eq('status', 'pending')
      .order('created_at'),
  );
  if (!rows.length) console.log('Onay bekleyen soru yok. Üretmek için: npm run bank:generate');

  for (const [i, q] of rows.entries()) {
    console.log(`\n── ${i + 1}/${rows.length} · zorluk ${q.difficulty} · ${q.source} ──`);
    console.log(q.instruction);
    console.log(`  ${q.content}`);
    q.options.forEach((o, j) => console.log(`  ${LETTERS[j]}) ${o}${j === q.answer_index ? '   ← doğru' : ''}`));
    console.log(`  Açıklama: ${q.explanation}`);
    console.log('  Kontrol: tek doğru cevap var mı? 6-9 yaşa uygun mu? Yazım doğru mu?');

    const answer = (await rl.question('[o]nayla  [r]eddet  [a]tla  [ç]ık > ')).trim().toLocaleLowerCase('tr-TR');
    if (answer === 'ç' || answer === 'c' || answer === 'q') break;
    if (answer === 'o') {
      if (await decide(q.id, { status: 'approved' })) tally.approved++;
      else console.log('  ⚠ Bu soru bu arada başka biri tarafından incelenmiş; değiştirilmedi.');
    } else if (answer === 'r') {
      const note = (await rl.question('  Neden? (isteğe bağlı) > ')).trim() || null;
      if (await decide(q.id, { status: 'rejected', review_note: note })) tally.rejected++;
      else console.log('  ⚠ Bu soru bu arada başka biri tarafından incelenmiş; değiştirilmedi.');
    } else tally.skipped++;
  }
} finally {
  rl.close();
}
console.log(`\nOnaylanan ${tally.approved}, reddedilen ${tally.rejected}, atlanan ${tally.skipped}.`);
