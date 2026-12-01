import { useWindowDimensions } from 'react-native';

import type { ColorKey } from '@/core/types';

export const C = {
  bg: '#FFF8EC',
  card: '#FFFFFF',
  text: '#2B2A33',
  muted: '#6B6977',
  border: '#E8E1D3',
  primary: '#3E63DD',
  primaryText: '#FFFFFF',
  success: '#30A46C',
  successBg: '#E3F6EC',
  danger: '#E5484D',
  dangerBg: '#FDE7E8',
  accent: '#F5A524',
  lit: '#3E63DD',
};

export const FIGURE_COLORS: Record<ColorKey, string> = {
  red: '#E5484D',
  blue: '#3E63DD',
  green: '#30A46C',
  orange: '#F76B15',
  purple: '#8E4EC6',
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
