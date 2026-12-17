import { LinearGradient } from 'expo-linear-gradient';
import { Text, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { Easing, FadeInDown, FadeOut, ZoomIn } from 'react-native-reanimated';
import { useTheme } from '../hooks/useTheme';
import { alpha } from '../lib/color';
import { ThemedText } from './ThemedText';

interface Props {
  /** Small spaced caption in gold, e.g. "FIRST PLAYER" or "D20". */
  caption: string;
  /** Big text: a player name, a die result… */
  title: string;
  style?: StyleProp<ViewStyle>;
}

/**
 * Full-width dark band with gold hairlines, fading out at the sides, used over
 * the life tracker's art for announcements. Opens from the centre, then the text
 * rises in. Remount it (change `key`) to replay the entrance.
 */
export function ResultBanner({ caption, title, style }: Props) {
  const { spacing, typography, onArt, medal, motion } = useTheme();
  const gold = medal.gold;
  const band = [alpha(onArt.scrim, 0), alpha(onArt.scrim, 0.9), alpha(onArt.scrim, 0.9), alpha(onArt.scrim, 0)] as const;
  const line = [alpha(gold, 0), gold, gold, alpha(gold, 0)] as const;
  const stops = [0, 0.25, 0.75, 1] as const;
  const horizontal = { start: { x: 0, y: 0 }, end: { x: 1, y: 0 } };

  return (
    <Animated.View
      entering={ZoomIn.duration(320).easing(Easing.out(Easing.cubic))}
      exiting={FadeOut.duration(motion.base)}
      style={style}
      pointerEvents="none"
    >
      <LinearGradient colors={line} locations={stops} {...horizontal} style={{ height: 2 }} />
      <LinearGradient
        colors={band}
        locations={stops}
        {...horizontal}
        style={{ alignItems: 'center', paddingVertical: spacing['4'], paddingHorizontal: spacing['8'] }}
      >
        <Animated.View entering={FadeInDown.delay(180).duration(320)} style={{ alignItems: 'center', gap: spacing['1'] }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing['2'] }}>
            <View style={{ width: spacing['6'], height: 1, backgroundColor: gold }} />
            <ThemedText style={{ fontSize: typography.size.xs, fontWeight: typography.weight.extrabold, letterSpacing: 4, color: gold }}>
              {caption}
            </ThemedText>
            <View style={{ width: spacing['6'], height: 1, backgroundColor: gold }} />
          </View>
          {/* Plain Text: ThemedText's fixed lineHeight clips large sizes on Android */}
          <Text
            numberOfLines={1}
            adjustsFontSizeToFit
            style={{
              fontSize: typography.size['4xl'],
              fontWeight: typography.weight.extrabold,
              letterSpacing: -0.5,
              color: onArt.text,
              textShadowColor: alpha(gold, 0.6),
              textShadowRadius: 18,
            }}
          >
            {title}
          </Text>
        </Animated.View>
      </LinearGradient>
      <LinearGradient colors={line} locations={stops} {...horizontal} style={{ height: 2 }} />
    </Animated.View>
  );
}
