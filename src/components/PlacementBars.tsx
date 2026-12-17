import { View } from 'react-native';
import { useTheme } from '../hooks/useTheme';
import type { PlayerStats } from '../lib/playerStats';
import { ThemedText } from './ThemedText';
import { WinBar } from './WinBar';

/** Placements histogram with medal colours instead of emoji. */
export function PlacementBars({ stats }: { stats: PlayerStats }) {
  const { colors, spacing, radius, size, typography, medal } = useTheme();
  const medals = [medal.gold, medal.silver, medal.bronze];
  const entries = Object.entries(stats.placements).sort(([a], [b]) => +a - +b);
  const max = Math.max(1, ...entries.map(([, n]) => n));
  return (
    <View style={{ gap: spacing['2'] }}>
      {entries.map(([rank, n]) => {
        const m = medals[+rank - 1];
        return (
          <View key={rank} style={{ flexDirection: 'row', alignItems: 'center', gap: spacing['3'] }}>
            <View
              style={{
                width: size.avatarSm - spacing['1'],
                height: size.avatarSm - spacing['1'],
                borderRadius: radius.full,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: m ?? colors.surfaceElevated,
              }}
            >
              <ThemedText style={{ fontSize: typography.size.xs, fontWeight: typography.weight.extrabold, color: m ? colors.textInverse : colors.textMuted }}>{rank}</ThemedText>
            </View>
            <WinBar rate={n / max} color={m ?? colors.textMuted} height={size.progress * 2} />
            <ThemedText style={{ width: spacing['8'], textAlign: 'right', fontWeight: typography.weight.bold, color: m ?? colors.textMuted }}>{n}×</ThemedText>
          </View>
        );
      })}
    </View>
  );
}
