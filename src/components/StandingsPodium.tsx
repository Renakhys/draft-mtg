import { Pressable, View } from 'react-native';
import { useTheme } from '../hooks/useTheme';
import { alpha } from '../lib/color';
import type { StandingsRow } from '../lib/draftEngine';
import type { DraftDeck, Player } from '../types/types';
import { DeckPips } from './DeckPips';
import { PlayerArt } from './PlayerArt';
import { ThemedText } from './ThemedText';

interface Props {
  /** The top three rows of the standings (fewer is fine). */
  rows: StandingsRow[];
  players: Map<string, Player>;
  decks: DraftDeck[];
  selectedId?: string | null;
  onSelect?: (playerId: string) => void;
}

const record = (r: StandingsRow) => `${r.matchWins}-${r.matchDraws}-${r.matchLosses}`;
// Card heights by rank: 1st tallest
const HEIGHTS = [168, 140, 124] as const;

/** Podium of art cards for the top three players (shown 2nd, 1st, 3rd). */
export function StandingsPodium({ rows, players, decks, selectedId, onSelect }: Props) {
  const { colors, spacing, radius, size, typography, medal } = useTheme();
  const medals = [medal.gold, medal.silver, medal.bronze];
  const podium = [rows[1], rows[0], rows[2]].filter(Boolean);

  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: spacing['2'] }}>
      {podium.map((r) => {
        const color = medals[r.rank - 1] ?? colors.border;
        const p = players.get(r.playerId);
        const selected = selectedId === r.playerId;
        return (
          <Pressable
            key={r.playerId}
            onPress={() => onSelect?.(r.playerId)}
            accessibilityRole="button"
            accessibilityState={{ selected }}
            accessibilityLabel={`${p?.name ?? 'Player'}, rank ${r.rank}, ${r.points} points`}
            style={({ pressed }) => ({
              flex: r.rank === 1 ? 1.15 : 1,
              height: HEIGHTS[r.rank - 1] ?? HEIGHTS[2],
              borderRadius: radius.lg,
              borderCurve: 'continuous',
              overflow: 'hidden',
              backgroundColor: colors.surfaceElevated,
              borderWidth: r.rank === 1 || selected ? 2 : size.hairline + 0.5,
              borderColor: selected ? colors.primary : color,
              justifyContent: 'space-between',
              padding: spacing['2'],
              opacity: pressed ? 0.85 : 1,
            })}
          >
            <PlayerArt player={p} fade="toBottom" fadeTo={colors.surfaceElevated} />
            <View
              style={{
                alignSelf: 'flex-start',
                width: size.avatarSm - spacing['1'],
                height: size.avatarSm - spacing['1'],
                borderRadius: radius.full,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: color,
                boxShadow: `0 2px 6px ${alpha('#000000', 0.5)}`,
              }}
            >
              <ThemedText style={{ fontSize: typography.size.sm, fontWeight: typography.weight.extrabold, color: colors.textInverse }}>
                {r.rank}
              </ThemedText>
            </View>
            <View style={{ gap: 2 }}>
              <ThemedText numberOfLines={1} style={{ fontSize: typography.size.sm, fontWeight: typography.weight.bold }}>
                {p?.name ?? '?'}
              </ThemedText>
              <DeckPips deck={decks.find((d) => d.player_id === r.playerId)} />
              <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' }}>
                <ThemedText style={{ fontSize: typography.size['2xl'], fontWeight: typography.weight.extrabold, color }}>
                  {r.points}
                </ThemedText>
                <ThemedText variant="caption">{record(r)}</ThemedText>
              </View>
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}
