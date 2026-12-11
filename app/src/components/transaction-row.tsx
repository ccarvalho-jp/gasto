import { memo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import type { Transacao } from '@/api/types';
import { formatCentavos, formatDate } from '@/lib/format';
import { colors, spacing, tabular } from '@/theme/tokens';

import { Icon } from './ui/icon';
import { AppText } from './ui/text';

export interface TransactionRowProps {
  transacao: Transacao;
  onPress?: (transacao: Transacao) => void;
}

export const TransactionRow = memo(function TransactionRow({ transacao, onPress }: TransactionRowProps) {
  const entrada = transacao.tipo === 'entrada';
  const categoria = transacao.categoria?.nome ?? 'Sem categoria';

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${transacao.descricao}, ${entrada ? 'entrada' : 'saída'} de ${formatCentavos(
        transacao.valor_centavos,
      )}, ${categoria}, ${formatDate(transacao.data)}${transacao.ignorada ? ', ignorada' : ''}`}
      onPress={() => onPress?.(transacao)}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
      <View style={styles.main}>
        <AppText variant="bodyMedium" numberOfLines={1}>
          {transacao.descricao}
        </AppText>
        <View style={styles.meta}>
          <AppText variant="caption" color="inkMuted" numberOfLines={1} style={styles.metaText}>
            {categoria}
          </AppText>
          <AppText variant="caption" color="inkMuted">
            ·
          </AppText>
          <AppText variant="caption" color="inkMuted" style={tabular}>
            {formatDate(transacao.data)}
          </AppText>
          {transacao.ignorada ? (
            <>
              <AppText variant="caption" color="inkMuted">
                ·
              </AppText>
              <AppText variant="caption" color="inkMuted">
                ignorada
              </AppText>
            </>
          ) : null}
        </View>
      </View>
      <View style={styles.amount}>
        <AppText variant="bodyMedium" color={entrada ? 'accent' : 'ink'} style={tabular}>
          {entrada ? '+' : '−'} {formatCentavos(transacao.valor_centavos)}
        </AppText>
        {(transacao.categoria_origem === 'usuario' || transacao.ignorada) && (
          <View style={styles.flag}>
            {transacao.categoria_origem === 'usuario' ? (
              <Icon name="edit-2" size={12} color={colors.inkMuted} />
            ) : null}
            {transacao.ignorada ? <Icon name="eye-off" size={12} color={colors.inkMuted} /> : null}
          </View>
        )}
      </View>
    </Pressable>
  );
});

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: 56,
    paddingVertical: spacing.sm,
  },
  pressed: {
    opacity: 0.7,
  },
  main: {
    flex: 1,
    gap: spacing.xxs,
  },
  meta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  metaText: {
    flexShrink: 1,
  },
  amount: {
    alignItems: 'flex-end',
    gap: spacing.xxs,
  },
  flag: {
    flexDirection: 'row',
    gap: spacing.xs,
  },
});
