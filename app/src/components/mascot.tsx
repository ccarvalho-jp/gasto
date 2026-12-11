import { View } from 'react-native';

import { colors } from '@/theme/tokens';

export type Mood = 'happy' | 'thoughtful' | 'worried';

/**
 * Mascote do Gastô — a "moedinha/pratinho" sorridente.
 * Expressões: feliz (folga), pensativo (~80% do orçamento), preocupado (estourou).
 */
export function Mascot({ size = 120, mood = 'happy' }: { size?: number; mood?: Mood }) {
  const k = size / 120;
  const eye = Math.max(4, 14 * k);
  const mouthW = 52 * k;
  const mouthH = 26 * k;
  const stroke = Math.max(2, 4.5 * k);
  const blushW = size * 0.13;
  const blushH = size * 0.085;

  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: colors.surface,
        borderWidth: Math.max(1, 2 * k),
        borderColor: colors.border,
        alignItems: 'center',
        justifyContent: 'center',
        shadowColor: colors.ink,
        shadowOpacity: 0.08,
        shadowRadius: 16 * k,
        shadowOffset: { width: 0, height: 8 * k },
        elevation: 2,
      }}>
      <View style={{ flexDirection: 'row', gap: 30 * k, marginBottom: 12 * k }}>
        <View style={{ width: eye, height: eye, borderRadius: eye / 2, backgroundColor: colors.ink }} />
        <View style={{ width: eye, height: eye, borderRadius: eye / 2, backgroundColor: colors.ink }} />
      </View>

      {mood === 'happy' ? (
        <View
          style={{
            width: mouthW,
            height: mouthH,
            borderBottomLeftRadius: mouthH,
            borderBottomRightRadius: mouthH,
            borderWidth: stroke,
            borderTopWidth: 0,
            borderColor: colors.ink,
          }}
        />
      ) : mood === 'thoughtful' ? (
        <View
          style={{
            width: mouthW * 0.5,
            height: stroke,
            borderRadius: stroke,
            backgroundColor: colors.ink,
            marginTop: mouthH * 0.35,
          }}
        />
      ) : (
        <View
          style={{
            width: mouthW,
            height: mouthH,
            borderTopLeftRadius: mouthH,
            borderTopRightRadius: mouthH,
            borderWidth: stroke,
            borderBottomWidth: 0,
            borderColor: colors.ink,
          }}
        />
      )}

      {/* Bochechas: nos cantos, longe do sorriso */}
      <View
        style={{
          position: 'absolute',
          top: size * 0.47,
          left: size * 0.11,
          width: blushW,
          height: blushH,
          borderRadius: blushH / 2,
          backgroundColor: colors.accent,
          opacity: 0.6,
        }}
      />
      <View
        style={{
          position: 'absolute',
          top: size * 0.47,
          right: size * 0.11,
          width: blushW,
          height: blushH,
          borderRadius: blushH / 2,
          backgroundColor: colors.accent,
          opacity: 0.6,
        }}
      />
    </View>
  );
}