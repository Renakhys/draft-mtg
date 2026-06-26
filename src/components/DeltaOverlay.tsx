import { useEffect, useRef } from 'react';
import { Text } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

interface Props {
  delta: number | null;
}

const DISPLAY_MS = 1400;

export function DeltaOverlay({ delta }: Props) {
  const opacity = useSharedValue(0);
  const translateY = useSharedValue(0);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const labelRef = useRef('');

  useEffect(() => {
    if (delta === null) return;

    if (timerRef.current) clearTimeout(timerRef.current);

    labelRef.current = delta > 0 ? `+${delta}` : `${delta}`;
    const moveTo = delta > 0 ? -14 : 14;

    opacity.value = 1;
    translateY.value = 0;
    translateY.value = withTiming(moveTo, { duration: 350 });

    timerRef.current = setTimeout(() => {
      opacity.value = withTiming(0, { duration: 300 });
    }, DISPLAY_MS);
  }, [delta]);

  const animStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ translateY: translateY.value }],
  }));

  const isPositive = (delta ?? 0) > 0;
  const color = isPositive ? '#2ECC71' : '#E74C3C';
  const label = delta !== null ? (isPositive ? `+${delta}` : `${delta}`) : labelRef.current;

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        {
          position: 'absolute',
          alignSelf: 'center',
          top: '58%',
          zIndex: 10,
        },
        animStyle,
      ]}
    >
      <Text
        style={{
          fontSize: 26,
          fontWeight: '800',
          color,
          textShadowColor: 'rgba(0,0,0,0.9)',
          textShadowOffset: { width: 0, height: 1 },
          textShadowRadius: 6,
        }}
      >
        {label}
      </Text>
    </Animated.View>
  );
}
