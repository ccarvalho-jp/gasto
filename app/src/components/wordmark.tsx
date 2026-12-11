import { View } from 'react-native';

import { colors, fonts, spacing } from '@/theme/tokens';

import { Mascot } from './mascot';
import { AppText } from './ui/text';

/** Marca do Gastô: mascote + wordmark "gastô" (o circunflexo é o telhadinho). */
export function Wordmark({ size = 30, color = colors.ink }: { size?: number; color?: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
      <Mascot size={size * 1.15} mood="happy" />
      <AppText style={{ fontFamily: fonts.display, fontSize: size, lineHeight: size * 1.15, color, letterSpacing: -0.5 }}>
        gastô
      </AppText>
    </View>
  );
}