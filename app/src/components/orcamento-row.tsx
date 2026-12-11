import { Pressable, StyleSheet, View } from 'react-native';

import type { Orcamento } from '@/api/types';
import { formatCentavos, formatPercent } from '@/lib/format';
import { colors, spacing, tabular } from '@/theme/tokens';

import { ProgressBar } from './ui/charts';
import { Icon, type IconName } from './ui/icon';
import { AppText } from './ui/text';

const ALERTA_META: Record<Orcamento['alerta'], { icon: IconName; color: 'accentInk' | 'warn' | 'danger'; label: string }> = {
  ok: { icon: 'check-circle', color: 'accentInk', label: 'Dentro do limite' },
  atencao: { icon: 'alert-circle', color: 'warn', label: 'Atenção: passou de 80%' },
  estourado: { icon: 'alert-octagon', color: 'danger', label: 'Estourado' },
};

export function OrcamentoRow({
  orcamento,
  onPress,
}: {
  orcamento: Orcamento;
  onPress?: () => void;
}) {
  const titulo = orcamento.escopo === 'geral' ? 'Orçamento geral' : orcamento.categoria_nome ?? 'Categoria';
  const meta = ALERTA_META[orcamento.alerta];

  return (
    <Pressable
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityLabel={`${titulo}, ${formatPercent(orcamento.percentual)} do limite, ${meta.label}`}
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && onPress ? styles.pressed : null]}>
      <View style={styles.header}>
        <AppText variant="bodyMedium" numberOfLines={1} style={styles.title}>
          {titulo}
        </AppText>
        <View style={styles.alert}>
          <Icon name={meta.icon} size={16} color={colors[meta.color]} />
          <AppText variant="label" color={meta.color} style={tabular}>
            {formatPercent(orcamento.percentual)}
          </AppText>
        </View>
      </View>
      <ProgressBar
        percent={orcamento.percentual}
        alerta={orcamento.alerta}
        accessibilityLabel={`${titulo}: ${formatPercent(orcamento.percentual)} do limite`}
      />
      <View style={styles.footer}>
        <AppText variant="caption" color="inkSecondary" style={tabular}>
          {formatCentavos(orcamento.gasto_centavos)} de {formatCentavos(orcamento.limite_centavos)}
        </AppText>
        <AppText variant="caption" color={meta.color}>
          {meta.label}
        </AppText>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    gap: spacing.sm,
  },
  pressed: {
    opacity: 0.7,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  title: {
    flex: 1,
  },
  alert: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
});
