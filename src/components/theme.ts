import { useWindowDimensions } from 'react-native';

import type { ColorKey } from '@/core/types';

/**
 * Tema B ("canlandırılmış"): açık krem zemin, parlak mor, maskotla uyumlu vurgular.
 * Yazı rengi olan anahtarlar (text, muted, primary, accent, success, danger, warmText) zeminleriyle WCAG AA'yı geçer
 * (`theme.test.ts`). `*Bright`, `warm`, `pink`, `gold` yalnızca süs/zemin: üzerlerinde beyaz yazı okunmaz.
 */
export const C = {
  bg: '#FFF8EC',
  surface: '#FBEFD8',
  card: '#FFFFFF',
  text: '#1F1A33',
  muted: '#5A536E',
  border: '#F0DFBC',
  borderStrong: '#DCC79E',
  primary: '#6A4BE0',
  primaryDark: '#5236C4',
  primarySoft: '#ECE6FF',
  primaryText: '#FFFFFF',
  accent: '#0A7480',
  accentSoft: '#E0F5F6',
  accentBright: '#13A3A8',
  warm: '#FF9F1C',
  warmSoft: '#FFF1D9',
  warmText: '#A35400',
  success: '#187A4F',
  successBg: '#E4F7EC',
  successBright: '#2BB673',
  danger: '#B83A2E',
  dangerBg: '#FDECEA',
  pink: '#FF6B8B',
  gold: '#FACC15',
  lit: '#6A4BE0',
  shadow: '#3A2C5C',
} as const;

export const R = {
  sm: 10,
  md: 16,
  lg: 22,
  xl: 28,
  pill: 999,
} as const;

export const S = {
  xs: 6,
  sm: 10,
  md: 16,
  lg: 24,
  xl: 32,
} as const;

export const T = {
  display: { fontSize: 36, lineHeight: 44, fontWeight: '800' as const, color: C.text },
  title: { fontSize: 26, lineHeight: 34, fontWeight: '800' as const, color: C.text },
  heading: { fontSize: 20, lineHeight: 28, fontWeight: '700' as const, color: C.text },
  body: { fontSize: 17, lineHeight: 24, fontWeight: '500' as const, color: C.text },
  label: { fontSize: 16, lineHeight: 22, fontWeight: '700' as const, color: C.text },
  caption: { fontSize: 14, lineHeight: 20, fontWeight: '500' as const, color: C.muted },
} as const;

export const SHADOW = {
  card: {
    shadowColor: C.shadow,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 2,
  },
  button: {
    shadowColor: C.shadow,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.14,
    shadowRadius: 8,
    elevation: 3,
  },
} as const;

/** Canlı, çocuklar için sıcak ve renk körlüğü dostu 5 şekil rengi. */
export const FIGURE_COLORS: Record<ColorKey, string> = {
  red: '#D93829',
  blue: '#1B75BC',
  green: '#009E73',
  orange: '#F29F05',
  purple: '#8E3CC8',
};

/** Tablet yatayda iki sütun; telefonda/dikeyde tek sütun. */
export function useLayout() {
  const { width, height } = useWindowDimensions();
  const landscape = width > height && width >= 600;
  const stimW = landscape ? width * 0.55 - 48 : width - 32;
  // Dikey telefonda kısa kenar = genişlik dar; /6.5 seçenekleri ~78 dp'ye düşürüyordu (çocuk parmağı için küçük).
  const unit = landscape ? Math.min(110, height / 6.5) : Math.min(110, width / 4.6);
  return { width, height, landscape, stimW, unit };
}
