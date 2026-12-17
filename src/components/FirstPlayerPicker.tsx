import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  FadeIn,
  FadeOut,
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
import type { Seat } from '../lib/trackerLayout';
import { ResultBanner } from './ResultBanner';
import { TrackerSeat } from './TrackerSeat';
import { ThemedText } from './ThemedText';

interface Props {
  /** Index of the player who goes first. */
  chosen: number;
  names: string[];
  /** Where each player sits, in clockwise order (the light follows it). */
  seats: Seat[];
  onDone: () => void;
}

const MIN_JUMPS = 12;      // light jumps before stopping
const SPIN_MS = 2600;      // total roulette time, decelerating
const HOLD_MS = 2600;      // winner shown before fading out (tap to close earlier)
const DIM = 0.62;          // darkness of the non-highlighted half

/**
 * "Who goes first" roulette over the tracker: a gold light goes around the table,
 * slows down and stops on `chosen`, then the FIRST PLAYER banner appears there.
 * Runs on the UI thread; tap to close once revealed.
 */
export function FirstPlayerPicker({ chosen, names, seats, onDone }: Props) {
  const n = seats.length;
  // whole laps, so the light always starts from seat 0
  const jumps = Math.ceil(MIN_JUMPS / n) * n;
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
    // floor(progress) % n is the lit seat. Stop half a step past the last jump: with
    // ease-out, ending exactly on an integer would land on the winner only at the final
    // frame, so the light would slow down on someone else and then flip at the reveal.
    progress.value = withTiming(jumps + chosen + 0.5, { duration: SPIN_MS, easing: Easing.out(Easing.cubic) }, (done) => {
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
        {seats.map((seat, i) => (
          <TrackerSeat key={i} seat={seat} pointerEvents="none">
            <Half index={i} count={n} progress={progress} revealed={revealed} winner={chosen === i} name={names[i] ?? ''} gold={medal.gold} />
          </TrackerSeat>
        ))}
      </Pressable>
      {!revealed && <SpinLabel />}
    </Animated.View>
  );
}

// ─── One half of the screen ──────────────────────────────────────────────────

function Half({ index, count, progress, revealed, winner, name, gold }: {
  index: number;
  count: number;
  progress: { value: number };
  revealed: boolean;
  winner: boolean;
  name: string;
  gold: string;
}) {
  const { onArt } = useTheme();
  const pulse = useSharedValue(0);

  useEffect(() => {
    if (revealed && winner) {
      pulse.value = withRepeat(withSequence(withTiming(1, { duration: 700 }), withTiming(0.55, { duration: 700 })), -1, false);
    }
  }, [revealed, winner, pulse]);

  // Dark veil: off on the lit side while spinning; off on the winner after reveal
  const veil = useAnimatedStyle(() => {
    const lit = revealed ? winner : Math.floor(progress.value) % count === index;
    return { opacity: withTiming(lit ? 0 : DIM, { duration: revealed ? 400 : 60 }) };
  });
  // Gold frame + glow on the lit side
  const glow = useAnimatedStyle(() => {
    const lit = revealed ? winner : Math.floor(progress.value) % count === index;
    const target = revealed ? (winner ? pulse.value : 0) : lit ? 1 : 0;
    return { opacity: withTiming(target, { duration: revealed ? 120 : 60 }) };
  });

  return (
    <View style={{ flex: 1 }} pointerEvents="none">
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
        // Between the screen centre and the life total, so the number stays readable
        <View style={[StyleSheet.absoluteFill, { paddingTop: '9%' }]}>
          <ResultBanner caption="FIRST PLAYER" title={name} />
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
