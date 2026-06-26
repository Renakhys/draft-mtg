import { useEffect, useRef } from 'react';
import Animated, {
  FadeIn,
  FadeOut,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

interface Props {
  delta: number | null;
}

const DISPLAY_MS = 1500;

export function DeltaOverlay({ delta }: Props) {
  const opacity = useSharedValue(0);
  const translateY = useSharedValue(0);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (delta === null) return;

    if (timerRef.current) clearTimeout(timerRef.current);

    opacity.value = 1;
    translateY.value = 0;
    translateY.value = withTiming(delta > 0 ? -24 : 24, { duration: 400 });

    timerRef.current = setTimeout(() => {
      opacity.value = withTiming(0, { duration: 300 });
    }, DISPLAY_MS);

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [delta]);

  const style = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ translateY: translateY.value }],
  }));

  if (delta === null) return null;

  const isPositive = delta > 0;
  const color = isPositive ? '#2ECC71' : '#E74C3C';
  const label = isPositive ? `+${delta}` : `${delta}`;

  return (
    <Animated.Text
      entering={FadeIn.duration(150)}
      exiting={FadeOut.duration(300)}
      style={[
        {
          position: 'absolute',
          alignSelf: 'center',
          top: '35%',
          fontSize: 48,
          fontWeight: '900',
          color,
          textShadowColor: 'rgba(0,0,0,0.8)',
          textShadowOffset: { width: 0, height: 2 },
          textShadowRadius: 8,
          pointerEvents: 'none',
          zIndex: 10,
        },
        style,
      ]}
    >
      {label}
    </Animated.Text>
  );
}
