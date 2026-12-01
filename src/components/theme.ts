import { useWindowDimensions } from 'react-native';

import type { ColorKey } from '@/core/types';

export const C = {
  bg: '#F9F1DE',
  surface: '#F2E7CD',
  card: '#FFFDF9',
  text: '#241F36',
  muted: '#5D5670',
  border: '#E2D4B7',
  borderStrong: '#CFC0A0',
  primary: '#5E42C7',
  primaryDark: '#472EA3',
  primarySoft: '#EFEAFE',
  primaryText: '#FFFFFF',
  accent: '#0A7F8A',
  accentSoft: '#DFF4F6',
  warm: '#E58A1E',
  warmSoft: '#FEF1D8',
  success: '#1F8A5B',
  successBg: '#E3F7EC',
  danger: '#C94A3D',
  dangerBg: '#FCEAE8',
  lit: '#5E42C7',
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
