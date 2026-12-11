import { StyleSheet, View } from 'react-native';

import { colors, spacing, tabular } from '@/theme/tokens';
import { formatCentavos, formatPercent } from '@/lib/format';

import { AppText } from './text';

import type { AlertaNivel } from '@/api/types';

const ALERTA_COLOR: Record<AlertaNivel, string> = {
  ok: colors.accent,
  atencao: colors.warn,
  estourado: colors.danger,
};

export interface ProgressBarProps {
  /** Percentual inteiro (pode passar de 100). */
  percent: number;
  alerta?: AlertaNivel;
  showMarks?: boolean;
  height?: number;
  accessibilityLabel: string;
}

/**
 * Barra de orçamento como termômetro: trilho neutro, preenchimento no acento,
 * âmbar/vermelho só com significado, e marcas em 80% e 100%.
 */
export function ProgressBar({
  percent,
  alerta = 'ok',
  showMarks = true,
  height = 10,
  accessibilityLabel,
}: ProgressBarProps) {
  const clamped = Math.max(0, Math.min(100, percent));
  const over = percent > 100;
  return (
    <View
      accessibilityRole="progressbar"
      accessibilityLabel={accessibilityLabel}
      accessibilityValue={{ min: 0, max: 100, now: Math.round(clamped) }}
      style={[styles.track, { height, borderRadius: height / 2 }]}>
      <View
        style={[
          styles.fill,
          {
            width: `${clamped}%`,
            backgroundColor: ALERTA_COLOR[alerta],
            borderRadius: height / 2,
          },
        ]}
      />
      {showMarks ? (
        <>
          <View style={[styles.mark, { left: '80%' }]} />
          <View style={[styles.mark, styles.markStrong, { left: '100%' }]} />
        </>
      ) : null}
      {over ? <View style={[styles.mark, styles.overflow, { left: '100%' }]} /> : null}
    </View>
  );
}

export interface CategoryBarItem {
  id: number;
  nome: string;
  gasto_centavos: number;
  percentual: number;
}

/** Gasto por categoria em barras horizontais (uma série, um acento). */
export function CategoryBars({ items }: { items: CategoryBarItem[] }) {
  const max = Math.max(1, ...items.map((i) => i.percentual));
  return (
    <View style={styles.bars} accessibilityRole="list">
      {items.map((item) => {
        const width = Math.max(2, Math.round((item.percentual / max) * 100));
        return (
          <View key={item.id} style={styles.barRow} accessibilityRole="summary">
            <View style={styles.barHeader}>
              <AppText variant="label" numberOfLines={1} style={styles.barLabel}>
                {item.nome}
              </AppText>
              <AppText variant="label" color="inkSecondary" style={tabular}>
                {formatCentavos(item.gasto_centavos)}
              </AppText>
            </View>
            <View style={styles.barTrack}>
              <View style={[styles.barFill, { width: `${width}%` }]} />
            </View>
            <AppText variant="micro" color="inkMuted" style={tabular}>
              {formatPercent(item.percentual)} do gasto
            </AppText>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    backgroundColor: colors.surfaceSunken,
    overflow: 'hidden',
    justifyContent: 'center',
  },
  fill: {
    height: '100%',
  },
  mark: {
    position: 'absolute',
    top: -2,
    bottom: -2,
    width: StyleSheet.hairlineWidth,
    backgroundColor: colors.hairlineStrong,
  },
  markStrong: {
    backgroundColor: colors.inkMuted,
  },
  overflow: {
    width: 2,
    backgroundColor: colors.danger,
  },
  bars: {
    gap: spacing.lg,
  },
  barRow: {
    gap: spacing.sm,
  },
  barHeader: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  barLabel: {
    flex: 1,
  },
  barTrack: {
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.surfaceSunken,
    overflow: 'hidden',
  },
  barFill: {
    height: '100%',
    borderRadius: 4,
    backgroundColor: colors.accent,
  },
});
