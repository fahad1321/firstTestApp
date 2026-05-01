import { Platform } from 'react-native';

import { useColorScheme } from 'react-native';

// ── Per-scheme surface tokens ──────────────────────────────────────────────────
export const ThemeColors = {
  light: {
    text: '#11181C',
    background: '#fff',
    tint: '#0a7ea4',
    icon: '#687076',
    tabIconDefault: '#687076',
    tabIconSelected: '#0a7ea4',
  },
  dark: {
    text: '#ECEDEE',
    background: '#151718',
    tint: '#fff',
    icon: '#9BA1A6',
    tabIconDefault: '#9BA1A6',
    tabIconSelected: '#fff',
  },
};

// ── Full design-system theme (light + dark variants) ──────────────────────────
export interface AppTheme {
  bg:          string;
  bgCard:      string;
  bgInput:     string;
  bgOverlay:   string;
  text:        string;
  textSub:     string;
  textLight:   string;
  textInverse: string;
  border:      string;
  borderLight: string;
  statusBar:   'light-content' | 'dark-content';
  isDark:      boolean;
}

const LIGHT_THEME: AppTheme = {
  bg:          '#F8FAFC',
  bgCard:      '#FFFFFF',
  bgInput:     '#F8FAFC',
  bgOverlay:   'rgba(15,23,42,0.6)',
  text:        '#0F172A',
  textSub:     '#64748B',
  textLight:   '#94A3B8',
  textInverse: '#FFFFFF',
  border:      '#E2E8F0',
  borderLight: '#F1F5F9',
  statusBar:   'dark-content',
  isDark:      false,
};

const DARK_THEME: AppTheme = {
  bg:          '#0F172A',
  bgCard:      '#1E293B',
  bgInput:     '#1E293B',
  bgOverlay:   'rgba(0,0,0,0.75)',
  text:        '#F1F5F9',
  textSub:     '#94A3B8',
  textLight:   '#64748B',
  textInverse: '#0F172A',
  border:      '#334155',
  borderLight: '#1E293B',
  statusBar:   'light-content',
  isDark:      true,
};

/** Drop-in hook — returns the full theme for the current OS colour scheme. */
export function useTheme(): AppTheme {
  const scheme = useColorScheme();
  return scheme === 'dark' ? DARK_THEME : LIGHT_THEME;
}

// ── Font stacks ─────────────────────────────────────────────────────────────────────
export const Fonts = Platform.select({
  ios: {
    sans: 'system-ui',
    serif: 'ui-serif',
    rounded: 'ui-rounded',
    mono: 'ui-monospace',
  },
  default: {
    sans: 'normal',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
  },
  web: {
    sans: "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
    serif: "Georgia, 'Times New Roman', serif",
    rounded: "'SF Pro Rounded', 'Hiragino Maru Gothic ProN', Meiryo, 'MS PGothic', sans-serif",
    mono: "SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', 'Courier New', monospace",
  },
});

// ── Design-system tokens ───────────────────────────────────────────────────────────
export const Colors = {
  // Brand
  primary: '#0A84FF',
  primaryLight: '#E6F4FE',
  primaryDark: '#0060CC',
  primaryGhost: 'rgba(10,132,255,0.08)',

  secondary: '#10B981',
  secondaryLight: '#D1FAE5',
  secondaryDark: '#059669',

  accent: '#8B5CF6',
  accentLight: '#EDE9FE',

  gold: '#F59E0B',
  goldLight: '#FEF3C7',

  danger: '#EF4444',
  dangerLight: '#FEE2E2',
  warning: '#F59E0B',
  warningLight: '#FEF3C7',

  // Backgrounds
  bg: '#F8FAFC',
  bgCard: '#FFFFFF',
  bgDark: '#0F172A',
  bgDarkCard: '#1E293B',
  bgOverlay: 'rgba(15,23,42,0.6)',

  // Text
  text: '#0F172A',
  textSub: '#64748B',
  textLight: '#94A3B8',
  textInverse: '#FFFFFF',
  textMuted: '#CBD5E1',

  // Borders
  border: '#E2E8F0',
  borderLight: '#F1F5F9',
  borderFocus: '#0A84FF',

  // Gradients (used as array in LinearGradient)
  gradientPrimary: ['#0A84FF', '#0060CC'] as string[],
  gradientHero: ['#0F172A', '#1E3A5F', '#0A84FF'] as string[],
  gradientCard: ['transparent', 'rgba(15,23,42,0.85)'] as string[],
  gradientSuccess: ['#10B981', '#059669'] as string[],
  gradientGold: ['#F59E0B', '#D97706'] as string[],
  gradientSunset: ['#F59E0B', '#EF4444'] as string[],

  // Tab
  tabActive: '#0A84FF',
  tabInactive: '#94A3B8',

  shadow: 'rgba(15,23,42,0.08)',
  shadowPrimary: 'rgba(10,132,255,0.25)',
};

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
  xxxl: 64,
};

export const Radius = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 28,
  full: 999,
};

export const Typography = {
  xs: { fontSize: 11, lineHeight: 16 },
  sm: { fontSize: 13, lineHeight: 18 },
  base: { fontSize: 15, lineHeight: 22 },
  md: { fontSize: 16, lineHeight: 24 },
  lg: { fontSize: 18, lineHeight: 26 },
  xl: { fontSize: 22, lineHeight: 30 },
  xxl: { fontSize: 28, lineHeight: 36 },
  xxxl: { fontSize: 36, lineHeight: 44 },
  display: { fontSize: 44, lineHeight: 52 },
};

export const Shadow = Platform.select({
  web: {
    xs:      { boxShadow: '0 1px 2px rgba(15,23,42,0.04)' },
    sm:      { boxShadow: '0 2px 6px rgba(15,23,42,0.06)' },
    md:      { boxShadow: '0 4px 12px rgba(15,23,42,0.08)' },
    lg:      { boxShadow: '0 8px 20px rgba(15,23,42,0.10)' },
    xl:      { boxShadow: '0 16px 32px rgba(15,23,42,0.14)' },
    primary: { boxShadow: '0 6px 16px rgba(10,132,255,0.30)' },
  },
  default: {
    xs: {
      shadowColor: '#0F172A',
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.04,
      shadowRadius: 2,
      elevation: 1,
    },
    sm: {
      shadowColor: '#0F172A',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.06,
      shadowRadius: 6,
      elevation: 2,
    },
    md: {
      shadowColor: '#0F172A',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.08,
      shadowRadius: 12,
      elevation: 4,
    },
    lg: {
      shadowColor: '#0F172A',
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 0.10,
      shadowRadius: 20,
      elevation: 8,
    },
    xl: {
      shadowColor: '#0F172A',
      shadowOffset: { width: 0, height: 16 },
      shadowOpacity: 0.14,
      shadowRadius: 32,
      elevation: 14,
    },
    primary: {
      shadowColor: '#0A84FF',
      shadowOffset: { width: 0, height: 6 },
      shadowOpacity: 0.30,
      shadowRadius: 16,
      elevation: 8,
    },
  },
}) as {
  xs: object; sm: object; md: object;
  lg: object; xl: object; primary: object;
};
