import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useTheme } from '../hooks/useTheme';

interface Props {
  onPlayerEdit: () => void;
  onUndo: () => void;
  onReset: () => void;
  onExpandedChange: (expanded: boolean) => void;
  canUndo: boolean;
  timerLabel: string;
}

const EXPANDED_W = 280;
const PILL_H = 44;

export function LifeTrackerToolbar({
  onPlayerEdit, onUndo, onReset, onExpandedChange, canUndo,
}: Props) {
  const { colors } = useTheme();
  const router = useRouter();
  const [expanded, setExpanded] = useState(false);
  const barWidth = useSharedValue(PILL_H);

  const toggle = () => {
    const next = !expanded;
    setExpanded(next);
    onExpandedChange(next);
    barWidth.value = withTiming(next ? EXPANDED_W : PILL_H, { duration: 200 });
  };

  const doClose = (fn: () => void) => { toggle(); fn(); };

  // translateX e width aggiornati insieme sullo UI thread → nessun layout shift
  const barStyle = useAnimatedStyle(() => ({
    width: barWidth.value,
    transform: [{ translateX: -(barWidth.value / 2) }],
  }));

  const IC = colors.text;

  const Btn = ({ label, onPress, disabled = false }: { label: string; onPress: () => void; disabled?: boolean }) => (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [styles.btn, { opacity: disabled ? 0.2 : pressed ? 0.4 : 1 }]}
    >
      <Text style={[styles.ico, { color: IC }]}>{label}</Text>
    </Pressable>
  );

  return (
    <View style={styles.wrap} pointerEvents="box-none">
      {/* Expanding bar — left + right sides around a fixed-width spacer */}
      <Animated.View
        style={[
          styles.bar,
          {
            backgroundColor: colors.surface,
            borderColor: colors.borderStrong,
            elevation: 10,
            shadowColor: '#000',
            shadowOpacity: 0.5,
            shadowRadius: 10,
            shadowOffset: { width: 0, height: 3 },
          },
          barStyle,
        ]}
      >
        <View style={styles.left}>
          <Btn label="✏" onPress={() => doClose(onPlayerEdit)} />
          <Btn label="↩" onPress={() => doClose(onUndo)} disabled={!canUndo} />
        </View>
        {/* Spacer that reserves the center slot — no flex children here */}
        <View style={{ width: PILL_H, flexShrink: 0 }} />
        <View style={styles.right}>
          <Btn label="↺" onPress={() => doClose(onReset)} />
          <Btn label="←" onPress={() => router.back()} />
        </View>
      </Animated.View>

      {/* Center toggle — anchored at wrap's left edge (= screen 50%), never moves */}
      <Pressable onPress={toggle} hitSlop={10} style={styles.center}>
        {({ pressed }) => (
          <Text style={[styles.ico, { color: IC, letterSpacing: expanded ? 0 : 3, opacity: pressed ? 0.4 : 1 }]}>
            {expanded ? '✕' : '···'}
          </Text>
        )}
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    top: '50%',
    left: '50%',
    marginTop: -(PILL_H / 2),
    zIndex: 100,
  },
  bar: {
    height: PILL_H,
    borderRadius: PILL_H / 2,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    overflow: 'hidden',
  },
  left: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  center: {
    position: 'absolute',
    left: -(PILL_H / 2),
    top: 0,
    width: PILL_H,
    height: PILL_H,
    alignItems: 'center',
    justifyContent: 'center',
  },
  right: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-start',
  },
  btn: {
    width: PILL_H,
    height: PILL_H,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ico: {
    fontSize: 16,
    fontWeight: '700',
  },
});
