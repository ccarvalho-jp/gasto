import { Platform, type TextStyle } from 'react-native';

/**
 * Tokens do Gastô — "Cozinha de casa" (cozy fintech).
 * Creme quente + terracota (ação) + menta (apoio). Formas arredondadas,
 * sombra suave, tipografia Outfit (títulos) + Inter (texto).
 */
export const colors = {
  paper: '#FAF7F2',
  surface: '#FFFFFF',
  surfaceAlt: '#F3EEE5',
  surfaceSunken: '#ECE4D7',

  ink: '#1F2421',
  inkSecondary: '#5F6656',
  inkMuted: '#70766A',

  hairline: 'rgba(31, 36, 33, 0.08)',
  hairlineStrong: 'rgba(31, 36, 33, 0.16)',
  border: '#EBE5DC',

  // Ação primária: terracota profunda com texto creme (contraste AA).
  accent: '#C4553C',
  accentPressed: '#A8472F',
  accentSoft: '#F7E3DB',
  accentInk: '#A24A33',
  onAccent: '#FFF8F3',

  // Apoio/positivo
  mint: '#8FC7B3',
  mintSoft: '#D8E8E2',

  warn: '#B7791F',
  warnSoft: '#F7E9CE',

  danger: '#C24B3A',
  dangerSoft: '#F6DDD7',

  overlay: 'rgba(31, 36, 33, 0.45)',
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
const isWeb = Platform.OS === 'web';

/**
 * No web as famílias vêm do Google Fonts (<link> em runtime).
 * No nativo, das fontes empacotadas via expo-font (_layout.tsx).
 */
export const fonts = {
  display: isWeb ? 'Outfit' : 'Outfit_700Bold',
  displayBold: isWeb ? 'Outfit' : 'Outfit_700Bold',
  body: isWeb ? 'Inter' : 'Inter_400Regular',
  bodyMedium: isWeb ? 'Inter' : 'Inter_600SemiBold',
  label: isWeb ? 'Inter' : 'Inter_600SemiBold',
} as const;

/** Números sempre tabulares e alinhados. */
export const tabular: TextStyle = { fontVariant: ['tabular-nums'] };

/** No web o peso precisa ser explícito (família única do Google Fonts). */
const w = (weight: TextStyle['fontWeight']): TextStyle => (isWeb ? { fontWeight: weight } : {});

export const type = {
  display: { fontFamily: fonts.display, fontSize: 38, lineHeight: 42, ...w('700'), ...tabular } as TextStyle,
  money: { fontFamily: fonts.displayBold, fontSize: 44, lineHeight: 48, ...w('700'), ...tabular } as TextStyle,
  title: { fontFamily: fonts.display, fontSize: 24, lineHeight: 30, ...w('600') } as TextStyle,
  heading: { fontFamily: fonts.bodyMedium, fontSize: 17, lineHeight: 24, ...w('600') } as TextStyle,
  body: { fontFamily: fonts.body, fontSize: 16, lineHeight: 24, ...w('400') } as TextStyle,
  bodyMedium: { fontFamily: fonts.bodyMedium, fontSize: 16, lineHeight: 24, ...w('600') } as TextStyle,
  label: { fontFamily: fonts.label, fontSize: 15, lineHeight: 20, ...w('600') } as TextStyle,
  caption: { fontFamily: fonts.body, fontSize: 13, lineHeight: 18, ...w('400') } as TextStyle,
  micro: { fontFamily: fonts.label, fontSize: 12, lineHeight: 16, ...w('500') } as TextStyle,
  mono: { fontSize: 13, lineHeight: 18, fontFamily: mono, ...tabular } as TextStyle,
} as const;

export const elevation = {
  card: {
    shadowColor: '#1F2421',
    shadowOpacity: 0.06,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 12 },
    elevation: 3,
  },
  soft: {
    shadowColor: '#1F2421',
    shadowOpacity: 0.05,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 1,
  },
} as const;