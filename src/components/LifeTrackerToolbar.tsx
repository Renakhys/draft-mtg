import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { useTheme } from '../hooks/useTheme';

interface Props {
  onUndo: () => void;
  onNumpad: () => void;
  onReset: () => void;
  canUndo: boolean;
  timerLabel: string;
}

// Icone cross-platform in testo/emoji
const ICONS = {
  toggle_closed: '···',
  toggle_open:   '✕',
  undo:          '↩',
  numpad:        '123',
  reset:         '↺',
  exit:          '✕',
};

export function LifeTrackerToolbar({ onUndo, onNumpad, onReset, canUndo, timerLabel }: Props) {
  const { colors } = useTheme();
  const router = useRouter();
  const [expanded, setExpanded] = useState(false);

  const barWidth = useSharedValue(44);

  const toggle = () => {
    const next = !expanded;
    setExpanded(next);
    barWidth.value = withSpring(next ? 300 : 44, { damping: 20, stiffness: 220 });
  };

  const barStyle = useAnimatedStyle(() => ({
    width: barWidth.value,
  }));

  const btn = (
    icon: string,
    onPress: () => void,
    color?: string,
    disabled = false,
  ) => (
    <Pressable
      key={icon}
      onPress={onPress}
      disabled={disabled}
      hitSlop={6}
      style={({ pressed }) => [
        styles.actionBtn,
        { opacity: disabled ? 0.25 : pressed ? 0.5 : 1 },
      ]}
    >
      <Text style={[styles.actionIcon, { color: color ?? colors.text }]}>{icon}</Text>
    </Pressable>
  );

  return (
    <View style={styles.container} pointerEvents="box-none">
      <Animated.View
        style={[
          styles.bar,
          {
            backgroundColor: colors.surface,
            borderColor: colors.borderStrong,
            shadowColor: '#000',
            shadowOpacity: 0.5,
            shadowRadius: 10,
            shadowOffset: { width: 0, height: 3 },
            elevation: 10,
          },
          barStyle,
        ]}
      >
        {/* Toggle — sempre visibile */}
        <Pressable onPress={toggle} style={styles.toggleBtn} hitSlop={12}>
          <Text style={[styles.toggleIcon, { color: colors.accent }]}>
            {expanded ? ICONS.toggle_open : ICONS.toggle_closed}
          </Text>
        </Pressable>

        {/* Azioni — visibili solo quando espanso, mostrate subito */}
        {expanded && (
          <View style={styles.actions}>
            {btn(ICONS.undo,   () => { onUndo();   toggle(); }, undefined, !canUndo)}
            {btn(ICONS.numpad, () => { onNumpad(); toggle(); })}
            <View style={[styles.divider, { backgroundColor: colors.border }]} />
            {btn(ICONS.reset,  () => { onReset();  toggle(); }, colors.warning)}
            {btn(ICONS.exit,   () => router.back(), colors.danger)}
          </View>
        )}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: '50%',
    left: 0,
    right: 0,
    marginTop: -22,
    alignItems: 'center',
    zIndex: 100,
  },
  bar: {
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    overflow: 'hidden',
  },
  toggleBtn: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  toggleIcon: {
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 2,
  },
  actions: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingRight: 8,
  },
  actionBtn: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionIcon: {
    fontSize: 18,
    fontWeight: '600',
  },
  divider: {
    width: 1,
    height: 22,
    marginHorizontal: 2,
  },
});
