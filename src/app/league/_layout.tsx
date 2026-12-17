import { Stack } from 'expo-router';

/**
 * Commander League area. `(home)` holds the carousel pages (standings, games, players);
 * the other screens open on top of it — creation flows as modals.
 */
export default function LeagueLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="(home)" />
      <Stack.Screen name="season/new" options={{ presentation: 'modal' }} />
      <Stack.Screen name="game/new" options={{ presentation: 'modal' }} />
      <Stack.Screen name="game/[id]" />
      <Stack.Screen name="player/[id]" />
    </Stack>
  );
}
