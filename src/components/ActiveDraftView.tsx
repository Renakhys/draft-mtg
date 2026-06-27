import { useEffect, useRef, useState } from 'react';
import { Alert, Modal, Pressable, RefreshControl, ScrollView, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import type { DeckColorField } from './DeckColorPicker';
import { ByeCard } from './ByeCard';
import { MatchCard } from './MatchCard';
import { SectionCard } from './SectionCard';
import { StandingsRow } from './StandingsRow';
import { ThemedPressable } from './ThemedPressable';
import { ThemedText } from './ThemedText';
import { ThemedView } from './ThemedView';
import { useTheme } from '../hooks/useTheme';
import { generatePairings, standingsFromMatches, standingsFromStats } from '../lib/draftEngine';
import { useDraftStore } from '../store/draftStore';
import { usePlayerStore } from '../store/playerStore';
import type { Draft } from '../types/types';

const H_PAD = 6 as const;
const MAX_ROUNDS = 3;

export function ActiveDraftView({ draft }: { draft: Draft }) {
  const { spacing, colors } = useTheme();
  const { players } = usePlayerStore();
  const {
    fetchDraftDetails, playerStats, rounds, matches, decks,
    updateMatch, addRoundWithMatches, completeRound, uncompleteRound,
    deleteRound, completeDraft, upsertDeck, renameDraft, deleteDraft,
  } = useDraftStore();
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const [refreshing, setRefreshing] = useState(false);
  const [addingRound, setAddingRound] = useState(false);
  const [closingDraft, setClosingDraft] = useState(false);
  const [undoingRound, setUndoingRound] = useState(false);
  const [roundConcluded, setRoundConcluded] = useState(false);
  const [expandedPlayerId, setExpandedPlayerId] = useState<number | null>(null);
  const [collapsedRounds, setCollapsedRounds] = useState<Set<number>>(new Set());

  const [editModalVisible, setEditModalVisible] = useState(false);
  const [editName, setEditName] = useState('');
  const [savingName, setSavingName] = useState(false);
  const [deletingDraft, setDeletingDraft] = useState(false);
  const editInputRef = useRef<TextInput>(null);

  useEffect(() => {
    fetchDraftDetails(draft.id);
  }, [draft.id]);

  useEffect(() => {
    const current = rounds[draft.id] ?? [];
    if (current.length > 1) {
      setCollapsedRounds((prev) => {
        const next = new Set(prev);
        for (let i = 0; i < current.length - 1; i++) next.add(current[i].id);
        return next;
      });
    }
  }, [rounds[draft.id]?.length, draft.id]);

  const handleRefresh = async () => {
    setRefreshing(true);
    await fetchDraftDetails(draft.id);
    setRefreshing(false);
  };

  const stats = playerStats[draft.id] ?? [];
  const draftRounds = rounds[draft.id] ?? [];
  const allMatches = draftRounds.flatMap((r) => matches[r.id] ?? []);
  const lastRound = draftRounds[draftRounds.length - 1];
  const lastCompletedRound = [...draftRounds].reverse().find((r) => r.completed) ?? null;
  const lastCompletedIdx = lastCompletedRound
    ? draftRounds.findIndex((r) => r.id === lastCompletedRound.id)
    : -1;
  const roundAfterCompleted = lastCompletedIdx >= 0 ? (draftRounds[lastCompletedIdx + 1] ?? null) : null;
  const lastRoundMatches = lastRound ? (matches[lastRound.id] ?? []) : [];
  const allMatchesPlayed =
    lastRoundMatches.length > 0 && lastRoundMatches.every((m) => m.score_1 + m.score_2 > 0);
  const completedMatches = (allMatchesPlayed ? draftRounds : draftRounds.slice(0, -1)).flatMap(
    (r) => matches[r.id] ?? [],
  );
  const standings =
    stats.length > 0
      ? standingsFromStats(stats, draft.player_ids)
      : standingsFromMatches(draft.player_ids, completedMatches);
  const playerMap = new Map(players.map((p) => [p.id, p]));
  const draftDecks = decks[draft.id] ?? [];

  const handleColorToggle = (playerId: number, field: DeckColorField) => {
    const deck = draftDecks.find((d) => d.player_id === playerId);
    const current = {
      is_white: deck?.is_white ?? false,
      is_blue: deck?.is_blue ?? false,
      is_black: deck?.is_black ?? false,
      is_red: deck?.is_red ?? false,
      is_green: deck?.is_green ?? false,
      is_colorless: deck?.is_colorless ?? false,
    };
    upsertDeck(draft.id, playerId, { ...current, [field]: !current[field] }).catch(() => {});
  };

  const handleCompleteRound = async () => {
    if (!lastRound) return;
    setAddingRound(true);
    try {
      await completeRound(lastRound.id);
      if (draftRounds.length >= MAX_ROUNDS) {
        setRoundConcluded(true);
        setCollapsedRounds((prev) => new Set(prev).add(lastRound.id));
      } else {
        const pairings = generatePairings(standings, allMatches);
        await addRoundWithMatches(draft.id, pairings);
      }
    } finally {
      setAddingRound(false);
    }
  };

  const handleCloseDraft = async () => {
    setClosingDraft(true);
    try {
      await completeDraft(draft.id, standings, allMatches);
    } finally {
      setClosingDraft(false);
    }
  };

  const handleUndoRound = async () => {
    if (!lastCompletedRound) return;
    setUndoingRound(true);
    try {
      if (roundAfterCompleted) await deleteRound(roundAfterCompleted.id);
      await uncompleteRound(lastCompletedRound.id);
      if (roundConcluded) setRoundConcluded(false);
    } finally {
      setUndoingRound(false);
    }
  };

  const handleOpenEdit = () => {
    setEditName(draft.name);
    setEditModalVisible(true);
    setTimeout(() => editInputRef.current?.focus(), 100);
  };

  const handleSaveName = async () => {
    const trimmed = editName.trim();
    if (!trimmed || trimmed === draft.name) { setEditModalVisible(false); return; }
    setSavingName(true);
    try {
      await renameDraft(draft.id, trimmed);
      setEditModalVisible(false);
    } finally {
      setSavingName(false);
    }
  };

  const handleDeleteDraft = () => {
    Alert.alert(
      'Delete Draft',
      `Delete "${draft.name}"? This cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            setEditModalVisible(false);
            setDeletingDraft(true);
            try {
              await deleteDraft(draft.id);
            } finally {
              setDeletingDraft(false);
            }
          },
        },
      ],
    );
  };

  const buildColorsString = (playerId: number): string => {
    const deck = draftDecks.find(d => d.player_id === playerId);
    if (!deck) return '';
    return (['is_white', 'is_blue', 'is_black', 'is_red', 'is_green'] as const)
      .filter(f => deck[f])
      .join(',');
  };

  const handleTrackerPress = (matchId: number, p1Id: number, p2Id: number) => {
    const p1 = playerMap.get(p1Id);
    const p2 = playerMap.get(p2Id);
    const params: Record<string, string> = {
      p1: p1?.name ?? 'Player 1',
      p2: p2?.name ?? 'Player 2',
    };
    const p1Avatar = p1?.profile_customization?.avatar_url;
    const p2Avatar = p2?.profile_customization?.avatar_url;
    if (p1Avatar) params.p1Avatar = p1Avatar;
    if (p2Avatar) params.p2Avatar = p2Avatar;
    const p1Colors = buildColorsString(p1Id);
    const p2Colors = buildColorsString(p2Id);
    if (p1Colors) params.p1Colors = p1Colors;
    if (p2Colors) params.p2Colors = p2Colors;

    router.push({ pathname: '/tracker' as any, params });
  };

  const toggleRound = (roundId: number) => {
    setCollapsedRounds((prev) => {
      const next = new Set(prev);
      if (next.has(roundId)) next.delete(roundId);
      else next.add(roundId);
      return next;
    });
  };

  return (
    <ThemedView style={{ flex: 1 }}>
      <ScrollView
        contentContainerStyle={{
          paddingHorizontal: spacing[H_PAD],
          paddingTop: spacing['4'] + insets.top,
          paddingBottom: spacing['8'],
          gap: spacing['5'],
        }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor={colors.primary}
          />
        }
      >
        <View style={{ flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' }}>
          <View style={{ flex: 1, gap: spacing['1'] }}>
            <ThemedText variant="title">{draft.name}</ThemedText>
            <ThemedText variant="muted">
              {new Date(draft.created_at).toLocaleDateString('en-US', {
                day: 'numeric',
                month: 'long',
                year: 'numeric',
              })}
            </ThemedText>
          </View>
          <Pressable
            onPress={handleOpenEdit}
            hitSlop={12}
            style={({ pressed }) => ({ opacity: pressed ? 0.5 : 1, paddingTop: 4, paddingLeft: spacing['3'] })}
          >
            <ThemedText style={{ fontSize: 22, color: colors.textMuted, lineHeight: 26 }}>⋯</ThemedText>
          </Pressable>
        </View>

        {/* Standings */}
        <SectionCard title="STANDINGS" badge={`${draft.player_ids.length}`}>
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              paddingHorizontal: spacing['2'],
              paddingBottom: spacing['1'],
              borderBottomWidth: 1,
              borderBottomColor: colors.border,
              marginBottom: spacing['1'],
            }}
          >
            <ThemedText style={{ width: 24, fontSize: 10, color: colors.textMuted, textAlign: 'center' }}>#</ThemedText>
            <ThemedText style={{ flex: 1, fontSize: 10, color: colors.textMuted, marginLeft: spacing['3'] }}>PLAYER</ThemedText>
            <ThemedText style={{ fontSize: 10, color: colors.textMuted, width: 40, textAlign: 'center' }}>W-D-L</ThemedText>
            <ThemedText style={{ fontSize: 10, color: colors.textMuted, width: 28, textAlign: 'right' }}>PTS</ThemedText>
          </View>

          <View style={{ gap: 2 }}>
            {standings.map((row) => {
              const player = playerMap.get(row.playerId);
              const pc = player?.profile_customization;
              const isExpanded = expandedPlayerId === row.playerId;
              const deck = draftDecks.find((d) => d.player_id === row.playerId);
              return (
                <StandingsRow
                  key={row.playerId}
                  rank={row.rank}
                  name={player?.name ?? '?'}
                  points={row.points}
                  record={row.matchPlayed === 0 ? '–' : `${row.matchWins}-${row.matchDraws}-${row.matchLosses}`}
                  mwp={row.mwp}
                  gwp={row.gwp}
                  omwp={row.omwp}
                  ogwp={row.ogwp}
                  showTiebreakers={row.matchPlayed > 0 && lastCompletedRound !== null}
                  isFirst={row.rank === 1}
                  deck={deck}
                  avatarUrl={pc?.avatar_url}
                  cropX={pc?.crop_x}
                  cropY={pc?.crop_y}
                  expanded={isExpanded}
                  onPress={() => setExpandedPlayerId(isExpanded ? null : row.playerId)}
                  onColorToggle={(field) => handleColorToggle(row.playerId, field)}
                />
              );
            })}
          </View>
        </SectionCard>

        {/* Round */}
        <SectionCard
          title="ROUND"
          badge={draftRounds.length > 0 ? `${draftRounds.length}` : undefined}
        >
          {draftRounds.length === 0 ? (
            <ThemedText variant="muted">No rounds.</ThemedText>
          ) : (
            <View style={{ gap: spacing['3'] }}>
              {draftRounds.map((round) => {
                const isCollapsed = collapsedRounds.has(round.id);
                const isLastCompleted = round.id === lastCompletedRound?.id;
                return (
                  <View key={round.id} style={{ gap: spacing['3'] }}>
                    <Pressable
                      onPress={() => toggleRound(round.id)}
                      style={{ flexDirection: 'row', alignItems: 'center', gap: spacing['2'] }}
                    >
                      <View style={{ flex: 1, height: 1, backgroundColor: colors.border }} />
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                        <ThemedText
                          style={{ fontSize: 11, fontWeight: '600', color: colors.textMuted }}
                        >
                          ROUND {round.round_number}
                        </ThemedText>
                        <ThemedText style={{ fontSize: 9, color: colors.borderStrong }}>
                          {isCollapsed ? '▶' : '▼'}
                        </ThemedText>
                      </View>
                      <View style={{ flex: 1, height: 1, backgroundColor: colors.border }} />
                    </Pressable>
                    {!isCollapsed && (
                      <View style={{ gap: spacing['3'] }}>
                        {(matches[round.id] ?? []).map((match) => {
                          if (match.player_1_id === match.player_2_id) {
                            return (
                              <ByeCard
                                key={match.id}
                                playerName={playerMap.get(match.player_1_id)?.name ?? '?'}
                              />
                            );
                          }
                          return (
                            <MatchCard
                              key={match.id}
                              match={match}
                              player1Name={playerMap.get(match.player_1_id)?.name ?? '?'}
                              player2Name={playerMap.get(match.player_2_id)?.name ?? '?'}
                              player1AvatarUrl={playerMap.get(match.player_1_id)?.profile_customization?.avatar_url}
                              player1CropX={playerMap.get(match.player_1_id)?.profile_customization?.crop_x}
                              player1CropY={playerMap.get(match.player_1_id)?.profile_customization?.crop_y}
                              player2AvatarUrl={playerMap.get(match.player_2_id)?.profile_customization?.avatar_url}
                              player2CropX={playerMap.get(match.player_2_id)?.profile_customization?.crop_x}
                              player2CropY={playerMap.get(match.player_2_id)?.profile_customization?.crop_y}
                              onSave={updateMatch}
                              readonly={round.id !== lastRound?.id || roundConcluded}
                              onTrackerPress={() => handleTrackerPress(match.id, match.player_1_id, match.player_2_id)}
                            />
                          );
                        })}
                        {isLastCompleted && !addingRound && (
                          <ThemedPressable
                            label="Undo Round"
                            variant="secondary"
                            onPress={handleUndoRound}
                            loading={undoingRound}
                          />
                        )}
                      </View>
                    )}
                  </View>
                );
              })}
              {allMatchesPlayed && !roundConcluded && (
                <ThemedPressable
                  label="Complete Round"
                  onPress={handleCompleteRound}
                  loading={addingRound}
                />
              )}
            </View>
          )}
        </SectionCard>
      </ScrollView>

      {/* Edit draft modal */}
      <Modal
        visible={editModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setEditModalVisible(false)}
      >
        <Pressable
          style={{ flex: 1, backgroundColor: '#00000066', justifyContent: 'center', paddingHorizontal: spacing['6'] }}
          onPress={() => setEditModalVisible(false)}
        >
          <Pressable onPress={() => {}} style={{ backgroundColor: colors.surface, borderRadius: 16, overflow: 'hidden', borderWidth: 1, borderColor: colors.border }}>
            {/* Modal header */}
            <View style={{ paddingHorizontal: spacing['5'], paddingTop: spacing['5'], paddingBottom: spacing['4'], borderBottomWidth: 1, borderBottomColor: colors.border }}>
              <ThemedText style={{ fontSize: 16, fontWeight: '600' }}>Edit Draft</ThemedText>
            </View>

            {/* Name field */}
            <View style={{ paddingHorizontal: spacing['5'], paddingTop: spacing['4'], gap: spacing['2'] }}>
              <ThemedText variant="label">NAME</ThemedText>
              <TextInput
                ref={editInputRef}
                value={editName}
                onChangeText={setEditName}
                style={{
                  backgroundColor: colors.surfaceElevated,
                  borderWidth: 1,
                  borderColor: colors.border,
                  borderRadius: 10,
                  paddingHorizontal: spacing['3'],
                  paddingVertical: spacing['3'],
                  fontSize: 15,
                  color: colors.text,
                }}
                placeholderTextColor={colors.textMuted}
                returnKeyType="done"
                onSubmitEditing={handleSaveName}
                selectionColor={colors.primary}
              />
            </View>

            {/* Save button */}
            <View style={{ paddingHorizontal: spacing['5'], paddingTop: spacing['3'], paddingBottom: spacing['4'] }}>
              <ThemedPressable
                label="Save"
                variant="primary"
                onPress={handleSaveName}
                loading={savingName}
                disabled={!editName.trim()}
              />
            </View>

            {/* Divider */}
            <View style={{ height: 1, backgroundColor: colors.border, marginHorizontal: spacing['5'] }} />

            {/* Delete button */}
            <View style={{ paddingHorizontal: spacing['5'], paddingTop: spacing['4'], paddingBottom: spacing['5'] }}>
              <ThemedPressable
                label="Delete Draft"
                variant="danger"
                onPress={handleDeleteDraft}
                loading={deletingDraft}
              />
            </View>
          </Pressable>
        </Pressable>
      </Modal>

      {roundConcluded && (
        <View
          style={{
            paddingHorizontal: spacing[H_PAD],
            paddingBottom: spacing['6'] + insets.bottom,
            paddingTop: spacing['4'],
            borderTopWidth: 1,
            borderTopColor: colors.border,
            backgroundColor: colors.background,
          }}
        >
          <ThemedPressable
            label="Close Draft"
            variant="primary"
            onPress={handleCloseDraft}
            loading={closingDraft}
          />
        </View>
      )}
    </ThemedView>
  );
}
