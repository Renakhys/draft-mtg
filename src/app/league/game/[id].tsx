import { useLocalSearchParams } from 'expo-router';
import { ScrollView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ComingSoon } from '../../../components/ComingSoon';
import { StackHeader } from '../../../components/StackHeader';
import { ThemedView } from '../../../components/ThemedView';
import { useTheme } from '../../../hooks/useTheme';

/** One league game: pod, commanders, result. */
export default function GameDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { spacing } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <ThemedView style={{ flex: 1 }}>
      <StackHeader title="Game" subtitle={`Commander League · ${id}`} />
      <ScrollView contentContainerStyle={{ padding: spacing['5'], paddingBottom: insets.bottom + spacing['6'], gap: spacing['4'] }}>
        <ComingSoon icon="albums-outline" title="Game details" items={['Players with their commander art', 'Final placings and points earned', 'Edit or delete the game']} />
      </ScrollView>
    </ThemedView>
  );
}
