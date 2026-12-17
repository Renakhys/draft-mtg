import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  FadeIn,
  FadeOut,
  ZoomIn,
  runOnJS,
  useAnimatedReaction,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { useTheme } from '../hooks/useTheme';
import { alpha } from '../lib/color';
import { ThemedText } from './ThemedText';

/** 0 = bottom player, 1 = top player (rotated 180°). */
type Side = 0 | 1;

interface Props {
  chosen: Side;
  names: [string, string];
  onDone: () => void;
}

const JUMPS = 12;          // light jumps before stopping (even → starts and ends on the same parity)
const SPIN_MS = 2600;      // total roulette time, decelerating
const HOLD_MS = 2600;      // winner shown before fading out (tap to close earlier)
const DIM = 0.62;          // darkness of the non-highlighted half

/**
 * "Who goes first" roulette over the two-player tracker: a gold light jumps
 * between the halves, slows down and stops on `chosen`, then a badge pops in.
 * Runs on the UI thread; tap anywhere to skip.
 */
export function FirstPlayerPicker({ chosen, names, onDone }: Props) {
  const { medal, motion } = useTheme();
  const progress = useSharedValue(0);
  const fade = useSharedValue(1);
  const [revealed, setRevealed] = useState(false);

  const finish = () => {
    fade.value = withTiming(0, { duration: motion.base * 2 }, (done) => {
      if (done) runOnJS(onDone)();
    });
  };

  const reveal = () => {
    setRevealed(true);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    fade.value = withDelay(HOLD_MS, withTiming(0, { duration: motion.base * 2 }, (done) => {
      if (done) runOnJS(onDone)();
    }));
  };

  useEffect(() => {
    // floor(progress) % 2 is the lit side. Stop half a step past the last jump: with
    // ease-out, ending exactly on an integer would land on the winner only at the final
    // frame, so the light would slow down on the loser and then flip at the reveal.
    progress.value = withTiming(JUMPS + chosen + 0.5, { duration: SPIN_MS, easing: Easing.out(Easing.cubic) }, (done) => {
      if (done) runOnJS(reveal)();
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- run once per mount (the parent remounts with a new key)
  }, []);

  // Haptic tick at every jump
  useAnimatedReaction(
    () => Math.floor(progress.value),
    (cur, prev) => {
      if (prev !== null && cur !== prev) runOnJS(Haptics.selectionAsync)();
    },
  );

  const rootStyle = useAnimatedStyle(() => ({ opacity: fade.value }));

  return (
    // zIndex/elevation: above the centre toolbar of the tracker
    <Animated.View style={[StyleSheet.absoluteFill, { zIndex: 100, elevation: 100 }, rootStyle]}>
      <Pressable
        style={StyleSheet.absoluteFill}
        onPress={revealed ? finish : undefined}
        accessibilityRole="button"
        accessibilityLabel={revealed ? `${names[chosen]} goes first. Tap to close` : 'Choosing who goes first'}
      >
        {/* top half = side 1 (rotated so the top player reads it), bottom half = side 0 */}
        <Half side={1} progress={progress} revealed={revealed} winner={chosen === 1} name={names[1]} gold={medal.gold} />
        <Half side={0} progress={progress} revealed={revealed} winner={chosen === 0} name={names[0]} gold={medal.gold} />
      </Pressable>
      {!revealed && <SpinLabel />}
    </Animated.View>
  );
}

// ─── One half of the screen ──────────────────────────────────────────────────

function Half({ side, progress, revealed, winner, name, gold }: {
  side: Side;
  progress: { value: number };
  revealed: boolean;
  winner: boolean;
  name: string;
  gold: string;
}) {
  const { spacing, radius, typography, onArt } = useTheme();
  const pulse = useSharedValue(0);

  useEffect(() => {
    if (revealed && winner) {
      pulse.value = withRepeat(withSequence(withTiming(1, { duration: 700 }), withTiming(0.55, { duration: 700 })), -1, false);
    }
  }, [revealed, winner, pulse]);

  // Dark veil: off on the lit side while spinning; off on the winner after reveal
  const veil = useAnimatedStyle(() => {
    const lit = revealed ? winner : Math.floor(progress.value) % 2 === side;
    return { opacity: withTiming(lit ? 0 : DIM, { duration: revealed ? 400 : 60 }) };
  });
  // Gold frame + glow on the lit side
  const glow = useAnimatedStyle(() => {
    const lit = revealed ? winner : Math.floor(progress.value) % 2 === side;
    const target = revealed ? (winner ? pulse.value : 0) : lit ? 1 : 0;
    return { opacity: withTiming(target, { duration: revealed ? 120 : 60 }) };
  });

  return (
    <View style={[{ flex: 1 }, side === 1 && { transform: [{ rotate: '180deg' }] }]} pointerEvents="none">
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: onArt.scrim }, veil]} />
      <Animated.View
        style={[
          StyleSheet.absoluteFill,
          {
            borderWidth: 3,
            borderColor: gold,
            boxShadow: `inset 0 0 32px 2px ${alpha(gold, 0.55)}`,
          },
          glow,
        ]}
      />
      {revealed && winner && (
        // Placed between the screen centre and the life total, so it never covers the number
        <View style={[StyleSheet.absoluteFill, { alignItems: 'center', paddingTop: '14%' }]}>
          <Animated.View
            entering={ZoomIn.springify().damping(12).stiffness(180)}
            style={{ alignItems: 'center', gap: spacing['2'] }}
          >
            <ThemedText style={{ fontSize: typography.size['2xl'], fontWeight: typography.weight.extrabold, color: onArt.text, textShadowColor: onArt.shadow, textShadowRadius: 8 }}>
              {name}
            </ThemedText>
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: spacing['2'],
                paddingHorizontal: spacing['5'],
                paddingVertical: spacing['2'],
                borderRadius: radius.full,
                backgroundColor: gold,
                boxShadow: `0 0 24px 4px ${alpha(gold, 0.6)}`,
              }}
            >
              <Ionicons name="play" size={typography.size.lg} color={onArt.textOnGold} />
              <ThemedText style={{ fontSize: typography.size.lg, fontWeight: typography.weight.extrabold, letterSpacing: 1.5, color: onArt.textOnGold }}>
                GOES FIRST
              </ThemedText>
            </View>
          </Animated.View>
        </View>
      )}
    </View>
  );
}

// ─── Centre label while spinning ─────────────────────────────────────────────

function SpinLabel() {
  const { spacing, radius, typography, medal, onArt } = useTheme();
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center' }]}>
      <Animated.View
        entering={FadeIn.duration(200)}
        exiting={FadeOut.duration(150)}
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: spacing['2'],
          paddingHorizontal: spacing['4'],
          paddingVertical: spacing['2'],
          borderRadius: radius.full,
          backgroundColor: alpha(onArt.scrim, 0.75),
          borderWidth: 1,
          borderColor: alpha(medal.gold, 0.6),
        }}
      >
        <Ionicons name="dice" size={typography.size.md} color={medal.gold} />
        <ThemedText style={{ fontSize: typography.size.sm, fontWeight: typography.weight.bold, letterSpacing: 1, color: onArt.text }}>
          WHO GOES FIRST?
        </ThemedText>
      </Animated.View>
    </View>
  );
}
