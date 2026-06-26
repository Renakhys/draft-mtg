import { useRouter } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useTheme } from '../hooks/useTheme';

interface Props {
  onUndo: () => void;
  onNumpad: () => void;
  onReset: () => void;
  canUndo: boolean;
  timerLabel: string;
}

export function LifeTrackerToolbar({ onUndo, onNumpad, onReset, canUndo, timerLabel }: Props) {
  const { colors, spacing, radius } = useTheme();
  const router = useRouter();
  const [expanded, setExpanded] = useState(false);

  const barWidth = useSharedValue(36);
  const barOpacity = useSharedValue(0);

  const toggle = () => {
    const next = !expanded;
    setExpanded(next);
    barWidth.value = withSpring(next ? 280 : 36, { damping: 18, stiffness: 200 });
    barOpacity.value = withTiming(next ? 1 : 0, { duration: 180 });
  };

  const barStyle = useAnimatedStyle(() => ({
    width: barWidth.value,
    opacity: expanded ? 1 : barOpacity.value,
  }));

  const actionsStyle = useAnimatedStyle(() => ({
    opacity: barOpacity.value,
  }));

  const btn = (icon: string, onPress: () => void, disabled = false) => (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.actionBtn,
        { opacity: disabled ? 0.3 : pressed ? 0.6 : 1 },
      ]}
    >
      <SymbolView name={icon as any} size={20} tintColor={disabled ? colors.textMuted : colors.text} />
    </Pressable>
  );

  return (
    <View style={styles.container} pointerEvents="box-none">
      <Animated.View
        style={[
          styles.bar,
          {
            backgroundColor: colors.surface,
            borderColor: colors.border,
            shadowColor: '#000',
            shadowOpacity: 0.4,
            shadowRadius: 8,
            shadowOffset: { width: 0, height: 2 },
            elevation: 8,
          },
          barStyle,
        ]}
      >
        {/* Pulsante centrale toggle */}
        <Pressable onPress={toggle} style={styles.toggleBtn} hitSlop={8}>
          <SymbolView
            name={expanded ? 'xmark' : 'ellipsis'}
            size={16}
            tintColor={colors.accent}
          />
        </Pressable>

        {/* Azioni — visibili solo quando espanso */}
        {expanded && (
          <Animated.View style={[styles.actions, actionsStyle]}>
            {btn('arrow.uturn.backward', () => { onUndo(); toggle(); }, !canUndo)}
            {btn('textformat.123', () => { onNumpad(); toggle(); })}
            <View style={[styles.divider, { backgroundColor: colors.border }]} />
            <Pressable
              onPress={() => { onReset(); toggle(); }}
              style={({ pressed }) => [styles.actionBtn, { opacity: pressed ? 0.6 : 1 }]}
            >
              <SymbolView name="arrow.counterclockwise" size={20} tintColor={colors.warning} />
            </Pressable>
            <Pressable
              onPress={() => router.back()}
              style={({ pressed }) => [styles.actionBtn, { opacity: pressed ? 0.6 : 1 }]}
            >
              <SymbolView name="xmark.circle" size={20} tintColor={colors.danger} />
            </Pressable>
          </Animated.View>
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
    marginTop: -18,
    alignItems: 'center',
    zIndex: 100,
  },
  bar: {
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    overflow: 'hidden',
  },
  toggleBtn: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  actions: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingRight: 4,
  },
  actionBtn: {
    width: 40,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  divider: {
    width: 1,
    height: 20,
    marginHorizontal: 4,
  },
});
