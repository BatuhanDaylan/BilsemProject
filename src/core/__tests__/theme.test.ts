import { C } from '@/components/theme';

import { contrastRatio } from '../contrast';

type Key = keyof typeof C;

/** Uygulamada üst üste gelen yazı/zemin çiftleri: hepsi okunur olmalı (WCAG AA, normal yazı ≥ 4.5). */
const PAIRS: [Key, Key][] = [
  ['text', 'bg'],
  ['text', 'card'],
  ['text', 'surface'],
  ['muted', 'bg'],
  ['muted', 'card'],
  ['muted', 'surface'],
  ['primary', 'card'],
  ['primary', 'bg'],
  ['primary', 'primarySoft'],
  ['primaryText', 'primary'],
  ['primaryText', 'primaryDark'],
  ['primaryText', 'success'],
  ['danger', 'card'],
  ['danger', 'dangerBg'],
  ['accent', 'card'],
  ['accent', 'accentSoft'],
  ['success', 'card'],
  ['success', 'successBg'],
  ['warmText', 'card'],
  ['warmText', 'warmSoft'],
  ['text', 'gold'],
];

describe('tema B', () => {
  it.each(PAIRS)('%s yazısı %s zemininde okunur (≥ 4.5)', (fg, bg) => {
    expect(contrastRatio(C[fg], C[bg])).toBeGreaterThanOrEqual(4.5);
  });

  it('tasarımda sabitlenen B değerleri', () => {
    expect(C.bg).toBe('#FFF8EC');
    expect(C.primary).toBe('#6A4BE0');
    expect(C.gold).toBe('#FACC15');
  });

  it('süs için parlak tonlar tanımlı', () => {
    expect(C.accentBright).toBe('#13A3A8');
    expect(C.successBright).toBe('#2BB673');
    expect(C.pink).toBe('#FF6B8B');
  });
});
