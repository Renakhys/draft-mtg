import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { useTheme } from '../hooks/useTheme';
import { standingsFromStats } from '../lib/draftEngine';
import type { Draft, DraftDeck, DraftPlayerStats, Player } from '../types/types';
import { StandingsPodium } from './StandingsPodium';
import { StandingsRow } from './StandingsRow';
import { ThemedText } from './ThemedText';

interface Props {
  draft: Draft;
  stats: DraftPlayerStats[];
  decks: DraftDeck[];
  players: Player[];
}

/** A completed draft: header, podium of the top 3, expandable rest of the standings. */
export function HistoryDraftCard({ draft, stats, decks, players }: Props) {
  const { colors, spacing, radius, size, typography } = useTheme();
  const [expanded, setExpanded] = useState(false);

  const playerMap = new Map(players.map((p) => [p.id, p]));
  const rows = stats.length > 0 ? standingsFromStats(stats, draft.player_ids) : [];
  const podium = rows.length >= 3 ? rows.slice(0, 3) : [];
  const rest = rows.slice(podium.length);
  const deckOf = (id: string) => decks.find((d) => d.player_id === id);

  const date = new Date(draft.created_at)
    .toLocaleDateString('en-US', { day: 'numeric', month: 'long', year: 'numeric' })
    .toUpperCase();

  return (
    <View
      style={{
        borderRadius: radius.xl,
        borderCurve: 'continuous',
        backgroundColor: colors.surface,
        borderWidth: size.hairline,
        borderColor: colors.border,
        padding: spacing['3'],
        gap: spacing['3'],
      }}
    >
      {/* Header */}
      <View style={{ gap: 2, paddingHorizontal: spacing['1'] }}>
        <ThemedText variant="caption" style={{ letterSpacing: 1.2, fontWeight: typography.weight.semibold }}>
          {date} · {draft.player_ids.length} PLAYERS
        </ThemedText>
        <ThemedText style={{ fontSize: typography.size.xl, fontWeight: typography.weight.extrabold, letterSpacing: -0.3 }}>
          {draft.name}
        </ThemedText>
      </View>

      {podium.length > 0 && <StandingsPodium rows={podium} players={playerMap} decks={decks} />}

      {rest.length > 0 && (
        <>
          {(expanded || podium.length === 0) && (
            <View style={{ gap: 2 }}>
              {rest.map((r) => {
                const pc = playerMap.get(r.playerId)?.profile_customization;
                return (
                  <StandingsRow
                    key={r.playerId}
                    rank={r.rank}
                    name={playerMap.get(r.playerId)?.name ?? '?'}
                    points={r.points}
                    record={`${r.matchWins}-${r.matchDraws}-${r.matchLosses}`}
                    mwp={r.mwp} gwp={r.gwp} omwp={r.omwp} ogwp={r.ogwp}
                    showTiebreakers
                    isFirst={r.rank === 1}
                    deck={deckOf(r.playerId)}
                    avatarUrl={pc?.avatar_url}
                    cropX={pc?.crop_x}
                    cropY={pc?.crop_y}
                  />
                );
              })}
            </View>
          )}
          {podium.length > 0 && (
            <Pressable
              onPress={() => setExpanded((v) => !v)}
              accessibilityRole="button"
              accessibilityState={{ expanded }}
              style={({ pressed }) => ({
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'center',
                gap: spacing['1'],
                paddingVertical: spacing['2'],
                opacity: pressed ? 0.6 : 1,
              })}
            >
              <ThemedText style={{ fontSize: typography.size.sm, fontWeight: typography.weight.semibold, color: colors.primary }}>
                {expanded ? 'Hide full standings' : `Full standings · ${rest.length} more`}
              </ThemedText>
              <Ionicons name={expanded ? 'chevron-up' : 'chevron-down'} size={typography.size.sm} color={colors.primary} />
            </Pressable>
          )}
        </>
      )}
    </View>
  );
}
