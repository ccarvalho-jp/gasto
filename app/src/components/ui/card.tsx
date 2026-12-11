import type { ReactNode } from 'react';
import { StyleSheet, View, type ViewProps } from 'react-native';

import { colors, elevation, radius, spacing } from '@/theme/tokens';

import { AppText } from './text';

export interface CardProps extends ViewProps {
  /** `sunken` para blocos de apoio; `plain` sem sombra. */
  tone?: 'default' | 'sunken';
}

export function Card({ tone = 'default', style, children, ...rest }: CardProps) {
  return (
    <View
      style={[styles.card, tone === 'sunken' && styles.sunken, tone === 'default' && elevation.card, style]}
      {...rest}>
      {children}
    </View>
  );
}

export interface SectionProps extends ViewProps {
  title?: string;
  subtitle?: string;
  action?: ReactNode;
}

/** Agrupa conteúdo com um título em sentence case. */
export function Section({ title, subtitle, action, style, children, ...rest }: SectionProps) {
  return (
    <View style={[styles.section, style]} {...rest}>
      {(title || action) && (
        <View style={styles.sectionHeader}>
          <View style={styles.sectionHeaderText}>
            {title ? <AppText variant="heading">{title}</AppText> : null}
            {subtitle ? (
              <AppText variant="caption" color="inkSecondary">
                {subtitle}
              </AppText>
            ) : null}
          </View>
          {action}
        </View>
      )}
      {children}
    </View>
  );
}

export function Divider({ style, ...rest }: ViewProps) {
  return <View style={[styles.divider, style]} {...rest} />;
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.card,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.hairline,
    padding: spacing.lg,
  },
  sunken: {
    backgroundColor: colors.surfaceAlt,
  },
  section: {
    gap: spacing.md,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  sectionHeaderText: {
    flex: 1,
    gap: spacing.xxs,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.hairline,
  },
});
