import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { Pressable, View } from 'react-native';
import { useTheme } from '../hooks/useTheme';
import { alpha } from '../lib/color';
import { COUNTER_DEFS, type CounterIcon } from '../lib/trackerCounters';
import type { SecondaryCounterField } from '../types/lifeTracker';
import { ThemedText } from './ThemedText';

interface Props {
  enabledCounters: Set<SecondaryCounterField>;
  onToggle: (field: SecondaryCounterField) => void;
  ringEnabled: boolean;
  onToggleRing: () => void;
  monarchEnabled: boolean;
  onToggleMonarch: () => void;
  /** Panel width as the player reads it. */
  width: number;
  /** Compact panels: 3 columns, no check mark. */
  compact?: boolean;
}

/** Choose which trackers appear in this player's carousel: a 2-column grid of toggle tiles. */
export function TrackerSettingsPage(p: Props) {
  const { spacing, typography, onArt, counterColor, medal } = useTheme();
  const cols = p.compact ? 3 : 2;
  const gap = spacing['2'];
  const pad = p.compact ? spacing['10'] : spacing['6']; // compact: clear the centre toolbar
  const tileW = Math.floor((p.width - pad * 2 - gap * (cols - 1)) / cols);

  const tiles: { key: string; icon: CounterIcon | 'ring' | 'crown'; label: string; color: string; on: boolean; onPress: () => void; note?: string }[] = [
    ...COUNTER_DEFS.map((d) => ({
      key: d.field, icon: d.icon, label: d.label, color: counterColor[d.field],
      on: p.enabledCounters.has(d.field), onPress: () => p.onToggle(d.field),
    })),
    { key: 'ring', icon: 'ring', label: 'The Ring', color: medal.gold, on: p.ringEnabled, onPress: p.onToggleRing },
    { key: 'monarch', icon: 'crown', label: 'Monarch', color: medal.gold, on: p.monarchEnabled, onPress: p.onToggleMonarch, note: 'both players' },
  ];

  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', paddingBottom: spacing['8'] /* page dots */, gap: p.compact ? spacing['2'] : spacing['3'] }}>
      <ThemedText style={{ fontSize: typography.size.xs, fontWeight: typography.weight.extrabold, letterSpacing: 3, color: alpha(onArt.text, 0.6) }}>
        TRACKERS
      </ThemedText>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap, paddingHorizontal: pad }}>
        {tiles.map(({ key, ...t }) => <Tile key={key} {...t} width={tileW} compact={p.compact} />)}
      </View>
    </View>
  );
}

function Tile({ icon, label, color, on, onPress, note, width, compact }: {
  icon: CounterIcon | 'ring' | 'crown'; label: string; color: string; on: boolean; onPress: () => void; note?: string; width: number; compact?: boolean;
}) {
  const { spacing, radius, typography, onArt, size } = useTheme();
  return (
    <Pressable
      onPress={() => { onPress(); Haptics.selectionAsync(); }}
      accessibilityRole="switch"
      accessibilityState={{ checked: on }}
      accessibilityLabel={label}
      style={({ pressed }) => ({
        width,
        minHeight: compact ? 44 : 48,
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing['2'],
        paddingHorizontal: spacing['2'],
        borderRadius: radius.md,
        borderCurve: 'continuous',
        borderWidth: size.hairline,
        borderColor: on ? alpha(color, 0.6) : alpha(onArt.text, 0.12),
        backgroundColor: on ? alpha(color, 0.16) : alpha(onArt.text, 0.04),
        opacity: pressed ? 0.7 : 1,
      })}
    >
      <View
        style={{
          width: size.avatarSm,
          height: size.avatarSm,
          borderRadius: radius.full,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: on ? alpha(color, 0.25) : alpha(onArt.text, 0.06),
        }}
      >
        <MaterialCommunityIcons name={icon} size={typography.size.md} color={on ? color : alpha(onArt.text, 0.4)} />
      </View>
      <View style={{ flex: 1 }}>
        <ThemedText numberOfLines={compact ? 1 : 2} style={{ fontSize: compact ? typography.size.xs : typography.size.sm, lineHeight: 16, fontWeight: typography.weight.semibold, color: on ? onArt.text : alpha(onArt.text, 0.55) }}>
          {label}
        </ThemedText>
        {note && !compact && <ThemedText style={{ fontSize: typography.size.xs, lineHeight: 14, color: alpha(onArt.text, 0.4) }}>{note}</ThemedText>}
      </View>
      {!compact && <Ionicons name={on ? 'checkmark-circle' : 'ellipse-outline'} size={typography.size.lg} color={on ? color : alpha(onArt.text, 0.25)} />}
    </Pressable>
  );
}
