import { Feather } from '@expo/vector-icons';
import type { ColorValue } from 'react-native';

import { colors, size as sizes } from '@/theme/tokens';

export type IconName = keyof typeof Feather.glyphMap;

export interface IconProps {
  name: IconName;
  size?: number;
  color?: ColorValue;
  accessibilityLabel?: string;
}

/** Um único conjunto de ícones (Feather), um tamanho e uma cor de texto. */
export function Icon({ name, size = sizes.icon, color = colors.inkSecondary, accessibilityLabel }: IconProps) {
  return (
    <Feather
      name={name}
      size={size}
      color={color as string}
      accessibilityLabel={accessibilityLabel}
    />
  );
}
