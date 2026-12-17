import { MaterialCommunityIcons } from '@expo/vector-icons';
import type { ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useHoldRepeat } from '../hooks/useHoldRepeat';
import { useTheme } from '../hooks/useTheme';
import { alpha } from '../lib/color';
import { ThemedText } from './ThemedText';

interface Props {
  title: string;
  subtitle?: string;
  /** Shown left of the title, e.g. the source player's thumbnail. */
  leading?: ReactNode;
  value: number;
  color: string;
  lethalAt?: number;
  onDelta: (delta: number) => void;
  height: number;
}

/** Small tile counter for grids: top half adds, bottom half removes, long press repeats. */
export function TrackerMiniCounter({ title, subtitle, leading, value, color, lethalAt, onDelta, height }: Props) {
  const { spacing, radius, typography, onArt, counterColor, size } = useTheme();
  const hold = useHoldRepeat(onDelta);
  const lethal = lethalAt !== undefined && value >= lethalAt;
  const c = lethal ? counterColor.danger : color;
  const active = value > 0;

  return (
    <View
      style={{
        flex: 1,
        height,
        borderRadius: radius.lg,
        borderCurve: 'continuous',
        overflow: 'hidden',
        borderWidth: lethal ? 2 : size.hairline,
        borderColor: alpha(c, active ? 0.7 : 0.25),
        backgroundColor: lethal ? alpha(c, 0.3) : alpha(c, active ? 0.14 : 0.05),
      }}
    >
      {[1, -1].map((d) => (
        <Pressable
          key={d}
          style={({ pressed }) => ({ flex: 1, backgroundColor: pressed ? alpha(onArt.text, 0.08) : 'transparent' })}
          onPress={() => hold.tap(d)}
          onLongPress={() => hold.start(d)}
          onPressOut={hold.stop}
          delayLongPress={300}
          accessibilityRole="button"
          accessibilityLabel={`${d > 0 ? 'Add' : 'Remove'} ${title}`}
        />
      ))}
      <View pointerEvents="none" style={{ position: 'absolute', inset: 0, alignItems: 'center', justifyContent: 'center', padding: spacing['2'], gap: 2 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing['1'], maxWidth: '100%' }}>
          {leading}
          <ThemedText numberOfLines={1} style={{ flexShrink: 1, fontSize: typography.size.xs, lineHeight: 14, fontWeight: typography.weight.bold, color: alpha(onArt.text, 0.85) }}>
            {title}
          </ThemedText>
        </View>
        <Text
          style={{
            fontSize: Math.min(typography.size.display * 0.6, height * 0.36),
            fontWeight: typography.weight.extrabold,
            color: lethal ? onArt.text : active ? onArt.text : alpha(onArt.text, 0.4),
            fontVariant: ['tabular-nums'],
            textShadowColor: alpha(c, 0.6),
            textShadowRadius: active ? 14 : 0,
          }}
        >
          {value}
        </Text>
        {lethal ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}>
            <MaterialCommunityIcons name="skull" size={typography.size.xs} color={onArt.text} />
            <ThemedText style={{ fontSize: typography.size.xs, lineHeight: 14, fontWeight: typography.weight.extrabold, letterSpacing: 1.5, color: onArt.text }}>LETHAL</ThemedText>
          </View>
        ) : subtitle ? (
          <ThemedText numberOfLines={1} style={{ fontSize: typography.size.xs, lineHeight: 14, color: alpha(c, 0.95), fontWeight: typography.weight.semibold }}>
            {subtitle}
          </ThemedText>
        ) : null}
      </View>
      {/* +/− hints */}
      <Text pointerEvents="none" style={{ position: 'absolute', top: spacing['1'], right: spacing['2'], fontSize: typography.size.sm, color: alpha(onArt.text, 0.35) }}>+</Text>
      <Text pointerEvents="none" style={{ position: 'absolute', bottom: spacing['1'], right: spacing['2'], fontSize: typography.size.sm, color: alpha(onArt.text, 0.35) }}>−</Text>
    </View>
  );
}
