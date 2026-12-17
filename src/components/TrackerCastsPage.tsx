import { MaterialCommunityIcons } from '@expo/vector-icons';
import { View } from 'react-native';
import { useTheme } from '../hooks/useTheme';
import { alpha } from '../lib/color';
import { ThemedText } from './ThemedText';
import { TrackerMiniCounter } from './TrackerMiniCounter';

/** How many times each of this player's commanders was cast, with the tax for the next cast. */
export function TrackerCastsPage({ casts, onDelta, compact }: {
  casts: number[];
  onDelta: (commanderIndex: number, delta: number) => void;
  compact?: boolean;
}) {
  const { spacing, typography, onArt, counterColor } = useTheme();
  return (
    <View style={{ flex: 1, justifyContent: 'center', paddingBottom: spacing['8'] /* page dots */, gap: compact ? spacing['2'] : spacing['3'], paddingHorizontal: compact ? spacing['10'] : spacing['6'] /* compact: clear the centre toolbar */ }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing['2'] }}>
        <MaterialCommunityIcons name="shield-crown" size={typography.size.md} color={counterColor.commanderCasts} />
        <ThemedText style={{ fontSize: typography.size.xs, fontWeight: typography.weight.extrabold, letterSpacing: 3, color: alpha(onArt.text, 0.75) }}>
          COMMANDER CASTS
        </ThemedText>
      </View>
      <View style={{ flexDirection: 'row', gap: spacing['2'] }}>
        {casts.map((n, i) => (
          <TrackerMiniCounter
            key={i}
            title={casts.length > 1 ? `Commander ${i + 1}` : 'Commander'}
            subtitle={`Next cast +${2 * n}`}
            value={n}
            color={counterColor.commanderCasts}
            onDelta={(d) => onDelta(i, d)}
            height={compact ? 104 : 150}
          />
        ))}
      </View>
    </View>
  );
}
