import { useRouter } from 'expo-router';
import { ScrollView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { EmptyState } from '../../../components/EmptyState';
import { PageHeader } from '../../../components/PageHeader';
import { ThemedView } from '../../../components/ThemedView';
import { useTabBar } from '../../../hooks/useTabBar';
import { useTheme } from '../../../hooks/useTheme';

/** League home: the current season's standings (placeholder until seasons exist). */
export default function LeagueStandingsScreen() {
  const { spacing } = useTheme();
  const insets = useSafeAreaInsets();
  const { bottomSpace } = useTabBar();
  const router = useRouter();
  return (
    <ThemedView style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={{ paddingHorizontal: spacing['5'], paddingTop: insets.top + spacing['4'], paddingBottom: bottomSpace + spacing['4'], gap: spacing['5'] }}>
        <PageHeader eyebrow="COMMANDER LEAGUE" title="Standings" />
        <EmptyState
          icon="trophy-outline"
          title="No season yet"
          body="Start a season to track Commander games, points and standings for your group."
          action={{ label: 'Start a season', onPress: () => router.push('/league/season/new') }}
        />
      </ScrollView>
    </ThemedView>
  );
}
