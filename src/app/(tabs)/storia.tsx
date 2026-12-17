import { useQuery } from 'convex/react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { api } from '../../../convex/_generated/api';
import { HistoryDraftCard } from '../../components/HistoryDraftCard';
import { LoadingOverlay } from '../../components/LoadingOverlay';
import { ThemedText } from '../../components/ThemedText';
import { ThemedView } from '../../components/ThemedView';
import { useTheme } from '../../hooks/useTheme';
import { useTabBar } from '../../hooks/useTabBar';

const H_PAD = 6 as const;

export default function HistoryScreen() {
  const { spacing, typography } = useTheme();
  const insets = useSafeAreaInsets();
  const { bottomSpace } = useTabBar();

  const completedData = useQuery(api.drafts.completedWithData);
  const players = useQuery(api.players.list) ?? [];
  const ready = completedData !== undefined;

  const completedDrafts = completedData ?? [];

  return (
    <ThemedView style={{ flex: 1 }}>
      <ScrollView
        contentContainerStyle={{
          paddingHorizontal: spacing[H_PAD],
          paddingTop: spacing['4'] + insets.top,
          paddingBottom: bottomSpace + spacing['4'],
          gap: spacing['5'],
        }}
        showsVerticalScrollIndicator={false}
      >
        <View style={{ gap: spacing['1'] }}>
          <ThemedText variant="caption" style={{ letterSpacing: 1.2, fontWeight: typography.weight.semibold }}>
            {completedDrafts.length === 0
              ? 'NO COMPLETED DRAFTS'
              : `${completedDrafts.length} COMPLETED DRAFT${completedDrafts.length === 1 ? '' : 'S'}`}
          </ThemedText>
          <ThemedText style={{ fontSize: typography.size['3xl'], fontWeight: typography.weight.extrabold, letterSpacing: -0.5 }}>
            History
          </ThemedText>
        </View>

        {completedDrafts.length > 0 && (
          <View style={{ gap: spacing['3'] }}>
            {completedDrafts.map(({ draft, stats, decks }) => (
              <HistoryDraftCard
                key={draft.id}
                draft={draft}
                stats={stats}
                decks={decks}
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
