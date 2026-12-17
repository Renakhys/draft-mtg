import { Ionicons } from '@expo/vector-icons';
import { ActivityIndicator, Pressable, View } from 'react-native';
import { useTheme } from '../hooks/useTheme';
import { useTabBar } from '../hooks/useTabBar';
import { alpha } from '../lib/color';
import { MIN_PLAYERS, type NewDraftForm } from '../hooks/useNewDraft';
import { ThemedText } from './ThemedText';

interface Props {
  form: NewDraftForm;
  onStart: () => void;
}

/**
 * Footer: how many players are seated (one pip per required seat), the random-pairings
 * toggle (on by default; off forces the first-round matches as seated) and the start button.
 */
export function DraftStartBar({ form, onStart }: Props) {
  const { colors, spacing, radius, typography, size } = useTheme();
  const { bottomSpace } = useTabBar();
  const { count, missing, ready, randomize, setRandomize, creating } = form;
  const pips = Math.max(MIN_PLAYERS, count);

  return (
    <View style={{ paddingHorizontal: spacing['5'], paddingTop: spacing['3'], paddingBottom: bottomSpace + spacing['1'], gap: spacing['3'], backgroundColor: colors.background, borderTopWidth: size.hairline, borderTopColor: colors.border }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing['3'] }}>
        <View style={{ flex: 1, gap: spacing['1'] }}>
          <View style={{ flexDirection: 'row', gap: 3 }}>
            {Array.from({ length: pips }, (_, i) => (
              <View key={i} style={{ flex: 1, height: size.progress, borderRadius: radius.full, backgroundColor: i < count ? (ready ? colors.success : colors.accent) : colors.border }} />
            ))}
          </View>
          <ThemedText style={{ fontSize: typography.size.xs, fontWeight: typography.weight.semibold, color: ready ? colors.success : colors.textMuted }}>
            {ready ? `${count} players · ready` : `${count} of ${MIN_PLAYERS} · ${missing} more to start`}
          </ThemedText>
        </View>
        <Pressable
          onPress={() => setRandomize(!randomize)}
          accessibilityRole="switch"
          accessibilityState={{ checked: randomize }}
          accessibilityLabel="Random first-round pairings"
          style={({ pressed }) => ({
            flexDirection: 'row', alignItems: 'center', gap: spacing['1'],
            paddingHorizontal: spacing['3'], paddingVertical: spacing['2'], borderRadius: radius.full,
            backgroundColor: randomize ? alpha(colors.accent, 0.15) : colors.surface,
            borderWidth: size.hairline, borderColor: randomize ? alpha(colors.accent, 0.5) : colors.border,
            opacity: pressed ? 0.7 : 1,
          })}
        >
          <Ionicons name="shuffle" size={typography.size.md} color={randomize ? colors.accent : colors.textMuted} />
          <ThemedText style={{ fontSize: typography.size.xs, fontWeight: typography.weight.bold, color: randomize ? colors.accent : colors.textMuted }}>
            {randomize ? 'Random pairings' : 'Pairings as seated'}
          </ThemedText>
        </Pressable>
      </View>
      <Pressable
        onPress={onStart}
        disabled={!ready || creating}
        accessibilityRole="button"
        style={({ pressed }) => ({
          flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing['2'],
          paddingVertical: spacing['4'], borderRadius: radius.lg, borderCurve: 'continuous',
          backgroundColor: ready ? colors.accent : colors.surfaceElevated,
          opacity: pressed ? 0.8 : 1,
        })}
      >
        {creating ? <ActivityIndicator color={colors.textInverse} /> : (
          <>
            <Ionicons name={ready ? 'play' : 'people'} size={typography.size.lg} color={ready ? colors.textInverse : colors.textMuted} />
            <ThemedText style={{ fontSize: typography.size.lg, fontWeight: typography.weight.extrabold, color: ready ? colors.textInverse : colors.textMuted }}>
              {ready ? 'Start draft' : `Pick ${missing} more player${missing === 1 ? '' : 's'}`}
            </ThemedText>
          </>
        )}
      </Pressable>
    </View>
  );
}
