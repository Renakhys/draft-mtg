import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { useTheme } from '../hooks/useTheme';
import { alpha } from '../lib/color';
import { incrementScore } from '../lib/matchScore';
import type { DraftDeck, Match, Player } from '../types/types';
import { DeckPips } from './DeckPips';
import { PlayerArt } from './PlayerArt';
import { ThemedText } from './ThemedText';

interface Props {
  match: Match;
  /** Table number shown in the header (1-based). */
  table: number;
  player1?: Player;
  player2?: Player;
  deck1?: DraftDeck | null;
  deck2?: DraftDeck | null;
  onSave: (matchId: string, score1: number, score2: number) => Promise<void>;
  onTrackerPress?: () => void;
  readonly?: boolean;
}

const TEXT_SHADOW = { textShadowColor: 'rgba(0, 0, 0, 0.75)', textShadowRadius: 5 } as const; // legibility over art
const ART_HEIGHT = 104; // tall enough to show the players' art

/**
 * A match: header (table, status, tracker) over two halves with each player's
 * art; tap a half to add a game to that player (0 → 1 → 2 → 0).
 */
export function MatchCard({ match, table, player1, player2, deck1, deck2, onSave, onTrackerPress, readonly = false }: Props) {
  const { colors, spacing, radius, size, typography } = useTheme();
  const [s1, setS1] = useState(match.score_1);
  const [s2, setS2] = useState(match.score_2);
  const played = s1 + s2 > 0;

  const press = (n: 1 | 2) => {
    const [p1, p2] = [s1, s2];
    const n1 = n === 1 ? incrementScore(s1, s2) : s1;
    const n2 = n === 2 ? incrementScore(s2, s1) : s2;
    setS1(n1);
    setS2(n2);
    onSave(match.id, n1, n2).catch(() => { setS1(p1); setS2(p2); });
  };

  const half = (n: 1 | 2) => {
    const player = n === 1 ? player1 : player2;
    const deck = n === 1 ? deck1 : deck2;
    const mine = n === 1 ? s1 : s2;
    const theirs = n === 1 ? s2 : s1;
    const winner = mine > theirs;
    const loser = mine < theirs;
    const left = n === 1;
    return (
      <Pressable
        onPress={() => press(n)}
        disabled={readonly}
        accessibilityRole="button"
        accessibilityLabel={`Add a game to ${player?.name ?? 'player'}`}
        style={{ flex: 1 }}
      >
        {({ pressed }) => (
          <View
            style={{
              flex: 1,
              justifyContent: 'flex-end',
              alignItems: left ? 'flex-start' : 'flex-end',
              gap: spacing['1'],
              padding: spacing['3'],
              paddingLeft: left ? spacing['3'] : spacing['10'],
              paddingRight: left ? spacing['10'] : spacing['3'],
            }}
          >
            <PlayerArt player={player} fade={left ? 'toRight' : 'toLeft'} dim={loser ? 0.5 : 0.15} />
            {pressed && <View style={{ position: 'absolute', inset: 0, backgroundColor: alpha(colors.accent, 0.15) }} />}
            {winner && (
              <View style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: 3, backgroundColor: colors.accent }} />
            )}
            <ThemedText
              numberOfLines={1}
              style={{
                fontSize: typography.size.md,
                fontWeight: typography.weight.bold,
                color: winner ? colors.accent : loser ? colors.textMuted : colors.text,
                ...TEXT_SHADOW,
              }}
            >
              {player?.name ?? '?'}
            </ThemedText>
            <DeckPips deck={deck} />
          </View>
        )}
      </Pressable>
    );
  };

  const digit = (v: number, winner: boolean) => (
    <ThemedText
      style={{
        fontSize: typography.size['3xl'],
        fontWeight: typography.weight.extrabold,
        fontVariant: ['tabular-nums'],
        color: winner ? colors.accent : played ? colors.text : colors.textMuted,
      }}
    >
      {v}
    </ThemedText>
  );

  return (
    <View
      style={{
        borderRadius: radius.xl,
        borderCurve: 'continuous',
        overflow: 'hidden',
        backgroundColor: colors.surface,
        borderWidth: size.hairline,
        borderColor: played ? alpha(colors.accent, 0.45) : colors.border,
      }}
    >
      {/* Header: table · status, tracker */}
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          paddingHorizontal: spacing['3'],
          paddingVertical: spacing['1'] + 2,
          backgroundColor: colors.surfaceElevated,
        }}
      >
        <ThemedText variant="caption" style={{ letterSpacing: 1, fontWeight: typography.weight.semibold }}>
          TABLE {table} ·{' '}
          <ThemedText variant="caption" style={{ fontWeight: typography.weight.semibold, color: played ? colors.success : colors.textMuted }}>
            {played ? 'Reported' : 'Pending'}
          </ThemedText>
        </ThemedText>
        {onTrackerPress && (
          <Pressable
            onPress={onTrackerPress}
            hitSlop={10}
            accessibilityRole="button"
            accessibilityLabel="Open life tracker"
            style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: spacing['1'], opacity: pressed ? 0.6 : 1 })}
          >
            <Ionicons name="heart" size={typography.size.sm} color={colors.accent} />
            <ThemedText variant="caption" style={{ color: colors.accent, fontWeight: typography.weight.semibold }}>
              Tracker
            </ThemedText>
          </Pressable>
        )}
      </View>

      <View style={{ height: ART_HEIGHT, flexDirection: 'row' }}>
        {half(1)}
        {half(2)}

        {/* Score pill (not interactive: tap the halves to score) */}
        <View pointerEvents="none" style={{ position: 'absolute', inset: 0, alignItems: 'center', justifyContent: 'center' }}>
          <View
            style={{
              alignItems: 'center',
              paddingHorizontal: spacing['3'],
              paddingVertical: spacing['1'],
              borderRadius: radius.lg,
              borderCurve: 'continuous',
              backgroundColor: alpha(colors.surface, 0.92),
              borderWidth: size.hairline,
              borderColor: alpha(colors.accent, 0.6),
              boxShadow: '0 4px 12px rgba(0, 0, 0, 0.45)',
            }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing['2'] }}>
              {digit(s1, s1 > s2)}
              <ThemedText style={{ fontSize: typography.size.lg, color: colors.textMuted }}>–</ThemedText>
              {digit(s2, s2 > s1)}
            </View>
            <ThemedText style={{ fontSize: typography.size.xs, fontWeight: typography.weight.extrabold, fontStyle: 'italic', letterSpacing: 1, color: colors.accent }}>
              VS
            </ThemedText>
          </View>
        </View>
      </View>
    </View>
  );
}
