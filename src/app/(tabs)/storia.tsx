import { useEffect, useState } from 'react';
import { RefreshControl, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { HistoryDraftCard } from '../../components/HistoryDraftCard';
import { LoadingOverlay } from '../../components/LoadingOverlay';
import { ThemedText } from '../../components/ThemedText';
import { ThemedView } from '../../components/ThemedView';
import { useTheme } from '../../hooks/useTheme';
import { useDraftStore } from '../../store/draftStore';
import { usePlayerStore } from '../../store/playerStore';

const H_PAD = 6 as const;

export default function StoriaScreen() {
  const { spacing, colors } = useTheme();
  const insets = useSafeAreaInsets();

  const { drafts, playerStats, decks, fetchDrafts, fetchCompletedDraftStats } = useDraftStore();
  const { players, fetchPlayers } = usePlayerStore();

  const [refreshing, setRefreshing] = useState(false);
  const [ready, setReady] = useState(false);

  const load = async () => {
    await fetchDrafts();
    await fetchCompletedDraftStats();
  };

  useEffect(() => {
    Promise.all([load(), fetchPlayers()]).then(() => setReady(true));
  }, []);

  const handleRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const completedDrafts = drafts.filter((d) => d.completed);

  return (
    <ThemedView style={{ flex: 1 }}>
      <ScrollView
        contentContainerStyle={{
          paddingHorizontal: spacing[H_PAD],
          paddingTop: spacing['4'] + insets.top,
          paddingBottom: spacing['10'],
          gap: spacing['5'],
        }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor={colors.primary}
          />
        }
      >
        <View style={{ gap: spacing['1'] }}>
          <ThemedText variant="title">Storico</ThemedText>
          <ThemedText variant="muted">
            {completedDrafts.length === 0
              ? 'Nessun draft completato'
              : `${completedDrafts.length} draft completat${completedDrafts.length === 1 ? 'o' : 'i'}`}
          </ThemedText>
        </View>

        {completedDrafts.length === 0 ? null : (
          <View style={{ gap: spacing['3'] }}>
            {completedDrafts.map((draft) => (
              <HistoryDraftCard
                key={draft.id}
                draft={draft}
                stats={playerStats[draft.id] ?? []}
                decks={decks[draft.id] ?? []}
                players={players}
              />
            ))}
          </View>
        )}
      </ScrollView>
      <LoadingOverlay visible={!ready} />
    </ThemedView>
  );
}
