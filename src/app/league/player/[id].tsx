import { useQuery } from 'convex/react';
import { useLocalSearchParams } from 'expo-router';
import { ScrollView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { api } from '../../../../convex/_generated/api';
import { ComingSoon } from '../../../components/ComingSoon';
import { StackHeader } from '../../../components/StackHeader';
import { ThemedView } from '../../../components/ThemedView';
import { useTheme } from '../../../hooks/useTheme';

/** A player's league profile. */
export default function LeaguePlayerScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { spacing } = useTheme();
  const insets = useSafeAreaInsets();
  const player = (useQuery(api.players.list) ?? []).find((p) => p.id === id);
  return (
    <ThemedView style={{ flex: 1 }}>
      <StackHeader title={player?.name ?? 'Player'} subtitle="Commander League" />
      <ScrollView contentContainerStyle={{ padding: spacing['5'], paddingBottom: insets.bottom + spacing['6'], gap: spacing['4'] }}>
        <ComingSoon icon="person-outline" title="League profile" items={['Points and position in the season', 'Commanders played and their win rate', 'Last games']} />
      </ScrollView>
    </ThemedView>
  );
}
