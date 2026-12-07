/*
 * E-posta alan adı yazım önerisi ("gmial.com" → "gmail.com"). Yalnızca öneri: kullanıcı dokunursa düzeltilir,
 * kayıt/giriş engellenmez. Saf TS → birim test edilir.
 * Yanlış öneri, öneri vermemekten kötüdür (veli gerçek adresini "düzeltip" yanlış adresle kayıt olur); bu yüzden
 * Mailcheck gibi ad ve uzantı ayrı karşılaştırılır, kısa adlarda tek harf farkına izin verilir, gerçek alan adları
 * ve geçerli ülke uzantıları hiç düzeltilmez.
 */

/** Önerilebilecek yaygın sağlayıcılar (kısa adlar — msn, live — bilerek yok: gerçek benzerleri çok). */
const POPULAR = [
  'gmail.com',
  'hotmail.com',
  'outlook.com',
  'yahoo.com',
  'icloud.com',
  'yandex.com',
  'hotmail.com.tr',
  'outlook.com.tr',
  'windowslive.com',
];

/** Gerçek olup popüler birine benzeyen alan adları: asla "düzeltilmez". */
const KNOWN = new Set([
  ...POPULAR,
  'mail.com',
  'email.com',
  'ymail.com',
  'rocketmail.com',
  'gmx.com',
  'aol.com',
  'me.com',
  'mac.com',
  'cloud.com',
  'live.com',
  'msn.com',
  'proton.me',
  'protonmail.com',
  'yandex.com.tr',
  'yandex.ru',
  'yahoo.com.tr',
  'mynet.com',
  'ttmail.com',
]);

/** Geçerli uzantılar: farklı olsa da yazım hatası sayılmaz (yahoo.ca, hotmail.com.br…). ".co" bilerek yok. */
const VALID_TLDS = new Set([
  'com', 'net', 'org', 'edu', 'gov', 'info', 'biz', 'io', 'me',
  'tr', 'com.tr', 'net.tr', 'org.tr', 'edu.tr', 'gov.tr', 'k12.tr', 'bel.tr',
  'ca', 'br', 'com.br', 'au', 'com.au', 'uk', 'co.uk', 'de', 'fr', 'it', 'es', 'nl', 'be', 'at', 'ch',
  'ru', 'az', 'us', 'in', 'jp', 'mx', 'com.mx', 'ar', 'com.ar', 'se', 'no', 'dk', 'fi', 'pl', 'gr', 'cy',
]);

/** Düzenleme uzaklığı; yer değiştiren iki harf ("gmial") tek hata sayılır. */
function distance(a: string, b: string): number {
  const d: number[][] = Array.from({ length: a.length + 1 }, (_, i) =>
    Array.from({ length: b.length + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0)),
  );
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
      }
    }
  }
  return d[a.length][b.length];
}

/** "hotmail.com.tr" → ["hotmail", "com.tr"]. */
function split(domain: string): [string, string] | null {
  const dot = domain.indexOf('.');
  if (dot <= 0 || dot === domain.length - 1) return null;
  return [domain.slice(0, dot), domain.slice(dot + 1)];
}

/** Alan adı yaygın bir sağlayıcının yanlış yazımı gibi görünüyorsa düzeltilmiş adresi, değilse null döner. */
export function suggestEmail(email: string): string | null {
  const trimmed = email.trim();
  const at = trimmed.lastIndexOf('@');
  if (at <= 0) return null;
  const local = trimmed.slice(0, at);
  const domain = trimmed.slice(at + 1).toLowerCase();
  if (KNOWN.has(domain)) return null;
  const parts = split(domain);
  if (!parts) return null;
  const [name, tld] = parts;

  let best: string | null = null;
  let bestScore = Infinity;
  for (const candidate of POPULAR) {
    const [cName, cTld] = split(candidate)!;
    const tldDistance = tld === cTld ? 0 : VALID_TLDS.has(tld) ? Infinity : distance(tld, cTld);
    if (tldDistance > 1) continue;
    const nameDistance = distance(name, cName);
    if (nameDistance > (cName.length <= 6 ? 1 : 2)) continue;
    const score = nameDistance + tldDistance;
    if (score > 0 && score < bestScore) {
      best = candidate;
      bestScore = score;
    }
  }
  return best ? `${local}@${best}` : null;
}
