import type { Stimulus } from '../../types';

const FORBIDDEN_CHARS = /[I1O0]/;

/** Bağımsız çözücü: şifre uzunluğu, karakter kısıtları, gürültü opaklığı geçerli ve seçenek uyarandaki dizgeye eşit mi? */
export function hiddenFits(stimulus: Extract<Stimulus, { type: 'hidden' }>, value: string): boolean {
  if (stimulus.code.length < 3 || stimulus.code.length > 5) return false;
  if (FORBIDDEN_CHARS.test(stimulus.code)) return false;
  if (stimulus.glyphs.map((g) => g.char).join('') !== stimulus.code) return false;
  if (stimulus.bands.some((b) => b.opacity > 0.45) || stimulus.blobs.some((b) => b.opacity > 0.45)) return false;
  return value === stimulus.code;
}

if (typeof test === 'function') {
  test('hiddenFits: yalnızca uyarandaki şifreyle birebir eşleşen seçeneği kabul eder', () => {
    const stim: Extract<Stimulus, { type: 'hidden' }> = {
      type: 'hidden',
      code: 'B8S',
      glyphs: [
        { char: 'B', angle: 2, dy: 0 },
        { char: '8', angle: -3, dy: 1 },
        { char: 'S', angle: 1, dy: -1 },
      ],
      bands: [{ y: 40, amp: 6, phase: 0, strokeWidth: 5, color: 'blue', opacity: 0.3 }],
      blobs: [{ cx: 80, cy: 50, rx: 12, ry: 8, angle: 10, color: 'orange', opacity: 0.3 }],
    };
    expect(hiddenFits(stim, 'B8S')).toBe(true);
    expect(hiddenFits(stim, '88S')).toBe(false);
    expect(hiddenFits(stim, 'B85')).toBe(false);
  });
}
