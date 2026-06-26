import { useRouter } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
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

export function LifeTrackerToolbar({ onUndo, onNumpad, onReset, canUndo, timerLabel }: Props) {
  const { colors } = useTheme();
  const router = useRouter();
  const [expanded, setExpanded] = useState(false);

  const barWidth = useSharedValue(40);

  const toggle = () => {
    const next = !expanded;
    setExpanded(next);
    barWidth.value = withSpring(next ? 288 : 40, { damping: 20, stiffness: 220 });
  };

  // Solo la larghezza è animata — nessun riferimento a stato React nel worklet
  const barStyle = useAnimatedStyle(() => ({
    width: barWidth.value,
  }));

  const btn = (icon: string, label: string, onPress: () => void, color?: string, disabled = false) => (
    <Pressable
      key={icon}
      onPress={onPress}
      disabled={disabled}
      hitSlop={4}
      style={({ pressed }) => [
        styles.actionBtn,
        { opacity: disabled ? 0.25 : pressed ? 0.55 : 1 },
      ]}
    >
      <SymbolView
        name={icon as any}
        size={19}
        tintColor={color ?? (disabled ? colors.textMuted : colors.text)}
      />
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
            shadowOpacity: 0.45,
            shadowRadius: 8,
            shadowOffset: { width: 0, height: 2 },
            elevation: 8,
          },
          barStyle,
        ]}
      >
        {/* Toggle button — sempre visibile */}
        <Pressable onPress={toggle} style={styles.toggleBtn} hitSlop={10}>
          <SymbolView
            name={expanded ? 'xmark' : 'ellipsis'}
            size={15}
            tintColor={colors.accent}
          />
        </Pressable>

        {/* Azioni — montate immediatamente, clippate dalla larghezza animata */}
        {expanded && (
          <View style={styles.actions}>
            {btn('arrow.uturn.backward', 'Undo', () => { onUndo(); toggle(); }, undefined, !canUndo)}
            {btn('textformat.123', 'Numpad', () => { onNumpad(); toggle(); })}
            <View style={[styles.divider, { backgroundColor: colors.border }]} />
            {btn('arrow.counterclockwise', 'Reset', () => { onReset(); toggle(); }, colors.warning)}
            {btn('xmark.circle', 'Esci', () => router.back(), colors.danger)}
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
    marginTop: -20,
    alignItems: 'center',
    zIndex: 100,
  },
  bar: {
    height: 40,
    borderRadius: 20,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    overflow: 'hidden',
  },
  toggleBtn: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  actions: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingRight: 6,
  },
  actionBtn: {
    width: 42,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  divider: {
    width: 1,
    height: 20,
    marginHorizontal: 2,
  },
});
