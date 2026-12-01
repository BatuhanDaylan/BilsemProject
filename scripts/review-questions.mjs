// Onay bekleyen soruları tek tek gösterir; onayla / reddet / atla. Onaylanan soru uygulamada görünür.
//   npm run bank:review
// Etkileşimli: kendi terminalinde çalıştır. Gerekli: supabase/.env → SUPABASE_DB_URL.
import readline from 'node:readline/promises';

import { connect } from '../supabase/db.mjs';

const db = await connect();
if (!db) throw new Error('supabase/.env içinde SUPABASE_DB_URL yok.');
const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
const LETTERS = ['A', 'B', 'C', 'D'];
const tally = { approved: 0, rejected: 0, skipped: 0 };

try {
  const { rows } = await db.query(
    "select id, difficulty, instruction, content, options, answer_index, explanation, source from public.questions where status = 'pending' order by created_at",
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
    // Yalnızca hâlâ pending ise güncelle: başka bir inceleyicinin kararı sessizce ezilmesin.
    if (answer === 'o') {
      const r = await db.query(
        "update public.questions set status = 'approved', reviewed_at = now() where id = $1 and status = 'pending'",
        [q.id],
      );
      if (r.rowCount) tally.approved++;
      else console.log('  ⚠ Bu soru bu arada başka biri tarafından incelenmiş; değiştirilmedi.');
    } else if (answer === 'r') {
      const note = (await rl.question('  Neden? (isteğe bağlı) > ')).trim() || null;
      const r = await db.query(
        "update public.questions set status = 'rejected', reviewed_at = now(), review_note = $2 where id = $1 and status = 'pending'",
        [q.id, note],
      );
      if (r.rowCount) tally.rejected++;
      else console.log('  ⚠ Bu soru bu arada başka biri tarafından incelenmiş; değiştirilmedi.');
    } else tally.skipped++;
  }
} finally {
  rl.close();
  await db.end();
}
console.log(`\nOnaylanan ${tally.approved}, reddedilen ${tally.rejected}, atlanan ${tally.skipped}.`);
