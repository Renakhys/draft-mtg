import { MaterialCommunityIcons } from '@expo/vector-icons';
import { View } from 'react-native';
import { useTheme } from '../hooks/useTheme';
import { alpha } from '../lib/color';
import { COMMANDER_LETHAL } from '../lib/trackerCounters';
import type { PanelBackground } from '../types/lifeTracker';
import { PlayerBgThumb } from './PlayerBgThumb';
import { ThemedText } from './ThemedText';
import { TrackerMiniCounter } from './TrackerMiniCounter';

export interface CommanderSource {
  key: string;
  playerName: string;
  background: PanelBackground;
  /** 0 or 1; `partners` tells whether the label needs the number. */
  commanderIndex: number;
  partners: boolean;
}

interface Props {
  sources: CommanderSource[];
  damage: Record<string, number>;
  onDelta: (sourceKey: string, delta: number) => void;
  compact?: boolean;
}

/** Commander damage taken from every opponent's commander, one tile each (21 from one = loss). */
export function TrackerCommanderPage({ sources, damage, onDelta, compact }: Props) {
  const { spacing, typography, onArt, counterColor, size } = useTheme();
  const cols = compact ? sources.length : Math.min(3, sources.length);
  const rows = Math.ceil(sources.length / cols);
  const tileH = compact ? 112 : rows > 1 ? 120 : 150;

  return (
    <View style={{ flex: 1, justifyContent: 'center', gap: compact ? spacing['2'] : spacing['3'], paddingHorizontal: compact ? spacing['10'] : spacing['4'] /* compact: clear the centre toolbar */ }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing['2'] }}>
        <MaterialCommunityIcons name="sword-cross" size={typography.size.md} color={counterColor.cmdDamage} />
        <ThemedText style={{ fontSize: typography.size.xs, fontWeight: typography.weight.extrabold, letterSpacing: 3, color: alpha(onArt.text, 0.75) }}>
          COMMANDER DAMAGE
        </ThemedText>
      </View>
      {Array.from({ length: rows }, (_, r) => (
        <View key={r} style={{ flexDirection: 'row', gap: spacing['2'] }}>
          {sources.slice(r * cols, r * cols + cols).map((s) => (
            <TrackerMiniCounter
              key={s.key}
              title={s.partners ? `${s.playerName} · ${s.commanderIndex + 1}` : s.playerName}
              subtitle={compact ? undefined : `of ${COMMANDER_LETHAL}`}
              leading={<PlayerBgThumb background={s.background} size={size.avatarSm / 2 + 2} />}
              value={damage[s.key] ?? 0}
              color={counterColor.cmdDamage}
              lethalAt={COMMANDER_LETHAL}
              onDelta={(d) => onDelta(s.key, d)}
              height={tileH}
            />
          ))}
          {/* keep tile widths equal on a short last row */}
          {Array.from({ length: cols - sources.slice(r * cols, r * cols + cols).length }, (_, i) => <View key={`pad${i}`} style={{ flex: 1 }} />)}
        </View>
      ))}
    </View>
  );
}
