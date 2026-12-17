import { MaterialCommunityIcons } from '@expo/vector-icons';
import { View } from 'react-native';
import { useTheme } from '../hooks/useTheme';
import { alpha } from '../lib/color';
import { castsOf } from '../store/lifeTrackerStore';
import { COMMANDER_LETHAL, COUNTER_DEFS, maxCommanderDamage, type CounterIcon } from '../lib/trackerCounters';
import type { PlayerState, SecondaryCounterField } from '../types/lifeTracker';
import { ThemedText } from './ThemedText';

/**
 * Compact chips under the life total for every counter that isn't zero, so poison,
 * commander damage etc. stay visible without opening the counters carousel.
 */
export function TrackerCounterChips({ player, enabled, ringEnabled, commander }: {
  player: PlayerState;
  /** Only trackers switched on for this player get a chip. */
  enabled: Set<SecondaryCounterField>;
  ringEnabled: boolean;
  /** Commander games: also show the worst commander damage and the casts. */
  commander?: boolean;
}) {
  const { spacing, radius, typography, onArt, counterColor, medal, size } = useTheme();
  const ring = ringEnabled ? (player.ringLevel ?? 0) : 0;

  type Chip = { key: string; icon: CounterIcon | 'ring'; color: string; text: string; label: string };
  const chips: Chip[] = COUNTER_DEFS.flatMap((d): Chip[] => {
    const v = (player[d.field] as number | undefined) ?? 0;
    if (v <= 0 || !enabled.has(d.field)) return [];
    const lethal = d.lethalAt !== undefined && v >= d.lethalAt;
    return [{ key: d.field, icon: d.icon, color: lethal ? counterColor.danger : counterColor[d.field], text: d.lethalAt ? `${v}/${d.lethalAt}` : String(v), label: d.label }];
  });
  if (commander) {
    const worst = maxCommanderDamage(player);
    if (worst > 0) {
      chips.unshift({ key: 'cmd', icon: 'sword-cross', color: worst >= COMMANDER_LETHAL ? counterColor.danger : counterColor.cmdDamage, text: `${worst}/${COMMANDER_LETHAL}`, label: 'Highest commander damage' });
    }
    const casts = castsOf(player).reduce((a, b) => a + b, 0);
    if (casts > 0) chips.push({ key: 'casts', icon: 'shield-crown', color: counterColor.commanderCasts, text: String(casts), label: 'Commander casts' });
  }
  if (ring > 0) chips.push({ key: 'ringLevel', icon: 'ring', color: medal.gold, text: `${ring}/4`, label: 'Ring level' });
  if (chips.length === 0) return null;

  return (
    <View pointerEvents="none" style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: spacing['2'] }}>
      {chips.map((c) => (
        <View
          key={c.key}
          accessibilityLabel={`${c.label} ${c.text}`}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: spacing['1'],
            paddingHorizontal: spacing['2'] + 2,
            paddingVertical: spacing['1'],
            borderRadius: radius.full,
            borderWidth: size.hairline,
            borderColor: alpha(c.color, 0.6),
            backgroundColor: alpha(onArt.scrim, 0.55),
          }}
        >
          <MaterialCommunityIcons name={c.icon} size={typography.size.sm} color={c.color} />
          <ThemedText style={{ fontSize: typography.size.sm, fontWeight: typography.weight.extrabold, color: onArt.text, fontVariant: ['tabular-nums'] }}>
            {c.text}
          </ThemedText>
        </View>
      ))}
    </View>
  );
}
