import * as Haptics from 'expo-haptics';
import { useRef } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTheme } from '../hooks/useTheme';
import { ThemedText } from './ThemedText';

interface Props {
  onDelta: (delta: number) => void;
  disabled?: boolean;
}

const LONG_PRESS_INTERVAL_MS = 120;

export function LifeCounter({ onDelta, disabled }: Props) {
  const { colors } = useTheme();
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const clearLongPress = () => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  };

  const handlePress = (delta: number) => {
    if (disabled) return;
    onDelta(delta);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  const handleLongPress = (delta: number) => {
    if (disabled) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    intervalRef.current = setInterval(() => {
      onDelta(delta);
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }, LONG_PRESS_INTERVAL_MS);
  };

  return (
    // StyleSheet.absoluteFill usato come valore prop (non spread in StyleSheet.create)
    <View style={[StyleSheet.absoluteFill, styles.container]}>
      {/* Zona tap superiore → +1 (o +5 long press) */}
      <Pressable
        style={({ pressed }) => [styles.zone, pressed && { backgroundColor: colors.text + '10' }]}
        onPress={() => handlePress(1)}
        onLongPress={() => handleLongPress(5)}
        onPressOut={clearLongPress}
        delayLongPress={300}
        disabled={disabled}
      >
        <ThemedText style={[styles.hint, { color: colors.text + '40' }]}>▲</ThemedText>
      </Pressable>

      {/* Zona tap inferiore → −1 (o −5 long press) */}
      <Pressable
        style={({ pressed }) => [styles.zone, pressed && { backgroundColor: colors.text + '10' }]}
        onPress={() => handlePress(-1)}
        onLongPress={() => handleLongPress(-5)}
        onPressOut={clearLongPress}
        delayLongPress={300}
        disabled={disabled}
      >
        <ThemedText style={[styles.hint, { color: colors.text + '40' }]}>▼</ThemedText>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'column',
  },
  zone: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hint: {
    fontSize: 18,
    opacity: 0.4,
  },
});
