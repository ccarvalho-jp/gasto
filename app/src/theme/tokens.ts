import { Platform, type TextStyle } from 'react-native';

/**
 * Tokens do Gastô — direção "Cozinha de casa" (vibe milky moo):
 * creme/marfim, pêssego e menta, formas bem redondas, sombra macia,
 * tipografia quente (Fraunces + Nunito Sans). Grid de 4px.
 */
export const colors = {
  paper: '#FBF6EF',
  surface: '#FFFDF9',
  surfaceAlt: '#F4EDE3',
  surfaceSunken: '#EDE3D6',

  ink: '#2B2622',
  inkSecondary: '#6B615A',
  inkMuted: '#8A7F76',

  hairline: 'rgba(43, 38, 34, 0.08)',
  hairlineStrong: 'rgba(43, 38, 34, 0.16)',

  // Ação primária: pêssego com tinta escura (contraste alto e fofo).
  accent: '#EFB4A0',
  accentPressed: '#E7A48D',
  accentSoft: '#FBE7DE',
  accentInk: '#B4573F',
  onAccent: '#2B2622',

  // Apoio/positivo
  mint: '#8FC7B3',
  mintSoft: '#E4F1EB',

  warn: '#B7791F',
  warnSoft: '#F7E9CE',

  danger: '#B4453A',
  dangerSoft: '#F6DFDB',

  overlay: 'rgba(43, 38, 34, 0.45)',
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
  // Direção Gastô
  card: 24,
  input: 16,
  chip: 12,
  pill: 999,
} as const;

export const size = {
  touch: 44,
  icon: 18,
  iconLarge: 22,
  hairline: 1,
} as const;

const mono = Platform.select({ ios: 'ui-monospace', android: 'monospace', default: 'monospace' });

/** Famílias carregadas em `_layout.tsx` via expo-font. */
export const fonts = {
  display: 'Fraunces_600SemiBold',
  displayBold: 'Fraunces_700Bold',
  body: 'NunitoSans_400Regular',
  bodyMedium: 'NunitoSans_600SemiBold',
  label: 'NunitoSans_600SemiBold',
} as const;

/** Números sempre tabulares e alinhados. */
export const tabular: TextStyle = { fontVariant: ['tabular-nums'] };

export const type = {
  display: { fontFamily: fonts.display, fontSize: 38, lineHeight: 44, ...tabular } as TextStyle,
  money: { fontFamily: fonts.displayBold, fontSize: 44, lineHeight: 50, ...tabular } as TextStyle,
  title: { fontFamily: fonts.display, fontSize: 24, lineHeight: 30 } as TextStyle,
  heading: { fontFamily: fonts.bodyMedium, fontSize: 17, lineHeight: 24 } as TextStyle,
  body: { fontFamily: fonts.body, fontSize: 16, lineHeight: 24 } as TextStyle,
  bodyMedium: { fontFamily: fonts.bodyMedium, fontSize: 16, lineHeight: 24 } as TextStyle,
  label: { fontFamily: fonts.label, fontSize: 15, lineHeight: 20 } as TextStyle,
  caption: { fontFamily: fonts.body, fontSize: 13, lineHeight: 18 } as TextStyle,
  micro: { fontFamily: fonts.label, fontSize: 12, lineHeight: 16 } as TextStyle,
  mono: { fontSize: 13, lineHeight: 18, fontFamily: mono, ...tabular } as TextStyle,
} as const;

export const elevation = {
  card: {
    shadowColor: '#2B2622',
    shadowOpacity: 0.1,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 8 },
    elevation: 3,
  },
  soft: {
    shadowColor: '#2B2622',
    shadowOpacity: 0.06,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 1,
  },
} as const;