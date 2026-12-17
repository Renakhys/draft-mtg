import * as Haptics from 'expo-haptics';
import { useState } from 'react';
import { View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { runOnJS, useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { useTheme } from '../hooks/useTheme';
import { alpha } from '../lib/color';
import { seatLayout, type Seat } from '../lib/trackerLayout';
import type { PlayerState } from '../types/lifeTracker';
import { PanelArt } from './PanelArt';
import { PlayerBgThumb } from './PlayerBgThumb';
import { ThemedText } from './ThemedText';

interface Props {
  players: PlayerState[];
  selected: number;
  onSelect: (index: number) => void;
  /** Long press + drag a seat onto another one to swap the two players. */
  onSwap: (a: number, b: number) => void;
  width: number;
  height: number;
}

/**
 * Miniature of the tracker table: same seats, same rotations. Tap a seat to pick the
 * player to edit; long press and drag it onto another seat to swap them.
 */
export function SeatMap({ players, selected, onSelect, onSwap, width, height }: Props) {
  const { spacing } = useTheme();
  const gap = spacing['1'];
  const seats = seatLayout(players.length, width, height);
  const [hover, setHover] = useState<number | null>(null);

  const seatAt = (x: number, y: number) =>
    seats.findIndex((s) => x >= s.left && x <= s.left + s.width && y >= s.top && y <= s.top + s.height);

  return (
    <View style={{ width, height }}>
      {seats.map((seat, i) => (
        <SeatTile
          key={i}
          seat={seat}
          gap={gap}
          player={players[i]}
          index={i}
          selected={selected === i}
          hovered={hover === i}
          onSelect={onSelect}
          onMove={(x, y) => {
            const t = seatAt(x, y);
            setHover(t >= 0 && t !== i ? t : null);
          }}
          onDrop={(x, y) => {
            setHover(null);
            const t = seatAt(x, y);
            if (t >= 0 && t !== i) {
              onSwap(i, t);
              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
            }
          }}
        />
      ))}
    </View>
  );
}

function SeatTile({ seat, gap, player, index, selected, hovered, onSelect, onMove, onDrop }: {
  seat: Seat;
  gap: number;
  player: PlayerState;
  index: number;
  selected: boolean;
  hovered: boolean;
  onSelect: (i: number) => void;
  onMove: (x: number, y: number) => void;
  onDrop: (x: number, y: number) => void;
}) {
  const { colors, radius, typography, spacing, onArt, size } = useTheme();
  const tx = useSharedValue(0);
  const ty = useSharedValue(0);
  const lift = useSharedValue(0);
  const cx = seat.left + seat.width / 2;
  const cy = seat.top + seat.height / 2;

  const pan = Gesture.Pan()
    .activateAfterLongPress(250)
    .onStart(() => {
      lift.value = withSpring(1);
      runOnJS(Haptics.impactAsync)(Haptics.ImpactFeedbackStyle.Medium);
    })
    .onUpdate((e) => {
      tx.value = e.translationX;
      ty.value = e.translationY;
      runOnJS(onMove)(cx + e.translationX, cy + e.translationY);
    })
    .onEnd((e) => {
      runOnJS(onDrop)(cx + e.translationX, cy + e.translationY);
    })
    .onFinalize(() => {
      // the swap re-renders this seat with the other player: snap back in place
      tx.value = 0;
      ty.value = 0;
      lift.value = withSpring(0);
    });
  const tap = Gesture.Tap().onEnd(() => runOnJS(onSelect)(index));

  const style = useAnimatedStyle(() => ({
    zIndex: lift.value > 0.01 ? 10 : 1,
    elevation: lift.value > 0.01 ? 10 : 0,
    transform: [{ translateX: tx.value }, { translateY: ty.value }, { scale: 1 + lift.value * 0.06 }],
    opacity: 1 - lift.value * 0.1,
  }));

  const sideways = seat.rotate === 90 || seat.rotate === -90;

  return (
    <GestureDetector gesture={Gesture.Exclusive(pan, tap)}>
      <Animated.View
        accessibilityRole="button"
        accessibilityState={{ selected }}
        accessibilityLabel={`${player.name}, seat ${index + 1}. Long press and drag to change seat`}
        style={[
          {
            position: 'absolute',
            left: seat.left + gap / 2,
            top: seat.top + gap / 2,
            width: seat.width - gap,
            height: seat.height - gap,
            borderRadius: radius.lg,
            borderCurve: 'continuous',
            overflow: 'hidden',
            borderWidth: selected || hovered ? 2 : size.hairline,
            borderColor: hovered ? colors.text : selected ? colors.accent : colors.border,
            backgroundColor: colors.surface,
          },
          style,
        ]}
      >
        {/* player's art, dimmed */}
        <View style={{ position: 'absolute', inset: 0, opacity: 0.55, flexDirection: 'row' }}>
          <PlayerBgThumbFill player={player} />
        </View>
        {/* name + avatar, rotated like the real panel */}
        <View
          style={{
            position: 'absolute',
            width: sideways ? seat.height - gap : seat.width - gap,
            height: sideways ? seat.width - gap : seat.height - gap,
            left: sideways ? (seat.width - seat.height) / 2 : 0,
            top: sideways ? (seat.height - seat.width) / 2 : 0,
            transform: [{ rotate: `${seat.rotate}deg` }],
            alignItems: 'center',
            justifyContent: 'center',
            gap: spacing['1'],
          }}
        >
          <PlayerBgThumb background={player.background} size={size.avatarSm} />
          <ThemedText
            numberOfLines={1}
            style={{
              maxWidth: '90%',
              fontSize: typography.size.sm,
              fontWeight: typography.weight.extrabold,
              color: onArt.text,
              textShadowColor: onArt.shadow,
              textShadowRadius: 4,
            }}
          >
            {player.name}
          </ThemedText>
        </View>
        {selected && <View style={{ position: 'absolute', inset: 0, backgroundColor: alpha(colors.accent, 0.12) }} pointerEvents="none" />}
      </Animated.View>
    </GestureDetector>
  );
}

/** The panel's art filling the tile (two halves for partners). */
function PlayerBgThumbFill({ player }: { player: PlayerState }) {
  const bgs = player.background2 ? [player.background, player.background2] : [player.background];
  return (
    <>
      {bgs.map((bg, i) => (
        <View key={i} style={{ flex: 1 }}>
          <PanelArt bg={bg} />
        </View>
      ))}
    </>
  );
}
