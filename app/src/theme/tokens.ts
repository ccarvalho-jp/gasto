import { Platform, type TextStyle } from 'react-native';

/**
 * Tokens de design do Gastô — direção: papel neutro + tinta escura,
 * um acento sóbrio (verde-petróleo) para "tudo certo", âmbar/vermelho
 * apenas com significado (80%/100%, erro). Grid de 4px.
 */
export const colors = {
  paper: '#F5F4F1',
  surface: '#FFFFFF',
  surfaceAlt: '#EFEEE9',
  surfaceSunken: '#E9E8E2',

  ink: '#1B1D1A',
  inkSecondary: '#54574F',
  inkMuted: '#6F726B',

  hairline: 'rgba(27, 29, 26, 0.10)',
  hairlineStrong: 'rgba(27, 29, 26, 0.18)',

  accent: '#0E6B5C',
  accentPressed: '#0A5449',
  accentSoft: '#DDEAE6',
  accentInk: '#0A5449',
  onAccent: '#FFFFFF',

  warn: '#8A5200',
  warnSoft: '#F4E7D2',

  danger: '#A3231B',
  dangerSoft: '#F3DEDC',

  overlay: 'rgba(27, 29, 26, 0.45)',
} as const;

export type ColorToken = keyof typeof colors;

export const spacing = {
  xxs: 2,
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
  huge: 40,
} as const;

export const radius = {
  sm: 8,
  md: 12,
  lg: 16,
  sheet: 20,
} as const;

export const size = {
  touch: 44,
  icon: 18,
  iconLarge: 22,
  hairline: 1,
} as const;

const mono = Platform.select({ ios: 'ui-monospace', android: 'monospace', default: 'monospace' });

/** Números sempre tabulares e alinhados. */
export const tabular: TextStyle = { fontVariant: ['tabular-nums'] };

export const type = {
  display: { fontSize: 38, lineHeight: 44, fontWeight: '600', ...tabular } as TextStyle,
  money: { fontSize: 32, lineHeight: 38, fontWeight: '600', ...tabular } as TextStyle,
  title: { fontSize: 22, lineHeight: 28, fontWeight: '600' } as TextStyle,
  heading: { fontSize: 17, lineHeight: 24, fontWeight: '600' } as TextStyle,
  body: { fontSize: 16, lineHeight: 24, fontWeight: '400' } as TextStyle,
  bodyMedium: { fontSize: 16, lineHeight: 24, fontWeight: '500' } as TextStyle,
  label: { fontSize: 15, lineHeight: 20, fontWeight: '500' } as TextStyle,
  caption: { fontSize: 13, lineHeight: 18, fontWeight: '400' } as TextStyle,
  micro: { fontSize: 12, lineHeight: 16, fontWeight: '500' } as TextStyle,
  mono: { fontSize: 13, lineHeight: 18, fontFamily: mono, fontWeight: '400', ...tabular } as TextStyle,
} as const;

export const elevation = {
  card: {
    shadowColor: '#1B1D1A',
    shadowOpacity: 0.05,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 1,
  },
} as const;
