import { Pressable, Text, View } from 'react-native';
import { useHoldRepeat } from '../hooks/useHoldRepeat';
import { useTheme } from '../hooks/useTheme';
import { alpha } from '../lib/color';
import type { ManaField } from '../types/lifeTracker';
import { ThemedText } from './ThemedText';

const SLOTS = ['W', 'U', 'B', 'R', 'G', 'C'] as const;

interface Props {
  values: Record<ManaField, number>;
  onDelta: (field: ManaField, delta: number) => void;
  /** Panel width as the player reads it. */
  width: number;
  /** Compact panels: one row of six. */
  compact?: boolean;
}

/** Mana pool: 3×2 tiles tinted with their colour; top half of a tile adds, bottom half removes. */
export function TrackerManaPage({ values, onDelta, width, compact }: Props) {
  const { spacing, typography, onArt } = useTheme();
  const perRow = compact ? 6 : 3;
  const gap = compact ? spacing['2'] : spacing['3'];
  const pad = compact ? spacing['10'] : spacing['6']; // compact: clear the centre toolbar
  const tileW = Math.floor((width - pad * 2 - gap * (perRow - 1)) / perRow);

  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: compact ? spacing['2'] : spacing['4'] }}>
      <ThemedText style={{ fontSize: typography.size.xs, fontWeight: typography.weight.extrabold, letterSpacing: 3, color: alpha(onArt.text, 0.6) }}>
        MANA POOL
      </ThemedText>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap, paddingHorizontal: pad }}>
        {SLOTS.map((c) => (
          <ManaTile key={c} symbol={c} width={tileW} compact={compact} value={values[`mana${c}`] ?? 0} onDelta={(d) => onDelta(`mana${c}`, d)} />
        ))}
      </View>
    </View>
  );
}

function ManaTile({ symbol, width, value, onDelta, compact }: {
  symbol: (typeof SLOTS)[number];
  width: number;
  compact?: boolean;
  value: number;
  onDelta: (d: number) => void;
}) {
  const { spacing, radius, typography, onArt, mana, size } = useTheme();
  const hold = useHoldRepeat(onDelta);
  const { bg, fg } = mana[symbol];
  const active = value > 0;

  const half = (delta: number) => (
    <Pressable
      style={({ pressed }) => ({ flex: 1, backgroundColor: pressed ? alpha(onArt.text, 0.08) : 'transparent' })}
      onPress={() => hold.tap(delta)}
      onLongPress={() => hold.start(delta)}
      onPressOut={hold.stop}
      delayLongPress={300}
      accessibilityRole="button"
      accessibilityLabel={`${delta > 0 ? 'Add' : 'Remove'} ${symbol} mana`}
    />
  );

  return (
    <View
      style={{
        width,
        height: compact ? 92 : 96,
        borderRadius: radius.lg,
        borderCurve: 'continuous',
        overflow: 'hidden',
        borderWidth: size.hairline,
        borderColor: alpha(bg, active ? 0.75 : 0.25),
        backgroundColor: alpha(bg, active ? 0.22 : 0.07),
      }}
    >
      {half(1)}
      {half(-1)}
      <View
        pointerEvents="none"
        style={{ position: 'absolute', inset: 0, flexDirection: compact ? 'column' : 'row', alignItems: 'center', justifyContent: 'center', gap: compact ? spacing['1'] : spacing['3'] }}
      >
        <View
          style={{
            width: size.avatarMd - spacing['1'],
            height: size.avatarMd - spacing['1'],
            borderRadius: radius.full,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: bg,
            opacity: active ? 1 : 0.55,
            boxShadow: active ? `0 0 14px ${alpha(bg, 0.7)}` : undefined,
          }}
        >
          <Text style={{ fontSize: typography.size.sm, fontWeight: typography.weight.extrabold, color: fg }}>{symbol}</Text>
        </View>
        <Text
          style={{
            fontSize: compact ? typography.size['2xl'] : typography.size['3xl'],
            fontWeight: typography.weight.extrabold,
            color: active ? onArt.text : alpha(onArt.text, 0.4),
            fontVariant: ['tabular-nums'],
          }}
        >
          {value}
        </Text>
      </View>
      {/* +/− hints in the corners */}
      <Text pointerEvents="none" style={{ position: 'absolute', top: spacing['1'], right: spacing['2'], fontSize: typography.size.sm, color: alpha(onArt.text, 0.35) }}>+</Text>
      <Text pointerEvents="none" style={{ position: 'absolute', bottom: spacing['1'], right: spacing['2'], fontSize: typography.size.sm, color: alpha(onArt.text, 0.35) }}>−</Text>
    </View>
  );
}
