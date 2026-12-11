import { StyleSheet, View } from 'react-native';

import { colors, spacing } from '@/theme/tokens';

import { Skeleton } from './ui/feedback';
import { AppText } from './ui/text';

/** Estado de bootstrap enquanto a sessão é restaurada (skeleton, não spinner). */
export function BootScreen() {
  return (
    <View style={styles.container}>
      <View style={styles.brand}>
        <AppText variant="title">Gastô</AppText>
        <AppText variant="caption" color="inkSecondary">
          Preparando seu mês
        </AppText>
      </View>
      <View style={styles.skeleton}>
        <Skeleton width={220} height={40} rounded={10} />
        <Skeleton width={160} height={14} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.paper,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xxl,
  },
  brand: {
    alignItems: 'center',
    gap: spacing.xs,
  },
  skeleton: {
    alignItems: 'center',
    gap: spacing.md,
  },
});
