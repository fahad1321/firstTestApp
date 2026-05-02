/**
 * components/admin/tokens.ts
 *
 * Admin panel design tokens — single source of truth.
 * Import T from here instead of redefining colours inline in every admin screen.
 */

export const T = {
  bg:          '#F7F8FA',
  surface:     '#FFFFFF',
  border:      '#EAECF0',
  borderLight: '#F2F4F7',
  text:        '#101828',
  textSub:     '#475467',
  textMuted:   '#98A2B3',
  primary:     '#2563EB',
  primaryBg:   '#EFF6FF',
  green:       '#12B76A',
  greenBg:     '#ECFDF3',
  amber:       '#F79009',
  amberBg:     '#FFFAEB',
  red:         '#F04438',
  redBg:       '#FEF3F2',
  purple:      '#7C3AED',
  purpleBg:    '#F5F3FF',
  cyan:        '#0891B2',
  cyanBg:      '#ECFEFF',
} as const;

/** Avatar colour cycle — used by AdminAvatar */
export const AVATAR_COLORS = [
  T.primary, T.green, T.purple, T.amber, T.red, T.cyan,
] as const;
