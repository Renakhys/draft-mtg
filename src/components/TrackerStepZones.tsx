import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useHoldRepeat } from '../hooks/useHoldRepeat';
import { useTheme } from '../hooks/useTheme';
import { alpha } from '../lib/color';
import { TrackerChevron } from './TrackerChevron';

interface Props {
  onStep: (delta: number) => void;
  /** Tint of the press feedback. */
  color: string;
  label: string;
  /** Compact panels split left (−) / right (+) instead of top (+) / bottom (−). */
  horizontal?: boolean;
  /** No long-press repeat (e.g. levels that only go 0–4). */
  noRepeat?: boolean;
  children: ReactNode;
}

/**
 * Two invisible halves that add / remove, with the content drawn on top (not touchable)
 * and small +/− hints at the ends.
 */
export function TrackerStepZones({ onStep, color, label, horizontal, noRepeat, children }: Props) {
  const { spacing } = useTheme();
  const hold = useHoldRepeat(onStep);
  const order = horizontal ? [-1, 1] : [1, -1];

  return (
    <View style={{ flex: 1, flexDirection: horizontal ? 'row' : 'column' }}>
      {order.map((d) => (
        <Pressable
          key={d}
          style={({ pressed }) => ({ flex: 1, backgroundColor: pressed ? alpha(color, 0.08) : 'transparent' })}
          onPress={() => hold.tap(d)}
          onLongPress={noRepeat ? undefined : () => hold.start(d)}
          onPressOut={hold.stop}
          delayLongPress={300}
          accessibilityRole="button"
          accessibilityLabel={`${d > 0 ? 'Add' : 'Remove'} ${label}`}
        />
      ))}
      <View
        pointerEvents="none"
        style={[
          StyleSheet.absoluteFill,
          horizontal
            ? { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: spacing['10'] /* clear the centre toolbar */ }
            : { alignItems: 'center', justifyContent: 'space-between', paddingTop: spacing['8'], paddingBottom: spacing['3'] },
        ]}
      >
        <TrackerChevron dir={horizontal ? 'down' : 'up'} />
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', alignSelf: 'stretch' }}>{children}</View>
        <TrackerChevron dir={horizontal ? 'up' : 'down'} />
      </View>
    </View>
  );
}
