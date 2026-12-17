import { View } from 'react-native';
import { useTheme } from '../hooks/useTheme';
import { alpha } from '../lib/color';
import { ThemedText } from './ThemedText';

interface Props {
  round: number;
  totalRounds: number;
  reported: number;
  matches: number;
}

/** Current-round header: round steps and a "results entered" bar. */
export function RoundProgress({ round, totalRounds, reported, matches }: Props) {
  const { colors, spacing, radius, size, typography } = useTheme();
  const done = matches > 0 && reported === matches;
  const steps = Array.from({ length: totalRounds }, (_, i) => i + 1);

  return (
    <View style={{ gap: spacing['2'] }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <ThemedText style={{ fontSize: typography.size.lg, fontWeight: typography.weight.bold }}>
          Round {round}
          <ThemedText style={{ fontSize: typography.size.lg, color: colors.textMuted }}> / {totalRounds}</ThemedText>
        </ThemedText>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing['1'] }}>
          {steps.map((s) => {
            const past = s < round;
            const current = s === round;
            return (
              <View key={s} style={{ flexDirection: 'row', alignItems: 'center', gap: spacing['1'] }}>
                {s > 1 && (
                  <View style={{ width: spacing['3'], height: 2, backgroundColor: past || current ? colors.primary : colors.border }} />
                )}
                <View
                  style={{
                    width: size.avatarSm - spacing['2'],
                    height: size.avatarSm - spacing['2'],
                    borderRadius: radius.full,
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: past ? colors.primary : current ? alpha(colors.primary, 0.18) : 'transparent',
                    borderWidth: 2,
                    borderColor: past || current ? colors.primary : colors.border,
                  }}
                >
                  <ThemedText
                    style={{
                      fontSize: typography.size.xs,
                      fontWeight: typography.weight.bold,
                      color: past ? colors.primaryText : current ? colors.primary : colors.textMuted,
                    }}
                  >
                    {past ? '✓' : s}
                  </ThemedText>
                </View>
              </View>
            );
          })}
        </View>
      </View>

      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing['2'] }}>
        <View style={{ flex: 1, height: size.progress, borderRadius: radius.full, backgroundColor: colors.border, overflow: 'hidden' }}>
          <View
            style={{
              width: `${matches === 0 ? 0 : (reported / matches) * 100}%`,
              height: '100%',
              backgroundColor: done ? colors.success : colors.primary,
            }}
          />
        </View>
        <ThemedText variant="caption" style={{ color: done ? colors.success : colors.textMuted }}>
          {done ? 'All results in' : `${reported}/${matches} results`}
        </ThemedText>
      </View>
    </View>
  );
}
