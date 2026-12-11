import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { colors, radius, size, spacing } from '@/theme/tokens';
import { monthLabel } from '@/lib/format';

import { Icon, type IconName } from './icon';
import { AppText } from './text';

export interface Option<T> {
  value: T;
  label: string;
  icon?: IconName;
}

export function Chip({
  label,
  selected,
  onPress,
  icon,
}: {
  label: string;
  selected?: boolean;
  onPress?: () => void;
  icon?: IconName;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: !!selected }}
      accessibilityLabel={label}
      hitSlop={6}
      onPress={onPress}
      style={({ pressed }) => [
        styles.chip,
        selected && styles.chipSelected,
        pressed && styles.pressed,
      ]}>
      {icon ? (
        <Icon name={icon} size={16} color={selected ? colors.accentInk : colors.inkSecondary} />
      ) : null}
      <AppText variant="label" color={selected ? 'accentInk' : 'inkSecondary'}>
        {label}
      </AppText>
    </Pressable>
  );
}

export function ChipRow<T extends string | number>({
  options,
  value,
  onChange,
  scroll = false,
}: {
  options: Option<T>[];
  value: T | null;
  onChange: (value: T) => void;
  scroll?: boolean;
}) {
  const content = options.map((option) => (
    <Chip
      key={String(option.value)}
      label={option.label}
      icon={option.icon}
      selected={value === option.value}
      onPress={() => onChange(option.value)}
    />
  ));

  if (scroll) {
    return (
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chipRow}>
        {content}
      </ScrollView>
    );
  }
  return <View style={styles.chipRow}>{content}</View>;
}

export function Segmented<T extends string>({
  options,
  value,
  onChange,
  accessibilityLabel,
}: {
  options: Option<T>[];
  value: T;
  onChange: (value: T) => void;
  accessibilityLabel: string;
}) {
  return (
    <View style={styles.segmented} accessibilityRole="tablist" accessibilityLabel={accessibilityLabel}>
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            accessibilityLabel={option.label}
            onPress={() => onChange(option.value)}
            style={({ pressed }) => [
              styles.segment,
              selected && styles.segmentSelected,
              pressed && styles.pressed,
            ]}>
            <AppText variant="label" color={selected ? 'accentInk' : 'inkSecondary'}>
              {option.label}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
}

export function MonthStepper({
  mes,
  onChange,
}: {
  mes: string;
  onChange: (mes: string) => void;
}) {
  return (
    <View style={styles.stepper}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Mês anterior"
        hitSlop={6}
        onPress={() => onChange(shiftMonth(mes, -1))}
        style={({ pressed }) => [styles.stepperButton, pressed && styles.pressed]}>
        <Icon name="chevron-left" size={size.iconLarge} color={colors.ink} />
      </Pressable>
      <AppText variant="bodyMedium" style={styles.stepperLabel} accessibilityLiveRegion="polite">
        {monthLabel(mes)}
      </AppText>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Próximo mês"
        hitSlop={6}
        onPress={() => onChange(shiftMonth(mes, 1))}
        style={({ pressed }) => [styles.stepperButton, pressed && styles.pressed]}>
        <Icon name="chevron-right" size={size.iconLarge} color={colors.ink} />
      </Pressable>
    </View>
  );
}

function shiftMonth(mes: string, delta: number): string {
  const [y, m] = mes.split('-').map((value) => Number.parseInt(value, 10));
  const base = new Date(y, m - 1 + delta, 1);
  const month = String(base.getMonth() + 1).padStart(2, '0');
  return `${base.getFullYear()}-${month}`;
}

export interface ListOption {
  id: number;
  label: string;
  detail?: string;
  swatch?: string;
}

export function OptionList({
  options,
  selectedId,
  onSelect,
  emptyLabel = 'Nada por aqui',
}: {
  options: ListOption[];
  selectedId: number | null;
  onSelect: (id: number) => void;
  emptyLabel?: string;
}) {
  if (options.length === 0) {
    return (
      <AppText variant="caption" color="inkMuted" style={styles.optionEmpty}>
        {emptyLabel}
      </AppText>
    );
  }
  return (
    <View>
      {options.map((option, index) => {
        const selected = option.id === selectedId;
        return (
          <Pressable
            key={option.id}
            accessibilityRole="radio"
            accessibilityState={{ selected }}
            accessibilityLabel={option.label}
            onPress={() => onSelect(option.id)}
            style={({ pressed }) => [
              styles.optionRow,
              index > 0 && styles.optionDivider,
              pressed && styles.pressed,
            ]}>
            {option.swatch ? (
              <View style={[styles.swatch, { backgroundColor: option.swatch }]} />
            ) : null}
            <View style={styles.optionText}>
              <AppText variant="body">{option.label}</AppText>
              {option.detail ? (
                <AppText variant="caption" color="inkMuted">
                  {option.detail}
                </AppText>
              ) : null}
            </View>
            {selected ? <Icon name="check" size={size.icon} color={colors.accent} /> : null}
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  chip: {
    minHeight: size.touch,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: radius.sm,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.hairlineStrong,
    backgroundColor: colors.surface,
  },
  chipSelected: {
    borderColor: colors.accent,
    backgroundColor: colors.accentSoft,
  },
  segmented: {
    flexDirection: 'row',
    backgroundColor: colors.surfaceSunken,
    borderRadius: radius.sm,
    padding: spacing.xxs,
    gap: spacing.xxs,
  },
  segment: {
    flex: 1,
    minHeight: size.touch,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.sm - 2,
  },
  segmentSelected: {
    backgroundColor: colors.surface,
  },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  stepperButton: {
    width: size.touch,
    height: size.touch,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.sm,
  },
  stepperLabel: {
    flex: 1,
    textAlign: 'center',
  },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: 52,
    paddingVertical: spacing.sm,
  },
  optionDivider: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.hairline,
  },
  optionText: {
    flex: 1,
    gap: spacing.xxs,
  },
  optionEmpty: {
    paddingVertical: spacing.md,
  },
  swatch: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  pressed: {
    opacity: 0.72,
  },
});
