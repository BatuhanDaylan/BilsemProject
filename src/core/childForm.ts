/**
 * Çocuk ekleme/tanıma formu doğrulaması: hem ilk açılış (`child-setup`) hem profil listesi (`children`)
 * aynı kuralları paylaşır.
 */
export const CHILD_NAME_MAX_LENGTH = 30;
export const VALID_GRADES = [1, 2, 3] as const;

export type ChildGrade = (typeof VALID_GRADES)[number];
export type ChildInput = { name: string; grade: ChildGrade };
export type ChildValidationResult = { ok: true; value: ChildInput } | { ok: false; error: string };

/** Değerin desteklenen BİLSEM sınıflarından (1, 2 veya 3) biri olup olmadığını denetler. */
export function isValidGrade(grade: unknown): grade is ChildGrade {
  return grade === 1 || grade === 2 || grade === 3;
}

/** Takma ad ve sınıf girdisini doğrular; geçerliyse kırpılmış adla birlikte döner. */
export function validateChildInput(name: string, grade: number | null | undefined): ChildValidationResult {
  const trimmed = name.trim();
  if (!trimmed) {
    return { ok: false, error: 'Lütfen çocuğunuzun adını veya takma adını yazın.' };
  }
  if (trimmed.length > CHILD_NAME_MAX_LENGTH) {
    return { ok: false, error: `Ad en fazla ${CHILD_NAME_MAX_LENGTH} karakter olabilir.` };
  }
  if (!isValidGrade(grade)) {
    return { ok: false, error: 'Lütfen çocuğunuzun sınıfını seçin.' };
  }
  return { ok: true, value: { name: trimmed, grade } };
}
