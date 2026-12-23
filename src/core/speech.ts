import type { Question } from './types';

export const SPEECH_LANGUAGE = 'tr-TR';
export const SPEECH_RATE = 0.9;
export const MEMORIZE_PROMPT = 'Kutuları aklında tut!';

export type VoiceInfo = { identifier: string; language: string };

/**
 * Tüm okumalarda aynı sesi kullanmak için cihazdaki Türkçe sesi seçer.
 * Ses belirtilmezse Android, internet varken ağ sesini, yokken yerel sesi kullanır: ses sorudan soruya değişir,
 * ağ sesi zaman aşımına uğrayınca hiç okunmaz. Bu yüzden yerel ses (Android'de "...-local") tercih edilir.
 */
export function pickVoice(voices: readonly VoiceInfo[]): string | null {
  const tr = voices.filter((v) => v.language.toLowerCase().replace('_', '-').startsWith('tr'));
  const local = tr.find((v) => /local/i.test(v.identifier)) ?? tr.find((v) => !/network/i.test(v.identifier));
  return (local ?? tr[0])?.identifier ?? null;
}

const ORDINALS = ['Birinci', 'İkinci', 'Üçüncü', 'Dördüncü'] as const;

function ordinalLabel(index: number): string {
  return ORDINALS[index] ?? `${index + 1}.`;
}

function ensureSentenceEnd(text: string): string {
  const trimmed = text.trim();
  if (!trimmed) return '';
  return /[.!?:]$/.test(trimmed) ? trimmed : `${trimmed}.`;
}

/** Kayıtlı ayar yoksa: 1. sınıfta ses açık (her soru otomatik okunur), 2-3. sınıfta kapalı. */
export function soundDefault(grade: number | null | undefined): boolean {
  return grade === 1;
}

/** Cihazdaki ses ayarı ('1' açık, '0' kapalı); yoksa veya bozuksa sınıf varsayılanı. */
export function parseSoundSetting(raw: string | null, grade: number | null | undefined): boolean {
  if (raw === '1') return true;
  if (raw === '0') return false;
  return soundDefault(grade);
}

/**
 * Soru için sesli okunacak Türkçe metni üretir.
 * Şekil/sayı/ızgara sorularında yalnızca yönerge; sözel sorularda yönerge + soru metni + metin seçenekler okunur.
 */
/** Okunan metnin cümle parçaları; hazır ses dosyaları parça başına üretilir (şık birleşimleri patlamasın). */
export function questionSpeechParts(question: Question): string[] {
  const prompt = question.prompt.trim();
  // Hazır sorularda resimden çıkarılan yönerge (note) de okunur.
  const st = question.stimulus;
  const textContent =
    st.type === 'text' || st.type === 'story'
      ? st.text.trim()
      : st.type === 'image'
        ? (st.note ?? '').trim()
        : // Resimli sözel ilişki: okuyamayan çocuğa resimlerin adı söylenir.
          st.type === 'emojiAnalogy' && question.skill === 'verbal'
          ? `${st.a.label}, ${st.b.label}. ${st.c.label}, soru işareti.`
          : '';
  // Resimli sözel şıklar da adlarıyla okunur (karakterlerde isim).
  const optionText = (o: Question['options'][number]) =>
    o.type === 'text' ? o.value : o.type === 'emoji' && question.skill === 'verbal' ? o.item.label : null;
  const hasTextOptions = question.options.length > 0 && question.options.every((o) => optionText(o) !== null);

  if (!textContent && !hasTextOptions) {
    return prompt ? [prompt] : [];
  }

  const parts: string[] = [];
  if (prompt) parts.push(ensureSentenceEnd(prompt));
  if (textContent) parts.push(ensureSentenceEnd(textContent));

  if (hasTextOptions) {
    question.options.forEach((opt, i) => {
      const val = (optionText(opt) ?? '').trim();
      if (!val) return;
      parts.push(ensureSentenceEnd(`${ordinalLabel(i)} seçenek: ${val}`));
    });
  }

  return parts.filter(Boolean);
}

export function questionSpeechText(question: Question): string {
  return questionSpeechParts(question).join(' ');
}

/** Hazır ses dosyasının adı: metnin FNV-1a özeti (Node betiği ve uygulama aynı fonksiyonu kullanır). */
export function speechClipKey(text: string): string {
  const t = text.trim().replace(/\s+/g, ' ');
  let h = 0x811c9dc5;
  for (let i = 0; i < t.length; i++) {
    h ^= t.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, '0');
}

const OPTION_PART = /^(\S+ seçenek:) (.+)$/;

/**
 * Bir parçanın hazır ses karşılıkları, tercih sırasıyla: önce parçanın tamamı, şıksa ayrıca "Birinci seçenek:" + değer
 * ("ARABA."). Sıra ifadesi ve değer ayrı dosya olunca her şık değeri bir kez seslendirilir (banka şıkları karışır).
 */
export function speechClipCandidates(part: string): string[][] {
  const t = part.trim();
  const m = t.match(OPTION_PART);
  return m ? [[t], [m[1], m[2]]] : [[t]];
}
