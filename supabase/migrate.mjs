// supabase/migrations/*.sql dosyalarını sırayla uygular; uygulananları ops.applied_migrations'ta tutar.
//   npm run db:migrate                                  → bekleyenleri uygula
//   npm run db:migrate -- --baseline <dosya.sql>        → elle uygulanmış dosyayı çalıştırmadan "uygulandı" işaretle
// Bağlantı: supabase/.env içindeki SUPABASE_DB_URL (git dışı).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import pg from 'pg';

const here = path.dirname(fileURLToPath(import.meta.url));

function readDbUrl() {
  if (process.env.SUPABASE_DB_URL) return process.env.SUPABASE_DB_URL;
  const txt = fs.readFileSync(path.join(here, '.env'), 'utf8');
  const url = txt.match(/^SUPABASE_DB_URL=(.*)$/m)?.[1].trim();
  if (!url) throw new Error('supabase/.env içinde SUPABASE_DB_URL boş.');
  if (url.includes('[YOUR-PASSWORD]')) throw new Error('SUPABASE_DB_URL içinde [YOUR-PASSWORD] yerine şifreyi yaz.');
  return url;
}

const dir = path.join(here, 'migrations');
const files = fs.readdirSync(dir).filter((f) => f.endsWith('.sql')).sort();
const baselineIdx = process.argv.indexOf('--baseline');
const baseline = baselineIdx > 0 ? process.argv[baselineIdx + 1] : null;
if (baseline && !files.includes(baseline)) throw new Error(`--baseline: ${baseline} migrations/ içinde yok`);

const client = new pg.Client({ connectionString: readDbUrl(), ssl: { rejectUnauthorized: false } });
await client.connect();
try {
  // ops şeması Data API'ye açık değil (yalnızca public açılır): kayıt tablosu dışarıdan görünmez.
  await client.query(`create schema if not exists ops;
    create table if not exists ops.applied_migrations (name text primary key, applied_at timestamptz not null default now());`);
  const applied = new Set((await client.query('select name from ops.applied_migrations')).rows.map((r) => r.name));

  if (baseline) {
    await client.query('insert into ops.applied_migrations (name) values ($1) on conflict do nothing', [baseline]);
    console.log(`✓ ${baseline} uygulandı olarak işaretlendi (çalıştırılmadı).`);
  } else {
    const pending = files.filter((f) => !applied.has(f));
    console.log(`${files.length} migration, ${pending.length} bekleyen.`);
    for (const f of pending) {
      process.stdout.write(`→ ${f} … `);
      try {
        await client.query('begin');
        await client.query(fs.readFileSync(path.join(dir, f), 'utf8'));
        await client.query('insert into ops.applied_migrations (name) values ($1)', [f]);
        await client.query('commit');
        console.log('OK');
      } catch (e) {
        await client.query('rollback');
        console.log('HATA (geri alındı)');
        console.error(`${e.code ?? ''} ${e.message}`);
        process.exitCode = 1;
        break;
      }
    }
  }
} finally {
  await client.end();
}
