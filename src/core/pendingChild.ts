import { type ChildInput, validateChildInput } from './childForm';

/**
 * Hesap oluşturmadan önce girilen çocuk bilgisi (takma ad + sınıf).
 * Kayıt veya e-posta doğrulaması sırasında uygulama kapansa da kaybolmaması için cihazda saklanır;
 * gerçek depo (`AsyncStorage`) dışarıdan `PendingChildStore` arayüzüyle verilir.
 */
export type PendingChild = ChildInput;

export type PendingChildStore = {
  load(): Promise<PendingChild | null>;
  save(child: PendingChild): Promise<void>;
  clear(): Promise<void>;
};

/** Depoya yazmak için bekletilen çocuğu JSON metnine çevirir. */
export function serializePendingChild(child: PendingChild): string {
  return JSON.stringify({ name: child.name.trim(), grade: child.grade });
}

/** Depodan okunan ham metni doğrular; bozuk, eksik veya geçersizse null döner. */
export function parsePendingChild(raw: string | null | undefined): PendingChild | null {
  if (!raw) return null;
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return null;
  }
  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) return null;
  const record = parsed as Record<string, unknown>;
  if (typeof record.name !== 'string' || typeof record.grade !== 'number') return null;
  const checked = validateChildInput(record.name, record.grade);
  return checked.ok ? checked.value : null;
}
