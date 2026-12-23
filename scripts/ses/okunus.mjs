// Ekrandaki metni sesli okunuşa çevirir (ekrandaki metin değişmez; ses dosyasının anahtarı ekrandaki metindir).
// Simgeler, tablolar, büyük harfli kelimeler, şıktaki kodlar ve saatler ses motorunun doğru okuyacağı biçime getirilir.

const ORD = ['', 'birinci', 'ikinci', 'üçüncü', 'dördüncü', 'beşinci', 'altıncı', 'yedinci', 'sekizinci', 'dokuzuncu', 'onuncu'];
const DIGIT = ['sıfır', 'bir', 'iki', 'üç', 'dört', 'beş', 'altı', 'yedi', 'sekiz', 'dokuz'];
const LETTER = { A: 'a', B: 'be', C: 'ce', Ç: 'çe', D: 'de', E: 'e', F: 'fe', G: 'ge', Ğ: 'yumuşak ge', H: 'he', I: 'ı', İ: 'i', J: 'je', K: 'ke', L: 'le', M: 'me', N: 'ne', O: 'o', Ö: 'ö', P: 'pe', R: 're', S: 'se', Ş: 'şe', T: 'te', U: 'u', Ü: 'ü', V: 've', Y: 'ye', Z: 'ze' };
const SAYI = ['', 'bir', 'iki', 'üç', 'dört', 'beş', 'altı', 'yedi', 'sekiz', 'dokuz', 'on', 'on bir', 'on iki'];
const ONES = ['', 'bir', 'iki', 'üç', 'dört', 'beş', 'altı', 'yedi', 'sekiz', 'dokuz'];
const TENS = ['', 'on', 'yirmi', 'otuz', 'kırk', 'elli', 'altmış', 'yetmiş', 'seksen', 'doksan'];
/** 0-9999 arası sayıyı yazıya çevirir. Rakam bırakılırsa "47." sıra sayısı ("kırk yedinci") okunuyor. */
export function numberWords(n) {
  if (n === 0) return 'sıfır';
  const th = Math.floor(n / 1000), h = Math.floor((n % 1000) / 100), t = Math.floor((n % 100) / 10), o = n % 10;
  return [th ? (th === 1 ? 'bin' : `${ONES[th]} bin`) : '', h ? (h === 1 ? 'yüz' : `${ONES[h]} yüz`) : '', TENS[t], ONES[o]]
    .filter(Boolean).join(' ');
}
const digitsToWords = (s) => s.replace(/(\d)[’'](?=\p{L})/gu, '$1').replace(/\d{1,4}(?![\d:])/g, (d) => numberWords(Number(d)));
const cap = (s) => s.charAt(0).toLocaleUpperCase('tr') + s.slice(1);
const lower = (s) => s.toLocaleLowerCase('tr');

/** Şık değeri: kelime, sayı, saat, harf veya kod. */
export function spokenValue(v) {
  const t = v.replace(/\.$/, '');
  let m;
  if ((m = t.match(/^(\d{1,2}):(\d{2})$/))) {
    const h = Number(m[1]), min = Number(m[2]);
    return `saat ${SAYI[h] ?? h}${min === 30 ? ' buçuk' : min ? ' ' + min : ''}`;
  }
  if (/^0\d+$/.test(t)) return [...t].map((d) => DIGIT[d]).join(' ');
  if (/^\d{1,4}$/.test(t)) return numberWords(Number(t));
  if (/^[A-ZÇĞİÖŞÜ]$/.test(t)) return LETTER[t];
  if (/\d/.test(t) && /[A-ZÇĞİÖŞÜ]/.test(t)) return [...t].map((c) => (/\d/.test(c) ? DIGIT[c] : LETTER[c] ?? c)).join(', ');
  // İki harf ("AL", "TA") çoğunlukla "hangi harfler çıkar?" şıkkı: harf harf oku.
  if (/^[A-ZÇĞİÖŞÜ]{2}$/.test(t)) return [...t].map((c) => LETTER[c]).join(', ');
  if (/^[A-ZÇĞİÖŞÜ]{3,}$/.test(t)) return lower(t);
  return t;
}

function table(block) {
  const rows = block.split('\n').map((r) => r.trim().split(/\s{2,}/));
  return rows.map((r, i) => `${cap(ORD[i + 1])} satır: ${r.join(', ')}.`).join(' ');
}

// Resmî sınav dilini çocukla konuşur gibi okut: "oturmaktadır" -> "oturuyor", "hangisidir?" -> "hangisi?".
const PRESENT = {
  artmaktadır: 'artıyor', azalmaktadır: 'azalıyor', ilerlemektedir: 'ilerliyor', oturmaktadır: 'oturuyor',
  oturmamaktadır: 'oturmuyor', kalmaktadır: 'kalıyor', kalmamaktadır: 'kalmıyor', sevmektedir: 'seviyor',
  sevmemektedir: 'sevmiyor', çalmaktadır: 'çalıyor', çalmamaktadır: 'çalmıyor', karşılaştırmaktadır: 'karşılaştırıyor',
  uygulamaktadır: 'uyguluyor', kalacaktır: 'kalacak',
};
function friendly(s) {
  return s
    .replace(/\p{L}+/gu, (w) => PRESENT[w] ?? w)
    .replace(/(S|s)oru işareti yerine/g, '$1oru işaretinin yerine')
    .replace(/\b(\p{L}+[mM][ıiuü]ş)[tT][ıiuü]r\b/gu, '$1')
    .replace(/\b(\p{L}+[dt][ae])[dt][ıi]r\b/gu, '$1')
    .replace(/\bdeğildir\b/g, 'değil')
    .replace(/\bvardır\?/g, 'var?')
    .replace(/(gelmeli|yazmalı)(dir|dır)\?/g, '$1?')
    .replace(/\b(hangisi|kim)(dir|dır)\?/g, '$1?');
}

/** Bir okuma parçasının sesli okunuşu. */
export function spoken(text) {
  let s = text.trim();
  // Şık: "Birinci seçenek: ARABA."
  let m = s.match(/^(\S+ seçenek): (.+)$/s);
  if (m) return `${m[1]}: ${spokenValue(m[2])}.`;
  // Sayı tablosu: satırlar birden çok boşlukla ayrılmış sayılar.
  if (/^[\d?]+( {2,}[\d?]+)+(\n[\d?]+( {2,}[\d?]+)+)+$/.test(s)) s = table(s);
  // Sayı makinesi: "3 → 7"
  if (/^\d+ → [\d?]+(\n\d+ → [\d?]+)+$/.test(s))
    s = s.split('\n').map((l) => { const [a, b] = l.split(' → '); return `${a} girerse ${b} çıkar.`; }).join(' ');
  s = s
    .replace(/\(\?\)\s*/g, '')
    .replace(/\?\s*\(([^)]+)\)/g, '? $1')
    .replace(/\((\d+(?:, \d+)* ve \d+)\. ([a-zçğıöşü]+)\)/g, (_, list, noun) =>
      `(${list.split(/, | ve /).map((n, i, arr) => (i === arr.length - 1 ? 've ' : '') + ORD[Number(n)]).join(', ').replace(', ve', ' ve')} ${noun})`)
    .replace(/★ \(yıldızlı\)/g, 'yıldızlı')
    .replace(/\s*\((\d+°)\)/g, ', yani $1,')
    .replace(/(\d+)°/g, '$1 derece')
    .replace(/\s*\((\d+ × \d+ \+ \d+ = \d+)\)/g, ', çünkü $1')
    .replace(/ × /g, ' çarpı ').replace(/ \+ /g, ' artı ').replace(/ = /g, ' eşittir ')
    .replace(/ → /g, ', ')
    .replace(/\n• /g, ' ')
    .replace(/\n/g, '. ')
    .replace(/\b(\d{1,2})\.(?= ?[a-zçğıöşü(])/g, (_, n) => ORD[Number(n)] ?? `${n}.`)
    .replace(/\s*\(([^)]+)\)/g, ', $1,')
    .replace(/,([.?!])/g, '$1')
    .replace(/(^|[^\p{L}])\?(?=$|[ ,.])/gu, '$1soru işareti')
    .replace(/eşittir soru işareti/g, 'eşittir soru işareti')
    .replace(/sonra (Sola|Sağa)/g, (_, w) => `sonra ${lower(w)}`)
    .replace(/(^|\. )(birinci|ikinci|üçüncü|dördüncü|beşinci)/g, (_, a, b) => a + cap(b))
    .replace(/\s+/g, ' ')
    .replace(/\.\./g, '.')
    .trim();
  s = cap(digitsToWords(friendly(s)));
  if (!/[.?!:]$/.test(s)) s += '.';
  return s;
}
