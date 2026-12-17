import { useState, type ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useHoldRepeat } from '../hooks/useHoldRepeat';
import { useTheme } from '../hooks/useTheme';
import { alpha } from '../lib/color';

interface Props {
  onStep: (delta: number) => void;
  label: string;
  children: ReactNode;
}

/**
 * +/− halves for a small tile. Prefers left (−) / right (+); falls back to
 * top (+) / bottom (−) when the tile is too narrow for two comfortable halves.
 * Content is drawn on top and doesn't take touches. Long press repeats.
 */
export function TrackerTileZones({ onStep, label, children }: Props) {
  const { spacing, typography, onArt, size } = useTheme();
  const hold = useHoldRepeat(onStep);
  const [w, setW] = useState<number | null>(null);
  const horizontal = w === null || w >= size.touchMin * 2;
  const order = horizontal ? [-1, 1] : [1, -1];
  const hint = { fontSize: typography.size.md, fontWeight: typography.weight.bold, color: alpha(onArt.text, 0.35) };

  return (
    <View style={{ flex: 1, flexDirection: horizontal ? 'row' : 'column' }} onLayout={(e) => setW(e.nativeEvent.layout.width)}>
      {order.map((d) => (
        <Pressable
          key={d}
          style={({ pressed }) => ({ flex: 1, backgroundColor: pressed ? alpha(onArt.text, 0.08) : 'transparent' })}
          onPress={() => hold.tap(d)}
          onLongPress={() => hold.start(d)}
          onPressOut={hold.stop}
          delayLongPress={300}
          accessibilityRole="button"
          accessibilityLabel={`${d > 0 ? 'Add' : 'Remove'} ${label}`}
        />
      ))}
      <View pointerEvents="none" style={{ position: 'absolute', inset: 0, alignItems: 'center', justifyContent: 'center' }}>
        {children}
      </View>
      {/* +/− hints on the matching sides */}
      <View
        pointerEvents="none"
        style={{
          position: 'absolute',
          inset: 0,
          flexDirection: horizontal ? 'row' : 'column',
          // horizontal: bottom corners, so the content (a name) keeps the full width
          alignItems: horizontal ? 'flex-end' : 'center',
          justifyContent: 'space-between',
          paddingHorizontal: horizontal ? spacing['2'] : 0,
          paddingVertical: 2,
        }}
      >
        <Text style={hint}>{horizontal ? '−' : '+'}</Text>
        <Text style={hint}>{horizontal ? '+' : '−'}</Text>
      </View>
    </View>
  );
}
