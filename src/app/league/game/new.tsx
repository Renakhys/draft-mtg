import { useRouter } from 'expo-router';
import { ScrollView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ComingSoon } from '../../../components/ComingSoon';
import { StackHeader } from '../../../components/StackHeader';
import { ThemedPressable } from '../../../components/ThemedPressable';
import { ThemedView } from '../../../components/ThemedView';
import { useTheme } from '../../../hooks/useTheme';

/** Log a league game (modal). */
export default function NewGameScreen() {
  const { spacing } = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  return (
    <ThemedView style={{ flex: 1 }}>
      <StackHeader title="Log a game" subtitle="Commander League" dismiss="close" />
      <ScrollView contentContainerStyle={{ padding: spacing['5'], paddingBottom: insets.bottom + spacing['6'], gap: spacing['4'] }}>
        <ComingSoon
          icon="create-outline"
          title="Game result"
          items={['The pod: 3 to 5 players and the seat order', 'Each player’s commander (partners included)', 'Winner and order of elimination', 'Optional notes: turns, key plays']}
        />
        <ThemedPressable label="Play it with the Tracker" variant="secondary" onPress={() => router.push('/tracker')} />
      </ScrollView>
    </ThemedView>
  );
}
