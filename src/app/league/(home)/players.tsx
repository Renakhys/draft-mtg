import { Ionicons } from '@expo/vector-icons';
import { useQuery } from 'convex/react';
import { useRouter } from 'expo-router';
import { Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { api } from '../../../../convex/_generated/api';
import { Avatar } from '../../../components/Avatar';
import { Card } from '../../../components/Card';
import { PageHeader } from '../../../components/PageHeader';
import { ThemedText } from '../../../components/ThemedText';
import { ThemedView } from '../../../components/ThemedView';
import { useTabBar } from '../../../hooks/useTabBar';
import { useTheme } from '../../../hooks/useTheme';
import { avatarProps } from '../../../lib/player';

/** League players (the same roster as the drafts); tap one for their league profile. */
export default function LeaguePlayersScreen() {
  const { colors, spacing, size, typography } = useTheme();
  const insets = useSafeAreaInsets();
  const { bottomSpace } = useTabBar();
  const router = useRouter();
  const players = useQuery(api.players.list) ?? [];
  return (
    <ThemedView style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={{ paddingHorizontal: spacing['5'], paddingTop: insets.top + spacing['4'], paddingBottom: bottomSpace + spacing['4'], gap: spacing['5'] }}>
        <PageHeader eyebrow="COMMANDER LEAGUE" title="Players" />
        <Card>
          {players.map((p, i) => (
            <Pressable
              key={p.id}
              onPress={() => router.push({ pathname: '/league/player/[id]', params: { id: p.id } })}
              accessibilityRole="button"
              style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: spacing['3'], paddingHorizontal: spacing['4'], paddingVertical: spacing['3'], borderTopWidth: i ? size.hairline : 0, borderTopColor: colors.border, backgroundColor: pressed ? colors.surfaceElevated : 'transparent' })}
            >
              <Avatar {...avatarProps(p)} size={size.avatarMd} />
              <View style={{ flex: 1 }}>
                <ThemedText style={{ fontWeight: typography.weight.semibold }}>{p.name}</ThemedText>
                <ThemedText variant="caption">No league games yet</ThemedText>
              </View>
              <Ionicons name="chevron-forward" size={typography.size.lg} color={colors.textMuted} />
            </Pressable>
          ))}
        </Card>
      </ScrollView>
    </ThemedView>
  );
}
