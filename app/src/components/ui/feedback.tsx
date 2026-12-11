import { StyleSheet, View, type ViewProps } from 'react-native';

import { colors, radius, spacing } from '@/theme/tokens';

import { Button } from './button';
import { Icon, type IconName } from './icon';
import { AppText } from './text';

/** Bloco neutro de carregamento — sem shimmer decorativo. */
export function Skeleton({
  width = '100%',
  height = 12,
  rounded = 6,
  style,
}: {
  width?: number | `${number}%`;
  height?: number;
  rounded?: number;
  style?: ViewProps['style'];
}) {
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[styles.skeleton, { width, height, borderRadius: rounded }, style]}
    />
  );
}

export function SkeletonList({ rows = 5 }: { rows?: number }) {
  return (
    <View style={styles.skeletonList} accessibilityLabel="Carregando">
      {Array.from({ length: rows }).map((_, index) => (
        <View key={index} style={styles.skeletonRow}>
          <Skeleton width="55%" height={14} />
          <Skeleton width="22%" height={14} />
        </View>
      ))}
    </View>
  );
}

export function SkeletonChart({ bars = 5 }: { bars?: number }) {
  return (
    <View style={styles.skeletonChart} accessibilityLabel="Carregando gráfico">
      {Array.from({ length: bars }).map((_, index) => (
        <View key={index} style={styles.skeletonBarRow}>
          <Skeleton width={72} height={12} />
          <Skeleton width="100%" height={8} rounded={4} />
        </View>
      ))}
    </View>
  );
}

interface StateProps {
  title: string;
  description?: string;
  icon?: IconName;
  actionLabel?: string;
  onAction?: () => void;
}

export function EmptyState({ title, description, icon = 'inbox', actionLabel, onAction }: StateProps) {
  return (
    <View style={styles.state} accessibilityRole="summary">
      <Icon name={icon} size={28} color={colors.inkMuted} />
      <AppText variant="bodyMedium" style={styles.stateTitle}>
        {title}
      </AppText>
      {description ? (
        <AppText variant="caption" color="inkSecondary" style={styles.stateText}>
          {description}
        </AppText>
      ) : null}
      {actionLabel && onAction ? (
        <Button title={actionLabel} onPress={onAction} variant="secondary" fullWidth={false} />
      ) : null}
    </View>
  );
}

export function ErrorState({
  message,
  onRetry,
  title = 'Não foi possível carregar',
}: {
  message?: string;
  onRetry?: () => void;
  title?: string;
}) {
  return (
    <View style={styles.state} accessibilityRole="alert" accessibilityLiveRegion="polite">
      <Icon name="alert-triangle" size={28} color={colors.danger} />
      <AppText variant="bodyMedium" style={styles.stateTitle}>
        {title}
      </AppText>
      {message ? (
        <AppText variant="caption" color="inkSecondary" style={styles.stateText}>
          {message}
        </AppText>
      ) : null}
      {onRetry ? <Button title="Tentar de novo" onPress={onRetry} variant="secondary" fullWidth={false} /> : null}
    </View>
  );
}

export function PermissionState({ title, description, actionLabel, onAction }: StateProps) {
  return (
    <View style={styles.state} accessibilityRole="summary">
      <Icon name="lock" size={28} color={colors.inkMuted} />
      <AppText variant="bodyMedium" style={styles.stateTitle}>
        {title}
      </AppText>
      {description ? (
        <AppText variant="caption" color="inkSecondary" style={styles.stateText}>
          {description}
        </AppText>
      ) : null}
      {actionLabel && onAction ? (
        <Button title={actionLabel} onPress={onAction} variant="secondary" fullWidth={false} />
      ) : null}
    </View>
  );
}

export type AlertVariant = 'info' | 'success' | 'warn' | 'danger';

const ALERT_STYLE: Record<AlertVariant, { bg: string; fg: string; icon: IconName }> = {
  info: { bg: colors.surfaceAlt, fg: colors.inkSecondary, icon: 'info' },
  success: { bg: colors.accentSoft, fg: colors.accentInk, icon: 'check-circle' },
  warn: { bg: colors.warnSoft, fg: colors.warn, icon: 'alert-circle' },
  danger: { bg: colors.dangerSoft, fg: colors.danger, icon: 'alert-octagon' },
};

/** Aviso com texto + ícone + cor (cor nunca é o único sinal). */
export function InlineAlert({
  variant,
  title,
  description,
}: {
  variant: AlertVariant;
  title: string;
  description?: string;
}) {
  const style = ALERT_STYLE[variant];
  const live = variant === 'warn' || variant === 'danger' ? 'polite' : 'none';
  return (
    <View
      style={[styles.alert, { backgroundColor: style.bg }]}
      accessibilityRole="alert"
      accessibilityLiveRegion={live}>
      <Icon name={style.icon} size={18} color={style.fg} />
      <View style={styles.alertText}>
        <AppText variant="label" style={{ color: style.fg }}>
          {title}
        </AppText>
        {description ? (
          <AppText variant="caption" style={{ color: style.fg }}>
            {description}
          </AppText>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  skeleton: {
    backgroundColor: colors.surfaceSunken,
  },
  skeletonList: {
    gap: spacing.md,
  },
  skeletonRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 24,
  },
  skeletonChart: {
    gap: spacing.lg,
  },
  skeletonBarRow: {
    gap: spacing.sm,
  },
  state: {
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.xxl,
    paddingHorizontal: spacing.lg,
  },
  stateTitle: {
    textAlign: 'center',
  },
  stateText: {
    textAlign: 'center',
    maxWidth: 320,
  },
  alert: {
    flexDirection: 'row',
    gap: spacing.sm,
    alignItems: 'flex-start',
    padding: spacing.md,
    borderRadius: radius.chip,
  },
  alertText: {
    flex: 1,
    gap: spacing.xxs,
  },
});
