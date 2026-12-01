// Doğrudan Postgres bağlantısı (migration ve test temizliği için). Uygulama bunu KULLANMAZ.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import pg from 'pg';

const here = path.dirname(fileURLToPath(import.meta.url));
// Supabase kendi CA'sını kullanır (Node varsayılanı tanımaz → SELF_SIGNED_CERT_IN_CHAIN).
// Panel: Project Settings → Database → SSL Configuration → Download certificate → bu dosya adıyla kaydet.
const CA_PATH = path.join(here, 'prod-ca-2021.crt');

export function readDbUrl() {
  if (process.env.SUPABASE_DB_URL) return process.env.SUPABASE_DB_URL;
  let txt = '';
  try {
    txt = fs.readFileSync(path.join(here, '.env'), 'utf8');
  } catch {
    // dosya yok
  }
  const url = txt.match(/^SUPABASE_DB_URL=(.*)$/m)?.[1].trim();
  if (!url) return null;
  if (url.includes('[YOUR-PASSWORD]')) throw new Error('SUPABASE_DB_URL içinde [YOUR-PASSWORD] yerine şifreyi yaz.');
  return url;
}

function ssl() {
  if (fs.existsSync(CA_PATH)) return { ca: fs.readFileSync(CA_PATH, 'utf8'), rejectUnauthorized: true };
  console.warn(`⚠ ${path.basename(CA_PATH)} yok: TLS sertifikası DOĞRULANMADAN bağlanılıyor (bkz. supabase/db.mjs).`);
  return { rejectUnauthorized: false };
}

/** Bağlantı URL'si yoksa null döner. */
export async function connect() {
  const url = readDbUrl();
  if (!url) return null;
  const client = new pg.Client({ connectionString: url, ssl: ssl() });
  await client.connect();
  return client;
}
