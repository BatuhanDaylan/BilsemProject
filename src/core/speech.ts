import type { Question } from './types';

export const SPEECH_LANGUAGE = 'tr-TR';
export const SPEECH_RATE = 0.9;
export const MEMORIZE_PROMPT = 'Kutuları aklında tut!';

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
export function questionSpeechText(question: Question): string {
  const prompt = question.prompt.trim();
  const textContent = question.stimulus.type === 'text' ? question.stimulus.text.trim() : '';
  const hasTextOptions = question.options.length > 0 && question.options.every((o) => o.type === 'text');

  if (!textContent && !hasTextOptions) {
    return prompt;
  }

  const parts: string[] = [];
  if (prompt) parts.push(ensureSentenceEnd(prompt));
  if (textContent) parts.push(ensureSentenceEnd(textContent));

  if (hasTextOptions) {
    question.options.forEach((opt, i) => {
      if (opt.type !== 'text') return;
      const val = opt.value.trim();
      if (!val) return;
      parts.push(ensureSentenceEnd(`${ordinalLabel(i)} seçenek: ${val}`));
    });
  }

  return parts.join(' ');
}
