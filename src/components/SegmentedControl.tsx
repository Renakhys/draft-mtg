import * as Haptics from 'expo-haptics';
import { Pressable, View } from 'react-native';
import { useTheme } from '../hooks/useTheme';
import { alpha } from '../lib/color';
import { ThemedText } from './ThemedText';

interface Option<T> {
  value: T;
  label: string;
  /** Second, smaller line. */
  hint?: string;
}

/** Row of mutually exclusive options; the selected one is filled with the accent colour. */
export function SegmentedControl<T extends string | number>({ options, value, onChange, size = 'md' }: {
  options: Option<T>[];
  value: T;
  onChange: (v: T) => void;
  size?: 'sm' | 'md';
}) {
  const { colors, spacing, radius, typography } = useTheme();
  return (
    <View style={{ flexDirection: 'row', gap: spacing['1'], padding: spacing['1'], borderRadius: radius.lg, backgroundColor: colors.surface }}>
      {options.map((o) => {
        const on = o.value === value;
        return (
          <Pressable
            key={String(o.value)}
            onPress={() => { if (!on) { onChange(o.value); Haptics.selectionAsync(); } }}
            accessibilityRole="radio"
            accessibilityState={{ selected: on }}
            style={({ pressed }) => ({
              flex: 1,
              alignItems: 'center',
              justifyContent: 'center',
              paddingVertical: size === 'sm' ? spacing['2'] : spacing['3'],
              borderRadius: radius.md,
              borderCurve: 'continuous',
              backgroundColor: on ? colors.accent : pressed ? alpha(colors.text, 0.06) : 'transparent',
            })}
          >
            <ThemedText style={{ fontSize: size === 'sm' ? typography.size.sm : typography.size.md, fontWeight: typography.weight.bold, color: on ? colors.textInverse : colors.text }}>
              {o.label}
            </ThemedText>
            {o.hint && (
              <ThemedText style={{ fontSize: typography.size.xs, color: on ? alpha(colors.textInverse, 0.75) : colors.textMuted }}>
                {o.hint}
              </ThemedText>
            )}
          </Pressable>
        );
      })}
    </View>
  );
}
