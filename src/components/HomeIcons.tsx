import Svg, { Circle, Path, Polygon, Rect } from 'react-native-svg';

import type { Category } from '@/core/categories';

import { C } from './theme';

export type MainTab = 'home' | 'topics' | 'exam' | 'profile';

type IconProps = {
  size?: number;
  color?: string;
};

const DECORATIVE = {
  accessibilityElementsHidden: true,
  importantForAccessibility: 'no' as const,
};

export function LockShieldIcon({ size = 18, color = C.primary }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" {...DECORATIVE}>
      <Path
        d="M12 2.6L4.6 5.6V11.3C4.6 16.1 7.75 20.1 12 21.5C16.25 20.1 19.4 16.1 19.4 11.3V5.6L12 2.6Z"
        stroke={color}
        strokeWidth={2.1}
        strokeLinejoin="round"
      />
      <Path
        d="M9.7 11.2V9.6C9.7 8.33 10.73 7.3 12 7.3C13.27 7.3 14.3 8.33 14.3 9.6V11.2"
        stroke={color}
        strokeWidth={1.9}
        strokeLinecap="round"
      />
      <Rect x={8.6} y={11.1} width={6.8} height={5} rx={1.5} fill={color} />
    </Svg>
  );
}

export function StarIcon({ size = 16, filled = true }: { size?: number; filled?: boolean }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" {...DECORATIVE}>
      <Path
        d="M12 2.6L14.72 8.12L20.82 9.01L16.41 13.31L17.45 19.38L12 16.51L6.55 19.38L7.59 13.31L3.18 9.01L9.28 8.12L12 2.6Z"
        fill={filled ? C.gold : C.card}
        stroke={filled ? C.warmText : C.muted}
        strokeWidth={filled ? 1.9 : 1.8}
        strokeLinejoin="round"
      />
    </Svg>
  );
}

/** Seri alevi: seri yokken (0) gri. */
export function FlameIcon({ size = 16, lit = true }: { size?: number; lit?: boolean }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" {...DECORATIVE}>
      <Path
        d="M12 2.5C12.6 5.6 15 7.4 16.6 9.6C18 11.5 18.6 13.2 18.6 14.9C18.6 18.6 15.6 21.5 12 21.5C8.4 21.5 5.4 18.6 5.4 14.9C5.4 12.7 6.4 10.8 7.9 9.4C8 11.1 8.8 12.3 10 12.9C9.5 9.2 10.6 5.4 12 2.5Z"
        fill={lit ? C.warm : C.surface}
        stroke={lit ? C.warmText : C.muted}
        strokeWidth={1.8}
        strokeLinejoin="round"
      />
      <Path
        d="M12 13.2C13.3 14.4 14.2 15.5 14.2 16.9C14.2 18.2 13.2 19.2 12 19.2C10.8 19.2 9.8 18.2 9.8 16.9C9.8 15.5 10.7 14.4 12 13.2Z"
        fill={lit ? C.gold : C.card}
      />
    </Svg>
  );
}

export function CloseIcon({ size = 20, color = C.text }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" {...DECORATIVE}>
      <Path d="M6 6L18 18M18 6L6 18" stroke={color} strokeWidth={2.8} strokeLinecap="round" />
    </Svg>
  );
}

export function PlayIcon({ size = 18, color = C.primaryText }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" {...DECORATIVE}>
      <Path
        d="M7.5 6.45C7.5 5.22 8.85 4.47 9.9 5.12L18.95 10.67C19.95 11.28 19.95 12.72 18.95 13.33L9.9 18.88C8.85 19.53 7.5 18.78 7.5 17.55V6.45Z"
        fill={color}
      />
    </Svg>
  );
}

