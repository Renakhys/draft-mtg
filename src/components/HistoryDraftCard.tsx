import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { Avatar } from './Avatar';
import { MTG_COLORS } from './DeckColorPicker';
import { StandingsRow } from './StandingsRow';
import { ThemedText } from './ThemedText';
import { ThemedView } from './ThemedView';
import { useTheme } from '../hooks/useTheme';
import type { Draft, DraftDeck, DraftPlayerStats, Player } from '../types/types';

interface Props {
  draft: Draft;
  stats: DraftPlayerStats[];
  decks: DraftDeck[];
  players: Player[];
}

export function HistoryDraftCard({ draft, stats, decks, players }: Props) {
  const { colors, spacing, radius, shadow } = useTheme();
  const [expanded, setExpanded] = useState(false);

  const playerMap = new Map(players.map((p) => [p.id, p]));
  const deckMap = new Map(decks.map((d) => [d.player_id, d]));
  const sorted = [...stats].sort((a, b) => a.rank - b.rank);

  const date = new Date(draft.created_at).toLocaleDateString('en-US', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

  return (
    <ThemedView
      variant="surface"
      style={{
        borderRadius: radius.xl,
        borderWidth: 1,
        borderColor: colors.border,
        overflow: 'hidden',
        ...shadow.sm,
      }}
    >
      {/* Header */}
      <Pressable
        onPress={() => setExpanded((v) => !v)}
        style={({ pressed }) => ({
          flexDirection: 'row',
          alignItems: 'center',
          paddingHorizontal: spacing['4'],
          paddingVertical: spacing['4'],
          backgroundColor: pressed ? colors.surfaceElevated : 'transparent',
          gap: spacing['3'],
        })}
      >
        <View style={{ flex: 1 }}>
          <ThemedText style={{ fontSize: 15, fontWeight: '700' }}>{draft.name}</ThemedText>
          <ThemedText style={{ fontSize: 12, color: colors.textMuted, marginTop: 2 }}>{date}</ThemedText>
        </View>
        <View
          style={{
            paddingHorizontal: spacing['2'],
            paddingVertical: 2,
            borderRadius: radius.full,
            backgroundColor: colors.surfaceElevated,
            borderWidth: 1,
            borderColor: colors.borderStrong,
          }}
        >
          <ThemedText style={{ fontSize: 11, fontWeight: '600', color: colors.textMuted }}>
            {draft.player_ids.length} player{draft.player_ids.length === 1 ? '' : 's'}
          </ThemedText>
        </View>
        <Ionicons name={expanded ? 'chevron-down' : 'chevron-forward'} size={14} color={colors.borderStrong} />
      </Pressable>

      {/* Winner preview — always visible */}
      {sorted.length > 0 && (() => {
        const winner = sorted[0];
        const name = playerMap.get(winner.player_id)?.name ?? '?';
        const deck = deckMap.get(winner.player_id);
        return (
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              paddingHorizontal: spacing['4'],
              paddingBottom: expanded ? 0 : spacing['3'],
              gap: spacing['2'],
            }}
          >
            <Ionicons name="trophy" size={14} color={colors.accent} />
            <Avatar
              name={name}
              avatarUrl={playerMap.get(winner.player_id)?.profile_customization?.avatar_url}
              cropX={playerMap.get(winner.player_id)?.profile_customization?.crop_x}
              cropY={playerMap.get(winner.player_id)?.profile_customization?.crop_y}
              cropScale={playerMap.get(winner.player_id)?.profile_customization?.crop_scale}
              imgW={playerMap.get(winner.player_id)?.profile_customization?.img_w}
              imgH={playerMap.get(winner.player_id)?.profile_customization?.img_h}
              size={24}
            />
            <ThemedText style={{ fontSize: 13, fontWeight: '700', color: colors.accent }}>{name}</ThemedText>
            {deck && (
              <View style={{ flexDirection: 'row', gap: 3 }}>
                {MTG_COLORS.filter(({ field }) => deck[field]).map(({ field, bg }) => (
                  <View key={field} style={{ width: 8, height: 8, borderRadius: 8, backgroundColor: bg }} />
                ))}
              </View>
            )}
            <ThemedText style={{ fontSize: 12, color: colors.textMuted, marginLeft: 'auto' }}>
              {winner.points} pt
            </ThemedText>
          </View>
        );
      })()}

      {/* Standings */}
      {expanded && sorted.length > 0 && (
        <View style={{ paddingHorizontal: spacing['4'], paddingBottom: spacing['3'] }}>
          <View
            style={{
              height: 1,
              backgroundColor: colors.border,
              marginBottom: spacing['2'],
              marginTop: spacing['2'],
            }}
          />
          {/* Column headers */}
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              paddingHorizontal: spacing['2'],
              paddingBottom: spacing['1'],
            }}
          >
            <ThemedText style={{ width: 24, fontSize: 10, color: colors.textMuted, textAlign: 'center' }}>#</ThemedText>
            <ThemedText style={{ flex: 1, fontSize: 10, color: colors.textMuted, marginLeft: spacing['3'] }}>PLAYER</ThemedText>
            <ThemedText style={{ fontSize: 10, color: colors.textMuted, width: 40, textAlign: 'center' }}>W-D-L</ThemedText>
            <ThemedText style={{ fontSize: 10, color: colors.textMuted, width: 28, textAlign: 'right' }}>PTS</ThemedText>
          </View>

          <View style={{ gap: 2 }}>
            {sorted.map((row) => {
              const player = playerMap.get(row.player_id);
              const pc = player?.profile_customization;
              const deck = deckMap.get(row.player_id);
              return (
                <StandingsRow
                  key={row.player_id}
                  rank={row.rank}
                  name={player?.name ?? '?'}
                  points={row.points}
                  record={`${row.match_wins}-${row.match_draws}-${row.match_losses}`}
                  mwp={row.match_win_percentage}
                  gwp={row.game_win_percentage}
                  omwp={row.opponent_match_win_percentage}
                  ogwp={row.opponent_game_win_percentage}
                  showTiebreakers
                  isFirst={row.rank === 1}
                  deck={deck}
                  avatarUrl={pc?.avatar_url}
                  cropX={pc?.crop_x}
                  cropY={pc?.crop_y}
                />
              );
            })}
          </View>
        </View>
      )}
    </ThemedView>
  );
}
