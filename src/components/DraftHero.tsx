import { View } from 'react-native';
import { useTheme } from '../hooks/useTheme';
import { alpha } from '../lib/color';
import { ThemedText } from './ThemedText';

interface Props {
  name: string;
  date: number;
  players: number;
  round: number;
  totalRounds: number;
  /** false once every round has been played (draft ready to close) */
  live?: boolean;
}

/** Draft header: date, name and summary chips. */
export function DraftHero({ name, date, players, round, totalRounds, live = true }: Props) {
  const { colors, spacing, radius, size, typography } = useTheme();
  const chip = (label: string, tint?: string) => (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing['1'],
        paddingHorizontal: spacing['2'],
        paddingVertical: spacing['1'],
        borderRadius: radius.full,
        backgroundColor: tint ? alpha(tint, 0.15) : colors.surfaceElevated,
        borderWidth: size.hairline,
        borderColor: tint ? alpha(tint, 0.4) : colors.border,
      }}
    >
      {tint && <View style={{ width: size.pip - 2, height: size.pip - 2, borderRadius: radius.full, backgroundColor: tint }} />}
      <ThemedText style={{ fontSize: typography.size.xs, fontWeight: typography.weight.semibold, color: tint ?? colors.textMuted }}>
        {label}
      </ThemedText>
    </View>
  );

  return (
    <View style={{ gap: spacing['2'] }}>
      <ThemedText variant="caption" style={{ letterSpacing: 1.2, fontWeight: typography.weight.semibold }}>
        {new Date(date).toLocaleDateString('en-US', { weekday: 'long', day: 'numeric', month: 'long' }).toUpperCase()}
      </ThemedText>
      <ThemedText style={{ fontSize: typography.size['3xl'], fontWeight: typography.weight.extrabold, letterSpacing: -0.5 }}>
        {name}
      </ThemedText>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing['2'] }}>
        {live ? chip('Live', colors.success) : chip('All rounds played', colors.accent)}
        {chip(`Round ${round} of ${totalRounds}`)}
        {chip(`${players} players`)}
      </View>
    </View>
  );
}
