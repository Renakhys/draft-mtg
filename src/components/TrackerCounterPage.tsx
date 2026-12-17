import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Text, View } from 'react-native';
import { useTheme } from '../hooks/useTheme';
import { alpha } from '../lib/color';
import type { CounterDef } from '../lib/trackerCounters';
import { ThemedText } from './ThemedText';
import { TrackerStepZones } from './TrackerStepZones';

interface Props {
  def: CounterDef;
  value: number;
  onDelta: (delta: number) => void;
  compact?: boolean;
}

/**
 * One counter (poison, energy…) in the tracker carousel. Lethal counters show
 * progress to the limit and a LETHAL badge.
 */
export function TrackerCounterPage({ def, value, onDelta, compact }: Props) {
  const { spacing, radius, typography, onArt, counterColor, size } = useTheme();
  const lethal = def.lethalAt !== undefined && value >= def.lethalAt;
  const color = lethal ? counterColor.danger : counterColor[def.field];

  return (
    <TrackerStepZones onStep={onDelta} color={color} label={def.label.toLowerCase()} horizontal={compact}>
      <View style={{ alignItems: 'center', gap: compact ? spacing['1'] : spacing['2'] }}>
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

        {/* Plain Text: ThemedText's lineHeight clips big sizes on Android */}
        <Text
          style={{
            fontSize: compact ? typography.size.display * 0.66 : typography.size.display,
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

        {def.lethalAt !== undefined && (
          <View style={{ flexDirection: 'row', gap: 2, width: compact ? 160 : 220 }}>
            {Array.from({ length: def.lethalAt }, (_, i) => (
              <View key={i} style={{ flex: 1, height: size.progress + 2, borderRadius: radius.full, backgroundColor: i < value ? color : alpha(onArt.text, 0.12) }} />
            ))}
          </View>
        )}

        {lethal && (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing['1'], paddingHorizontal: spacing['3'], paddingVertical: 2, borderRadius: radius.full, backgroundColor: color }}>
            <MaterialCommunityIcons name="skull" size={typography.size.sm} color={onArt.text} />
            <ThemedText style={{ fontSize: typography.size.xs, fontWeight: typography.weight.extrabold, letterSpacing: 2, color: onArt.text }}>LETHAL</ThemedText>
          </View>
        )}
      </View>
    </TrackerStepZones>
  );
}