export function CategoryIcon({ category, size = 26 }: { category: Category; size?: number }) {
  switch (category) {
    case 'logic':
      return (
        <Svg width={size} height={size} viewBox="0 0 28 28" fill="none" {...DECORATIVE}>
          <Path
            d="M5.5 9.5C5.5 8.4 6.4 7.5 7.5 7.5H10.5C10.5 5.4 11.9 4.2 13.5 4.2C15.1 4.2 16.5 5.4 16.5 7.5H19.5C20.6 7.5 21.5 8.4 21.5 9.5V12.5C23.6 12.5 24.8 13.9 24.8 15.5C24.8 17.1 23.6 18.5 21.5 18.5V21.5C21.5 22.6 20.6 23.5 19.5 23.5H16.1C16.1 21.7 14.9 20.5 13.5 20.5C12.1 20.5 10.9 21.7 10.9 23.5H7.5C6.4 23.5 5.5 22.6 5.5 21.5V18.1C7.3 18.1 8.5 16.9 8.5 15.5C8.5 14.1 7.3 12.9 5.5 12.9V9.5Z"
            fill={C.primarySoft}
            stroke={C.primary}
            strokeWidth={2}
            strokeLinejoin="round"
          />
          <Circle cx={14.5} cy={14.8} r={2.2} fill={C.primary} />
        </Svg>
      );
    case 'perception':
      return (
        <Svg width={size} height={size} viewBox="0 0 28 28" fill="none" {...DECORATIVE}>
          <Path
            d="M3.5 14C5.7 9.5 9.5 7 14 7C18.5 7 22.3 9.5 24.5 14C22.3 18.5 18.5 21 14 21C9.5 21 5.7 18.5 3.5 14Z"
            fill={C.accentSoft}
            stroke={C.accent}
            strokeWidth={2.1}
            strokeLinejoin="round"
          />
          <Circle cx={14} cy={14} r={4.2} fill={C.accent} />
          <Circle cx={15.3} cy={12.6} r={1.4} fill={C.card} />
          <Circle cx={22} cy={6.5} r={1.3} fill={C.accent} />
        </Svg>
      );
    case 'spatial':
      return (
        <Svg width={size} height={size} viewBox="0 0 28 28" fill="none" {...DECORATIVE}>
          <Polygon points="14,4 22.6,9 14,14 5.4,9" fill={C.warmSoft} />
          <Polygon points="5.4,9 14,14 14,24 5.4,19" fill="#FFD599" />
          <Polygon points="22.6,9 22.6,19 14,24 14,14" fill={C.warm} />
          <Path
            d="M14 4L22.6 9V19L14 24L5.4 19V9L14 4ZM5.4 9L14 14L22.6 9M14 14V24"
            stroke={C.warmText}
            strokeWidth={1.9}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </Svg>
      );
    case 'memory':
      return (
        <Svg width={size} height={size} viewBox="0 0 28 28" fill="none" {...DECORATIVE}>
          <Rect
            x={4.5}
            y={4.8}
            width={13}
            height={15.6}
            rx={3}
            fill={C.successBg}
            stroke={C.success}
            strokeWidth={2}
          />
          <Rect
            x={10.5}
            y={7.8}
            width={13}
            height={15.6}
            rx={3}
            fill={C.card}
            stroke={C.success}
            strokeWidth={2}
          />
          <Path
            d="M17 11.6Q17.7 14.9 21 15.6Q17.7 16.3 17 19.6Q16.3 16.3 13 15.6Q16.3 14.9 17 11.6Z"
            fill={C.success}
          />
        </Svg>
      );
    case 'verbalNumeric':
      return (
        <Svg width={size} height={size} viewBox="0 0 28 28" fill="none" {...DECORATIVE}>
          <Rect
            x={4}
            y={4.5}
            width={13}
            height={13}
            rx={3.2}
            fill={C.primarySoft}
            stroke={C.primaryDark}
            strokeWidth={2}
          />
          <Path
            d="M9.3 9.2L10.8 8V14M9.1 14H12.4"
            stroke={C.primaryDark}
            strokeWidth={1.9}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <Rect
            x={11}
            y={10.5}
            width={13}
            height={13}
            rx={3.2}
            fill={C.card}
            stroke={C.primaryDark}
            strokeWidth={2}
          />
          <Path
            d="M15 20L17.5 13.8L20 20M15.8 18.2H19.2"
            stroke={C.primaryDark}
            strokeWidth={1.9}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </Svg>
      );
  }
}

export function TabIcon({ tab, active, size = 24 }: { tab: MainTab; active: boolean; size?: number }) {
  const stroke = active ? C.primary : C.muted;
  const fill = active ? C.primarySoft : 'none';

  switch (tab) {
    case 'home':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" {...DECORATIVE}>
          <Path
            d="M3.8 10.6L12 3.8L20.2 10.6V19C20.2 20.1 19.3 21 18.2 21H5.8C4.7 21 3.8 20.1 3.8 19V10.6Z"
            fill={fill}
            stroke={stroke}
            strokeWidth={2.1}
            strokeLinejoin="round"
          />
          <Path
            d="M9.75 21V15.5C9.75 14.55 10.5 13.8 11.45 13.8H12.55C13.5 13.8 14.25 14.55 14.25 15.5V21"
            fill={active ? C.primary : 'none'}
            stroke={stroke}
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </Svg>
      );
    case 'topics':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" {...DECORATIVE}>
          <Path
            d="M3.2 6.2C3.2 5.4 3.9 4.8 4.7 4.9C7.4 5.2 10 6.1 12 7.5V19.6C10 18.2 7.4 17.4 4.6 17.2C3.8 17.1 3.2 16.5 3.2 15.7V6.2Z"
            fill={fill}
            stroke={stroke}
            strokeWidth={2}
            strokeLinejoin="round"
          />
          <Path
            d="M20.8 6.2C20.8 5.4 20.1 4.8 19.3 4.9C16.6 5.2 14 6.1 12 7.5V19.6C14 18.2 16.6 17.4 19.4 17.2C20.2 17.1 20.8 16.5 20.8 15.7V6.2Z"
            fill={fill}
            stroke={stroke}
            strokeWidth={2}
            strokeLinejoin="round"
          />
        </Svg>
      );
    case 'exam':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" {...DECORATIVE}>
          <Path
            d="M7.2 4.5H16.8V10.2C16.8 12.95 14.65 15.1 12 15.1C9.35 15.1 7.2 12.95 7.2 10.2V4.5Z"
            fill={fill}
            stroke={stroke}
            strokeWidth={2}
            strokeLinejoin="round"
          />
          <Path
            d="M7.2 6.2H4.7C4.7 9 5.5 10.8 7.4 11.2M16.8 6.2H19.3C19.3 9 18.5 10.8 16.6 11.2"
            stroke={stroke}
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <Path
            d="M12 15.1V19.4M8.4 19.6H15.6"
            stroke={stroke}
            strokeWidth={2.1}
            strokeLinecap="round"
          />
        </Svg>
      );
    case 'profile':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" {...DECORATIVE}>
          <Circle cx={12} cy={8.2} r={3.8} fill={fill} stroke={stroke} strokeWidth={2.1} />
          <Path
            d="M5.2 20.2C5.2 16.8 8.2 14.5 12 14.5C15.8 14.5 18.8 16.8 18.8 20.2"
            fill={fill}
            stroke={stroke}
            strokeWidth={2.1}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </Svg>
      );
  }
}
