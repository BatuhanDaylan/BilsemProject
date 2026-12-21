/*
 * Soru bankası doğrulaması. Hem uygulama hem üretim script'i (Node, TS'yi doğrudan çalıştırır) kullanır:
 * bu yüzden çalışma zamanı import'u YOK (yalnızca `import type`), path alias yok.
 * LLM çıktısı güvenilmez: her alan denetlenir, bozuk kayıt reddedilir ama partinin kalanını durdurmaz.
 */
import type { Skill } from './types';

export type BankItem = {
  skill: Skill;
  difficulty: number; // 1-5
  instruction: string; // "Hangisi diğerlerinden farklı?"
  content: string; // "Kedi → yavru kedi, Köpek → ?" veya "Meyveler: elma, muz, ..."
  options: string[]; // tam 4
  answerIndex: number; // 0-3
  explanation: string; // veliye/öğretmene: neden bu cevap
  pictures?: BankPictures; // resimli gösterim (1. sınıf okuyamaz); yoksa metin
};

/**
 * Resimli sözel soru (anahtarlar `pictures.ts`'te; burada yalnız biçim denetlenir — bu dosya çalışma zamanı import
 * edemez). `options[i]` metin şıkkı `options[i]`'nin resmi; karakter anahtarında (kiz1, erkek3…) etiket şıkkın metni.
 * analogy: a → b, c → ?   story: sahne + isim→karakter + kavramlar, metin sesli okunur.
 */
export type BankPictures =
  | { kind: 'analogy'; a: string; b: string; c: string; options: string[] }
  | { kind: 'story'; scene?: string; cast: Record<string, string>; things: string[]; options: string[] };

const KEY = /^[a-z0-9-]{2,24}$/;
const isKey = (v: unknown): v is string => typeof v === 'string' && KEY.test(v);

/** Bozuk resim bilgisi soruyu düşürmez, yalnız resimsiz (metin) gösterilir → null. */
export function parsePictures(raw: unknown): BankPictures | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const r = raw as Record<string, unknown>;
  if (!Array.isArray(r.options) || r.options.length !== 4 || !r.options.every(isKey)) return null;
  const options = r.options as string[];
  if (r.kind === 'analogy') {
    return isKey(r.a) && isKey(r.b) && isKey(r.c) ? { kind: 'analogy', a: r.a, b: r.b, c: r.c, options } : null;
  }
  if (r.kind === 'story') {
    if (typeof r.cast !== 'object' || r.cast === null || Array.isArray(r.cast)) return null;
    const cast = Object.entries(r.cast as Record<string, unknown>);
    if (cast.length < 2 || cast.length > 6 || !cast.every(([n, k]) => n.trim().length > 0 && n.length <= 20 && isKey(k))) return null;
    const things = r.things ?? [];
    if (!Array.isArray(things) || things.length > 5 || !things.every(isKey)) return null;
    if (r.scene !== undefined && !isKey(r.scene)) return null;
    return {
      kind: 'story',
      ...(r.scene !== undefined ? { scene: r.scene as string } : {}),
      cast: Object.fromEntries(cast) as Record<string, string>,
      things: things as string[],
      options,
    };
  }
  return null;
}

// content 300: paketten gelen çok ipuçlu sözel sorular için (AI üretimine istemde yine 160 denir).
export const LIMITS = { instruction: 80, content: 300, option: 30, explanation: 200 };

const FOLD: Record<string, string> = { ç: 'c', ğ: 'g', ı: 'i', ö: 'o', ş: 's', ü: 'u' };
/** Türkçe katlama: tekrar/benzerlik kontrolü için ("Işık" ≈ "isik"). İ/I önce elle (toLowerCase tuzağı). */
export const foldTr = (s: string) =>
  s
    .replace(/[İI]/g, 'i')
    .toLowerCase()
    .replace(/[çğıöşü]/g, (c) => FOLD[c])
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

/** Aynı sorunun tekrar üretilip üretilmediğini anlamak için anahtar. */
export const itemKey = (i: Pick<BankItem, 'instruction' | 'content'>) => foldTr(`${i.instruction} ${i.content}`);

const str = (v: unknown, max: number) => (typeof v === 'string' && v.trim() && v.trim().length <= max ? v.trim() : null);

export type Validation = { ok: true; item: BankItem } | { ok: false; reason: string };

export function validateBankItem(raw: unknown, skill: Skill): Validation {
  if (typeof raw !== 'object' || raw === null) return { ok: false, reason: 'nesne değil' };
  const r = raw as Record<string, unknown>;
  const instruction = str(r.instruction, LIMITS.instruction);
  const content = str(r.content, LIMITS.content);
  const explanation = str(r.explanation, LIMITS.explanation);
  if (!instruction) return { ok: false, reason: 'yönerge boş/uzun' };
  if (!content) return { ok: false, reason: 'içerik boş/uzun' };
  if (!explanation) return { ok: false, reason: 'açıklama boş/uzun' };

  const difficulty = Number(r.difficulty);
  if (!Number.isInteger(difficulty) || difficulty < 1 || difficulty > 5) return { ok: false, reason: 'zorluk 1-5 değil' };

  if (!Array.isArray(r.options) || r.options.length !== 4) return { ok: false, reason: 'tam 4 seçenek yok' };
  const options = r.options.map((o) => str(o, LIMITS.option));
  if (options.some((o) => o === null)) return { ok: false, reason: 'seçenek boş/uzun' };
  if (new Set(options.map((o) => foldTr(o!))).size !== 4) return { ok: false, reason: 'seçenekler tekrar ediyor' };

  const answerIndex = Number(r.answerIndex);
  if (!Number.isInteger(answerIndex) || answerIndex < 0 || answerIndex > 3) return { ok: false, reason: 'cevap indeksi 0-3 değil' };
  // Anlam doğruluğu (tek doğru cevap var mı, yaşa uygun mu) yapısal denetlenemez → insan onayı.

  return {
    ok: true,
    item: {
      skill,
      difficulty,
      instruction,
      content,
      options: options as string[],
      answerIndex,
      explanation,
      ...(r.pictures != null && parsePictures(r.pictures) ? { pictures: parsePictures(r.pictures)! } : {}),
    },
  };
}
