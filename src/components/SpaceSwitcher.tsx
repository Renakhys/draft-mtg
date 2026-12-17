import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Modal, Pressable, View } from 'react-native';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { SPACES } from '../constants/spaces';
import { useTheme } from '../hooks/useTheme';
import { alpha } from '../lib/color';
import { useSpaceStore, type Space } from '../store/spaceStore';
import { TAB_BAR_SPACE } from './FloatingTabBar';
import { ThemedText } from './ThemedText';

/**
 * Round button at the start of the tab bar showing the current area; it opens a small
 * menu above the bar to switch between Draft and Commander League.
 */
export function SpaceSwitcher({ space }: { space: Space }) {
  const { colors, spacing, radius, size, typography, onArt, isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const setSpace = useSpaceStore((s) => s.setSpace);
  const [open, setOpen] = useState(false);
  const current = SPACES[space];

  const go = (s: Space) => {
    setOpen(false);
    if (s === space) return;
    Haptics.selectionAsync();
    setSpace(s);
    router.replace(SPACES[s].href);
  };

  return (
    <>
      <Pressable
        onPress={() => setOpen(true)}
        accessibilityRole="button"
        accessibilityLabel={`Area: ${current.title}. Change area`}
        style={({ pressed }) => ({
          width: size.avatarLg - spacing['2'],
          height: size.avatarLg - spacing['2'],
          borderRadius: radius.full,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: alpha(colors.accent, pressed ? 0.3 : 0.15),
        })}
      >
        <Ionicons name={current.icon} size={typography.size.xl} color={colors.accent} />
      </Pressable>

      <Modal visible={open} transparent statusBarTranslucent animationType="none" onRequestClose={() => setOpen(false)}>
        <Animated.View entering={FadeIn.duration(150)} style={{ flex: 1, backgroundColor: alpha(onArt.scrim, 0.45) }}>
          <Pressable style={{ flex: 1 }} onPress={() => setOpen(false)} accessibilityLabel="Close" />
          <Animated.View
            entering={FadeInDown.duration(200)}
            style={{
              position: 'absolute',
              left: spacing['4'],
              right: spacing['4'],
              bottom: insets.bottom + TAB_BAR_SPACE,
              padding: spacing['2'],
              gap: spacing['1'],
              borderRadius: radius['2xl'],
              borderCurve: 'continuous',
              backgroundColor: colors.surfaceElevated,
              borderWidth: size.hairline,
              borderColor: alpha(colors.text, 0.1),
              boxShadow: isDark ? '0 12px 32px rgba(0,0,0,0.5)' : '0 10px 28px rgba(0,0,0,0.15)',
            }}
          >
            <ThemedText variant="label" style={{ paddingHorizontal: spacing['3'], paddingTop: spacing['2'], paddingBottom: spacing['1'] }}>SWITCH AREA</ThemedText>
            {(Object.keys(SPACES) as Space[]).map((s) => {
              const on = s === space;
              const sp = SPACES[s];
              return (
                <Pressable
                  key={s}
                  onPress={() => go(s)}
                  accessibilityRole="button"
                  accessibilityState={{ selected: on }}
                  style={({ pressed }) => ({
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: spacing['3'],
                    padding: spacing['3'],
                    borderRadius: radius.xl,
                    backgroundColor: on ? alpha(colors.accent, 0.12) : pressed ? colors.surface : 'transparent',
                  })}
                >
                  <View style={{ width: size.avatarMd + 4, height: size.avatarMd + 4, borderRadius: radius.full, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? colors.accent : colors.surface }}>
                    <Ionicons name={sp.icon} size={typography.size.xl} color={on ? colors.textInverse : colors.textMuted} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <ThemedText style={{ fontWeight: typography.weight.bold }}>{sp.title}</ThemedText>
                    <ThemedText variant="caption">{sp.subtitle}</ThemedText>
                  </View>
                  {on && <Ionicons name="checkmark" size={typography.size.xl} color={colors.accent} />}
                </Pressable>
              );
            })}
          </Animated.View>
        </Animated.View>
      </Modal>
    </>
  );
}
