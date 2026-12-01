/** Saniyeyi "dk:sn" biçimine çevirir (saniye iki haneli; negatif değer 0 sayılır). */
export function formatClock(totalSeconds: number): string {
  const clamped = Math.max(Math.floor(totalSeconds), 0);
  const mm = Math.floor(clamped / 60);
  const ss = String(clamped % 60).padStart(2, '0');
  return `${mm}:${ss}`;
}
