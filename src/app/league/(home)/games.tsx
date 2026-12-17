import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Pressable, ScrollView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { EmptyState } from '../../../components/EmptyState';
import { PageHeader } from '../../../components/PageHeader';
import { ThemedView } from '../../../components/ThemedView';
import { useTabBar } from '../../../hooks/useTabBar';
import { useTheme } from '../../../hooks/useTheme';

/** Games of the season, newest first (placeholder until games can be logged). */
export default function LeagueGamesScreen() {
  const { colors, spacing, radius, size, typography } = useTheme();
  const insets = useSafeAreaInsets();
  const { bottomSpace } = useTabBar();
  const router = useRouter();
  const logGame = () => router.push('/league/game/new');
  return (
    <ThemedView style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={{ paddingHorizontal: spacing['5'], paddingTop: insets.top + spacing['4'], paddingBottom: bottomSpace + spacing['4'], gap: spacing['5'] }}>
        <PageHeader
          eyebrow="COMMANDER LEAGUE"
          title="Games"
          trailing={
            <Pressable
              onPress={logGame}
              accessibilityRole="button"
              accessibilityLabel="Log a game"
              style={({ pressed }) => ({ width: size.avatarMd + 4, height: size.avatarMd + 4, borderRadius: radius.full, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.accent, opacity: pressed ? 0.8 : 1 })}
            >
              <Ionicons name="add" size={typography.size['2xl']} color={colors.textInverse} />
            </Pressable>
          }
        />
        <EmptyState
          icon="albums-outline"
          title="No games logged"
          body="Every game of the season shows up here: who played, with which commander, and who won."
          action={{ label: 'Log a game', onPress: logGame }}
        />
      </ScrollView>
    </ThemedView>
  );
}
