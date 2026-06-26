import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useRef } from 'react';
import { Dimensions, StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';
import { useTheme } from '../hooks/useTheme';

const { width: SW, height: SH } = Dimensions.get('window');

// All cards are the same dark navy family — subtle tint differences only
type Palette = [string, string, string];
const PALETTES: Palette[] = [
  ['#080d1c', '#0f1830', '#080d1c'],
  ['#090c1a', '#10182c', '#090c1a'],
  ['#070b18', '#0e162a', '#070b18'],
  ['#080e1e', '#0f1932', '#080e1e'],
  ['#070c1b', '#0e172d', '#070c1b'],
];

interface CardDef {
  id: number;
  x: number;
  width: number;
  height: number;
  rotation: number;
  delay: number;
  finalY: number;
  duration: number;
  palette: Palette;
}

function makeCards(): CardDef[] {
  return Array.from({ length: 26 }, (_, i) => {
    const w = 84 + Math.random() * 22; // 84–106 px — range stretto, aspetto uniforme
    return {
      id: i,
      x: Math.random() * SW - w * 0.25,
      width: w,
      height: w * 1.4,
      rotation: (Math.random() - 0.5) * 40,
      delay: i * 38 + Math.random() * 14,
      finalY: Math.random() * (SH + 80) - 80,
      duration: 260 + Math.random() * 100,
      palette: PALETTES[i % PALETTES.length],
    };
  });
}

function FallingCard({ def }: { def: CardDef }) {
  const ty = useSharedValue(-def.height - 60);

  useEffect(() => {
    ty.value = withDelay(
      def.delay,
      withTiming(def.finalY, {
        duration: def.duration,
        easing: Easing.in(Easing.quad),
      })
    );
  }, []);

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: ty.value }, { rotate: `${def.rotation}deg` }],
  }));

  const r = def.width * 0.06;
  const inset = def.width * 0.06;
  const ow = def.width * 0.52;
  const oh = def.height * 0.32;

  return (
    <Animated.View
      style={[
        {
          position: 'absolute',
          top: 0,
          left: def.x,
          width: def.width,
          height: def.height,
          borderRadius: r,
          overflow: 'hidden',
          borderWidth: 1,
          borderColor: 'rgba(255,255,255,0.1)',
          shadowColor: '#000',
          shadowOffset: { width: 0, height: 6 },
          shadowOpacity: 0.7,
          shadowRadius: 10,
          elevation: 10,
        },
        animStyle,
      ]}
    >
      <LinearGradient
        colors={def.palette as [string, string, string]}
        start={{ x: 0.15, y: 0 }}
        end={{ x: 0.85, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      {/* Inner border frame */}
      <View
        style={{
          position: 'absolute',
          top: inset,
          left: inset,
          right: inset,
          bottom: inset,
          borderRadius: r * 0.5,
          borderWidth: 1,
          borderColor: 'rgba(255,255,255,0.13)',
        }}
      />
      {/* Central oval ornament */}
      <View
        style={{
          position: 'absolute',
          left: (def.width - ow) / 2,
          top: (def.height - oh) / 2,
          width: ow,
          height: oh,
          borderRadius: ow,
          borderWidth: 1,
          borderColor: 'rgba(255,255,255,0.14)',
          backgroundColor: 'rgba(255,255,255,0.02)',
        }}
      />
    </Animated.View>
  );
}

interface Props {
  visible: boolean;
}

export function LoadingOverlay({ visible }: Props) {
  const { colors } = useTheme();
  const cards = useRef(makeCards()).current;
  const opacity = useSharedValue(visible ? 1 : 0);

  useEffect(() => {
    opacity.value = visible
      ? withTiming(1, { duration: 120 })
      : withTiming(0, { duration: 500 });
  }, [visible]);

  const style = useAnimatedStyle(() => ({ opacity: opacity.value }));

  return (
    <Animated.View
      style={[StyleSheet.absoluteFill, { zIndex: 100, backgroundColor: colors.background }, style]}
      pointerEvents={visible ? 'auto' : 'none'}
    >
      {cards.map((def) => (
        <FallingCard key={def.id} def={def} />
      ))}
    </Animated.View>
  );
}
