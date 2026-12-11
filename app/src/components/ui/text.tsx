import { Text, type TextProps } from 'react-native';

import { colors, type as typeTokens } from '@/theme/tokens';

export type TextVariant = keyof typeof typeTokens;

export type TextColor =
  | 'ink'
  | 'inkSecondary'
  | 'inkMuted'
  | 'accent'
  | 'accentInk'
  | 'warn'
  | 'danger'
  | 'onAccent';

export interface AppTextProps extends TextProps {
  variant?: TextVariant;
  color?: TextColor;
}

/** Texto do Gastô: variantes da escala tipográfica + papéis de cor. */
export function AppText({ variant = 'body', color = 'ink', style, ...rest }: AppTextProps) {
  return <Text style={[{ color: colors[color] }, typeTokens[variant], style]} {...rest} />;
}
