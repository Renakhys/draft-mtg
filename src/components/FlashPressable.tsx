import type { ReactNode } from 'react';
import { Pressable, StyleSheet, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useTheme } from '../hooks/useTheme';

interface Props extends Omit<PressableProps, 'style' | 'children'> {
  /** Colour of the press highlight. */
  flashColor: string;
  style?: StyleProp<ViewStyle>;
  children?: ReactNode;
}

/**
 * Pressable whose highlight lights up at once and fades out after release, so even a
 * quick tap (or a touch the carousel takes over for a swipe) gives a visible, smooth flash
 * instead of a highlight that snaps off.
 */
export function FlashPressable({ flashColor, style, children, onPressIn, onPressOut, ...rest }: Props) {
  const { motion } = useTheme();
  const flash = useSharedValue(0);
  const flashStyle = useAnimatedStyle(() => ({ opacity: flash.value }));

  return (
    <Pressable
      {...rest}
      style={style}
      onPressIn={(e) => {
        flash.set(withTiming(1, { duration: 40 }));
        onPressIn?.(e);
      }}
      onPressOut={(e) => {
        flash.set(withTiming(0, { duration: motion.base + 100 }));
        onPressOut?.(e);
      }}
    >
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: flashColor }, flashStyle]} />
      {children}
    </Pressable>
  );
}
