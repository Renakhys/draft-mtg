import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useHoldRepeat } from '../hooks/useHoldRepeat';
import { useTheme } from '../hooks/useTheme';
import { alpha } from '../lib/color';
import type { CounterDef } from '../lib/trackerCounters';
import { ThemedText } from './ThemedText';
import { TrackerChevron } from './TrackerChevron';

interface Props {
  def: CounterDef;
  value: number;
  onDelta: (delta: number) => void;
}

/**
 * One counter (poison, commander damage…) in the tracker carousel: top half adds,
 * bottom half removes, long press repeats. Lethal counters show progress to the limit.
 */
export function TrackerCounterPage({ def, value, onDelta }: Props) {
  const { spacing, radius, typography, onArt, counterColor, size } = useTheme();
  const hold = useHoldRepeat(onDelta);
  const lethal = def.lethalAt !== undefined && value >= def.lethalAt;
  const color = lethal ? counterColor.danger : counterColor[def.field];

  const zone = (delta: number) => (
    <Pressable
      style={({ pressed }) => ({ flex: 1, backgroundColor: pressed ? alpha(color, 0.08) : 'transparent' })}
      onPress={() => hold.tap(delta)}
      onLongPress={() => hold.start(delta)}
      onPressOut={hold.stop}
      delayLongPress={300}
      accessibilityRole="button"
      accessibilityLabel={`${delta > 0 ? 'Add' : 'Remove'} ${def.label.toLowerCase()}`}
    />
  );

  return (
    <View style={{ flex: 1 }}>
      {zone(1)}
      {zone(-1)}

      <View
        pointerEvents="none"
        style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'space-between', paddingTop: spacing['8'], paddingBottom: spacing['3'] }]}
      >
        <TrackerChevron dir="up" />

        <View style={{ alignItems: 'center', gap: spacing['2'] }}>
          {/* Icon + caption */}
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing['2'] }}>
            <View
              style={{
                width: size.avatarSm,
                height: size.avatarSm,
                borderRadius: radius.full,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: alpha(color, 0.18),
                borderWidth: size.hairline,
                borderColor: alpha(color, 0.55),
              }}
            >
              <MaterialCommunityIcons name={def.icon} size={typography.size.md} color={color} />
            </View>
            <ThemedText style={{ fontSize: typography.size.xs, fontWeight: typography.weight.extrabold, letterSpacing: 3, color: alpha(onArt.text, 0.75) }}>
              {def.label.toUpperCase()}
            </ThemedText>
          </View>

          {/* Value (plain Text: ThemedText's lineHeight clips big sizes on Android) */}
          <Text
            style={{
              fontSize: typography.size.display,
              fontWeight: typography.weight.extrabold,
              letterSpacing: -2,
              color: lethal ? color : onArt.text,
              textShadowColor: alpha(color, 0.55),
              textShadowRadius: 24,
              fontVariant: ['tabular-nums'],
            }}
          >
            {value}
            {def.lethalAt !== undefined && (
              <Text style={{ fontSize: typography.size['2xl'], color: alpha(onArt.text, 0.4), letterSpacing: 0 }}>
                {' '}/ {def.lethalAt}
              </Text>
            )}
          </Text>

          {/* Progress to the lethal threshold */}
          {def.lethalAt !== undefined && (
            <View style={{ flexDirection: 'row', gap: 2, width: 220 }}>
              {Array.from({ length: def.lethalAt }, (_, i) => (
                <View
                  key={i}
                  style={{
                    flex: 1,
                    height: size.progress + 2,
                    borderRadius: radius.full,
                    backgroundColor: i < value ? color : alpha(onArt.text, 0.12),
                  }}
                />
              ))}
            </View>
          )}

          {lethal ? (
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: spacing['1'],
                paddingHorizontal: spacing['3'],
                paddingVertical: spacing['1'],
                borderRadius: radius.full,
                backgroundColor: color,
              }}
            >
              <MaterialCommunityIcons name="skull" size={typography.size.sm} color={onArt.text} />
              <ThemedText style={{ fontSize: typography.size.xs, fontWeight: typography.weight.extrabold, letterSpacing: 2, color: onArt.text }}>
                LETHAL
              </ThemedText>
            </View>
          ) : (
            def.note && (
              <ThemedText style={{ fontSize: typography.size.sm, fontWeight: typography.weight.semibold, color: alpha(color, 0.9) }}>
                {def.note(value)}
              </ThemedText>
            )
          )}
        </View>

        <TrackerChevron dir="down" />
      </View>
    </View>
  );
}
