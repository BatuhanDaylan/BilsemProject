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
};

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
    item: { skill, difficulty, instruction, content, options: options as string[], answerIndex, explanation },
  };
}
