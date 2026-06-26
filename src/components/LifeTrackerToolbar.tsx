import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useTheme } from '../hooks/useTheme';

interface Props {
  onPlayerEdit: () => void;
  onUndo: () => void;
  onNumpad: () => void;
  onReset: () => void;
  canUndo: boolean;
  timerLabel: string;
}

const EXPANDED_W = 320;
const PILL_H = 44;

export function LifeTrackerToolbar({
  onPlayerEdit, onUndo, onNumpad, onReset, canUndo,
}: Props) {
  const { colors } = useTheme();
  const router = useRouter();
  const [expanded, setExpanded] = useState(false);
  const barWidth = useSharedValue(PILL_H);

  const toggle = () => {
    const next = !expanded;
    setExpanded(next);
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
        {/* Lato sinistro: modifica giocatori + undo */}
        <View style={styles.left}>
          <Btn label="✏" onPress={() => doClose(onPlayerEdit)} />
          <Btn label="↩" onPress={() => doClose(onUndo)} disabled={!canUndo} />
        </View>

        {/* Centro: toggle — stesso punto sia da chiuso che da aperto */}
        <Pressable onPress={toggle} style={styles.center} hitSlop={10}>
          <Text style={[styles.ico, { color: IC, letterSpacing: expanded ? 0 : 3 }]}>
            {expanded ? '✕' : '···'}
          </Text>
        </Pressable>

        {/* Lato destro: numpad + reset + esci */}
        <View style={styles.right}>
          <Btn label="123" onPress={() => doClose(onNumpad)} />
          <Btn label="↺" onPress={() => doClose(onReset)} />
          <Btn label="←" onPress={() => router.back()} />
        </View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    top: '50%',
    left: '50%',         // ancora al centro schermo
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
    width: PILL_H,
    height: PILL_H,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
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
