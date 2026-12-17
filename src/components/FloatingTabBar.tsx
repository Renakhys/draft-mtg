import { Ionicons } from '@expo/vector-icons';
import type { ComponentProps } from 'react';
import { Pressable, View } from 'react-native';
import { useTheme } from '../hooks/useTheme';
import { alpha } from '../lib/color';
import { ThemedText } from './ThemedText';

type IconName = ComponentProps<typeof Ionicons>['name'];

interface Props {
  items: { key: string; title: string; icon: IconName }[];
  active: string;
  onSelect: (key: string) => void;
}

/** Floating capsule tab bar; the active tab expands to show its label. */
export function FloatingTabBar({ items, active, onSelect }: Props) {
  const { colors, spacing, radius, size, typography } = useTheme();
  return (
    <View
      style={{
        flexDirection: 'row',
        alignSelf: 'center',
        gap: spacing['1'],
        padding: spacing['1'] + 2,
        borderRadius: radius.full,
        backgroundColor: colors.surfaceElevated,
        borderWidth: size.hairline,
        borderColor: colors.borderStrong,
        boxShadow: '0 8px 24px rgba(0, 0, 0, 0.35)',
      }}
    >
      {items.map((it) => {
        const on = it.key === active;
        return (
          <Pressable
            key={it.key}
            accessibilityRole="tab"
            accessibilityLabel={it.title}
            accessibilityState={{ selected: on }}
            onPress={() => onSelect(it.key)}
            style={({ pressed }) => ({
              flexDirection: 'row',
              alignItems: 'center',
              gap: spacing['2'],
              paddingVertical: spacing['2'] + 2,
              paddingHorizontal: on ? spacing['4'] : spacing['3'],
              borderRadius: radius.full,
              backgroundColor: on ? alpha(colors.primary, 0.2) : 'transparent',
              opacity: pressed ? 0.7 : 1,
            })}
          >
            <Ionicons name={it.icon} size={typography.size.xl} color={on ? colors.primary : colors.textMuted} />
            {on && (
              <ThemedText style={{ fontSize: typography.size.sm, fontWeight: typography.weight.bold, color: colors.primary }}>
                {it.title}
              </ThemedText>
            )}
          </Pressable>
        );
      })}
    </View>
  );
}
