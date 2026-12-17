import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import type { ComponentProps, ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../hooks/useTheme';
import { alpha } from '../lib/color';
import { ThemedText } from './ThemedText';

type IconName = ComponentProps<typeof Ionicons>['name'];

/** Height the bar takes above the safe area: pages leave this much room at the bottom. */
export const TAB_BAR_SPACE = 80;

interface Props {
  items: { key: string; title: string; icon: IconName }[];
  active: string;
  onSelect: (key: string) => void;
  hidden?: boolean;
  /** Element before the tabs (the area switcher), set apart by a divider. */
  leading?: ReactNode;
}

/**
 * Capsule tab bar floating over the page. Behind it the page fades into the background,
 * so content dissolves under the bar instead of being cut by an edge. The active tab is
 * filled with the accent colour and shows its label.
 */
export function FloatingTabBar({ items, active, onSelect, hidden = false, leading }: Props) {
  const { colors, spacing, radius, size, typography, isDark, motion } = useTheme();
  const insets = useSafeAreaInsets();
  const slide = useAnimatedStyle(() => ({
    opacity: withTiming(hidden ? 0 : 1, { duration: motion.base }),
    transform: [{ translateY: withTiming(hidden ? TAB_BAR_SPACE + insets.bottom : 0, { duration: motion.base }) }],
  }));

  return (
    <Animated.View pointerEvents={hidden ? 'none' : 'box-none'} style={[StyleSheet.absoluteFill, slide]}>
      <LinearGradient
        pointerEvents="none"
        colors={[alpha(colors.background, 0), alpha(colors.background, 0.85), colors.background]}
        locations={[0, 0.55, 1]}
        style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: TAB_BAR_SPACE + insets.bottom + spacing['6'] }}
      />
      <View pointerEvents="box-none" style={{ position: 'absolute', left: 0, right: 0, bottom: insets.bottom + spacing['3'], alignItems: 'center' }}>
        <View
          style={{
            flexDirection: 'row',
            gap: spacing['1'],
            padding: spacing['1'] + 2,
            borderRadius: radius.full,
            backgroundColor: alpha(colors.surfaceElevated, 0.97),
            borderWidth: size.hairline,
            borderColor: alpha(colors.text, 0.1),
            boxShadow: isDark ? '0 10px 30px rgba(0,0,0,0.5)' : '0 8px 24px rgba(0,0,0,0.12)',
          }}
        >
          {leading && (
            <>
              {leading}
              <View style={{ width: size.hairline, marginVertical: spacing['2'], backgroundColor: alpha(colors.text, 0.12) }} />
            </>
          )}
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
                  backgroundColor: on ? colors.accent : 'transparent',
                  opacity: pressed ? 0.7 : 1,
                })}
              >
                <Ionicons name={on ? it.icon : (`${it.icon}-outline` as IconName)} size={typography.size.xl} color={on ? colors.textInverse : colors.textMuted} />
                {on && (
                  <ThemedText style={{ fontSize: typography.size.sm, fontWeight: typography.weight.bold, color: colors.textInverse }}>
                    {it.title}
                  </ThemedText>
                )}
              </Pressable>
            );
          })}
        </View>
      </View>
    </Animated.View>
  );
}
