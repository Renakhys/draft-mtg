import { ScrollView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ComingSoon } from '../../../components/ComingSoon';
import { StackHeader } from '../../../components/StackHeader';
import { ThemedView } from '../../../components/ThemedView';
import { useTheme } from '../../../hooks/useTheme';

/** Create a league season (modal). */
export default function NewSeasonScreen() {
  const { spacing } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <ThemedView style={{ flex: 1 }}>
      <StackHeader title="New season" subtitle="Commander League" dismiss="close" />
      <ScrollView contentContainerStyle={{ padding: spacing['5'], paddingBottom: insets.bottom + spacing['6'], gap: spacing['4'] }}>
        <ComingSoon
          icon="calendar-outline"
          title="Season setup"
          items={['Name and dates of the season', 'Who takes part', 'Scoring: points for a win, for eliminations, bonuses']}
        />
      </ScrollView>
    </ThemedView>
  );
}
