import { useMutation, useQuery } from 'convex/react';
import { Ionicons } from '@expo/vector-icons';
import { useRef, useState } from 'react';
import { Alert, Modal, Pressable, RefreshControl, ScrollView, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { api } from '../../convex/_generated/api';
import { DeckColorPicker, type DeckColorField } from './DeckColorPicker';
import { ByeCard } from './ByeCard';
import { DraftHero } from './DraftHero';
import { MatchCard } from './MatchCard';
import { RoundProgress } from './RoundProgress';
import { SectionCard } from './SectionCard';
import { StandingsPodium } from './StandingsPodium';
import { StandingsRow } from './StandingsRow';
import { ThemedPressable } from './ThemedPressable';
import { ThemedText } from './ThemedText';
import { ThemedView } from './ThemedView';
import { useTheme } from '../hooks/useTheme';
import { useTabBar } from '../hooks/useTabBar';
import { standingsFromMatches, standingsFromStats } from '../lib/draftEngine';
import type { Draft, Match, Round } from '../types/types';

const H_PAD = 6 as const;
const MAX_ROUNDS = 3;
const pct = (v: number) => `${(v * 100).toFixed(1)}%`;

export function ActiveDraftView({ draft }: { draft: Draft }) {
  const { spacing, colors } = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { bottomSpace } = useTabBar();

  // ── Convex queries (reactive) ─────────────────────────────────────────────
  const players = useQuery(api.players.list) ?? [];
  const details = useQuery(api.drafts.details, { draftId: draft.id as any });

  // ── Convex mutations ──────────────────────────────────────────────────────
  const updateScoreMutation = useMutation(api.drafts.updateMatchScore);
  const addRoundMutation = useMutation(api.drafts.addRoundWithMatches);
  const completeRoundMutation = useMutation(api.drafts.completeRound);
  const uncompleteRoundMutation = useMutation(api.drafts.uncompleteRound);
  const deleteRoundMutation = useMutation(api.drafts.deleteRound);
  const completeDraftMutation = useMutation(api.drafts.complete);
  const upsertDeckMutation = useMutation(api.drafts.upsertDeck);
  const renameDraftMutation = useMutation(api.drafts.rename);
  const deleteDraftMutation = useMutation(api.drafts.remove);

  // ── Local UI state ────────────────────────────────────────────────────────
  const [addingRound, setAddingRound] = useState(false);
  const [closingDraft, setClosingDraft] = useState(false);
  const [undoingRound, setUndoingRound] = useState(false);
  const [roundConcluded, setRoundConcluded] = useState(false);
  const [expandedPlayerId, setExpandedPlayerId] = useState<string | null>(null);
  const [collapsedRounds, setCollapsedRounds] = useState<Set<string>>(new Set());

  const [editModalVisible, setEditModalVisible] = useState(false);
  const [editName, setEditName] = useState('');
  const [savingName, setSavingName] = useState(false);
  const [deletingDraft, setDeletingDraft] = useState(false);
  const editInputRef = useRef<TextInput>(null);

  // ── Derived data ──────────────────────────────────────────────────────────
  const draftRounds: Round[] = details?.rounds ?? [];
  const allMatches: Match[] = details?.matches ?? [];
  const stats = details?.stats ?? [];
  const draftDecks = details?.decks ?? [];

  const matchesByRound = new Map<string, Match[]>();
  for (const m of allMatches) {
    const arr = matchesByRound.get(m.round_id) ?? [];
    arr.push(m);
    matchesByRound.set(m.round_id, arr);
  }

  const lastRound = draftRounds[draftRounds.length - 1] ?? null;
  const lastCompletedRound = [...draftRounds].reverse().find((r) => r.completed) ?? null;
  const lastCompletedIdx = lastCompletedRound
    ? draftRounds.findIndex((r) => r.id === lastCompletedRound.id)
    : -1;
  const roundAfterCompleted = lastCompletedIdx >= 0 ? (draftRounds[lastCompletedIdx + 1] ?? null) : null;
  const lastRoundMatches = lastRound ? (matchesByRound.get(lastRound.id) ?? []) : [];
  // Real matches of the current round (byes are scored automatically)
  const lastRoundRealMatches = lastRoundMatches.filter((m) => m.player_1_id !== m.player_2_id);
  const allMatchesPlayed =
    lastRoundMatches.length > 0 && lastRoundMatches.every((m) => m.score_1 + m.score_2 > 0);
  const completedMatches = (allMatchesPlayed ? draftRounds : draftRounds.slice(0, -1)).flatMap(
    (r) => matchesByRound.get(r.id) ?? [],
  );

  const standings =
    stats.length > 0
      ? standingsFromStats(stats, draft.player_ids)
      : standingsFromMatches(draft.player_ids, completedMatches);

  const playerMap = new Map(players.map((p) => [p.id, p]));
  const deckOf = (playerId: string) => draftDecks.find((d) => d.player_id === playerId);

  // Podium for the top 3 once results exist; everyone else in the list below
  const showPodium = standings.length >= 3 && standings.some((r) => r.matchPlayed > 0);
  const listRows = showPodium ? standings.slice(3) : standings;
  const expandedPodiumRow = showPodium
    ? standings.slice(0, 3).find((r) => r.playerId === expandedPlayerId) ?? null
    : null;

  // Collapse older rounds automatically when a new one appears
  const prevRoundCount = useRef(0);
  if (draftRounds.length > prevRoundCount.current) {
    prevRoundCount.current = draftRounds.length;
    if (draftRounds.length > 1) {
      setCollapsedRounds((prev) => {
        const next = new Set(prev);
        for (let i = 0; i < draftRounds.length - 1; i++) next.add(draftRounds[i].id);
        return next;
      });
    }
  }

  // ── Handlers ──────────────────────────────────────────────────────────────

  const handleColorToggle = (playerId: string, field: DeckColorField) => {
    const deck = draftDecks.find((d) => d.player_id === playerId);
    const current = {
      is_white: deck?.is_white ?? false,
      is_blue: deck?.is_blue ?? false,
      is_black: deck?.is_black ?? false,
      is_red: deck?.is_red ?? false,
      is_green: deck?.is_green ?? false,
      is_colorless: deck?.is_colorless ?? false,
    };
    upsertDeckMutation({
      draftId: draft.id as any,
      playerId: playerId as any,
      ...current,
      [field]: !current[field],
    }).catch(() => {});
  };

  const handleCompleteRound = async () => {
    if (!lastRound) return;
    setAddingRound(true);
    try {
      await completeRoundMutation({ roundId: lastRound.id as any });
      if (draftRounds.length >= MAX_ROUNDS) {
        setRoundConcluded(true);
        setCollapsedRounds((prev) => new Set(prev).add(lastRound.id));
      } else {
        // Pairings are computed server-side, atomically, from the stored matches.
        await addRoundMutation({
          draftId: draft.id as any,
          roundNumber: lastRound.round_number + 1,
        });
      }
    } finally {
      setAddingRound(false);
    }
  };

  const handleCloseDraft = async () => {
    setClosingDraft(true);
    try {
      const facedMap = new Map<string, string[]>();
      for (const m of allMatches) {
        if (m.player_1_id !== m.player_2_id) {
          facedMap.set(m.player_1_id, [...(facedMap.get(m.player_1_id) ?? []), m.player_2_id]);
          facedMap.set(m.player_2_id, [...(facedMap.get(m.player_2_id) ?? []), m.player_1_id]);
        }
      }
      await completeDraftMutation({
        draftId: draft.id as any,
        standings: standings.map((row) => ({
          playerId: row.playerId as any,
          rank: row.rank,
          points: row.points,
          matchWins: row.matchWins,
          matchLosses: row.matchLosses,
          matchDraws: row.matchDraws,
          matchPlayed: row.matchPlayed,
          gamesWon: row.gamesWon,
          gamesLost: row.gamesLost,
          mwp: row.mwp,
          gwp: row.gwp,
          omwp: row.omwp,
          ogwp: row.ogwp,
          facedOpponents: (facedMap.get(row.playerId) ?? []) as any,
        })),
      });
    } finally {
      setClosingDraft(false);
    }
  };

  const handleUndoRound = async () => {
    if (!lastCompletedRound) return;
    setUndoingRound(true);
    try {
      if (roundAfterCompleted) await deleteRoundMutation({ roundId: roundAfterCompleted.id as any });
      await uncompleteRoundMutation({ roundId: lastCompletedRound.id as any });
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
      await renameDraftMutation({ draftId: draft.id as any, name: trimmed });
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
              await deleteDraftMutation({ draftId: draft.id as any });
            } finally {
              setDeletingDraft(false);
            }
          },
        },
      ],
    );
  };

  const buildColorsString = (playerId: string): string => {
    const deck = draftDecks.find((d) => d.player_id === playerId);
    if (!deck) return '';
    return (['is_white', 'is_blue', 'is_black', 'is_red', 'is_green'] as const)
      .filter((f) => deck[f])
      .join(',');
  };

  const handleTrackerPress = (matchId: string, p1Id: string, p2Id: string) => {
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

  const toggleRound = (roundId: string) => {
    setCollapsedRounds((prev) => {
      const next = new Set(prev);
      if (next.has(roundId)) next.delete(roundId);
      else next.add(roundId);
      return next;
    });
  };

  const handleUpdateMatch = async (matchId: string, score1: number, score2: number) => {
    await updateScoreMutation({ matchId: matchId as any, score1, score2 });
  };

  return (
    <ThemedView style={{ flex: 1 }}>
      <ScrollView
        contentContainerStyle={{
          paddingHorizontal: spacing[H_PAD],
          paddingTop: spacing['4'] + insets.top,
          paddingBottom: roundConcluded ? spacing['8'] : bottomSpace + spacing['4'],
          gap: spacing['5'],
        }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={false} onRefresh={() => {}} tintColor={colors.primary} />
        }
      >
        <View style={{ flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' }}>
          <View style={{ flex: 1 }}>
            <DraftHero
              name={draft.name}
              date={draft.created_at}
              players={draft.player_ids.length}
              round={Math.max(1, draftRounds.length)}
              totalRounds={MAX_ROUNDS}
              live={!roundConcluded}
            />
          </View>
          <Pressable
            onPress={handleOpenEdit}
            hitSlop={12}
            style={({ pressed }) => ({ opacity: pressed ? 0.5 : 1, paddingTop: 4, paddingLeft: spacing['3'] })}
          >
            <Ionicons name="ellipsis-horizontal" size={22} color={colors.textMuted} />
          </Pressable>
        </View>

        {/* Standings */}
        <SectionCard title="STANDINGS" badge={`${draft.player_ids.length}`}>
          {showPodium && (
            <View style={{ gap: spacing['2'], marginBottom: listRows.length > 0 ? spacing['3'] : 0 }}>
              <StandingsPodium
                rows={standings.slice(0, 3)}
                players={playerMap}
                decks={draftDecks}
                selectedId={expandedPlayerId}
                onSelect={(id) => setExpandedPlayerId(expandedPlayerId === id ? null : id)}
              />
              {expandedPodiumRow && (
                <View style={{ alignItems: 'center', gap: spacing['2'] }}>
                  <ThemedText variant="caption">
                    {`MW% ${pct(expandedPodiumRow.mwp)} · GW% ${pct(expandedPodiumRow.gwp)} · OMW% ${pct(expandedPodiumRow.omwp)} · OGW% ${pct(expandedPodiumRow.ogwp)}`}
                  </ThemedText>
                  <DeckColorPicker
                    deck={deckOf(expandedPodiumRow.playerId)}
                    onToggle={(field) => handleColorToggle(expandedPodiumRow.playerId, field)}
                  />
                </View>
              )}
            </View>
          )}

          {listRows.length > 0 && (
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
          )}

          <View style={{ gap: 2 }}>
            {listRows.map((row) => {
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
              {lastRound && !roundConcluded && (
                <RoundProgress
                  round={lastRound.round_number}
                  totalRounds={MAX_ROUNDS}
                  reported={lastRoundRealMatches.filter((m) => m.score_1 + m.score_2 > 0).length}
                  matches={lastRoundRealMatches.length}
                />
              )}
              {draftRounds.map((round) => {
                const isCollapsed = collapsedRounds.has(round.id);
                const isLastCompleted = round.id === lastCompletedRound?.id;
                const roundMatches = matchesByRound.get(round.id) ?? [];
                return (
                  <View key={round.id} style={{ gap: spacing['3'] }}>
                    <Pressable
                      onPress={() => toggleRound(round.id)}
                      style={{ flexDirection: 'row', alignItems: 'center', gap: spacing['2'] }}
                    >
                      <View style={{ flex: 1, height: 1, backgroundColor: colors.border }} />
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                        <ThemedText style={{ fontSize: 11, fontWeight: '600', color: colors.textMuted }}>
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
                        {roundMatches
                          .filter((m) => m.player_1_id !== m.player_2_id)
                          .map((match, i) => (
                            <MatchCard
                              key={match.id}
                              match={match}
                              table={i + 1}
                              player1={playerMap.get(match.player_1_id)}
                              player2={playerMap.get(match.player_2_id)}
                              deck1={deckOf(match.player_1_id)}
                              deck2={deckOf(match.player_2_id)}
                              onSave={handleUpdateMatch}
                              readonly={round.id !== lastRound?.id || roundConcluded}
                              onTrackerPress={() => handleTrackerPress(match.id, match.player_1_id, match.player_2_id)}
                            />
                          ))}
                        {roundMatches
                          .filter((m) => m.player_1_id === m.player_2_id)
                          .map((match) => (
                            <ByeCard key={match.id} player={playerMap.get(match.player_1_id)} />
                          ))}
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
            <View style={{ paddingHorizontal: spacing['5'], paddingTop: spacing['5'], paddingBottom: spacing['4'], borderBottomWidth: 1, borderBottomColor: colors.border }}>
              <ThemedText style={{ fontSize: 16, fontWeight: '600' }}>Edit Draft</ThemedText>
            </View>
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
            <View style={{ paddingHorizontal: spacing['5'], paddingTop: spacing['3'], paddingBottom: spacing['4'] }}>
              <ThemedPressable label="Save" variant="primary" onPress={handleSaveName} loading={savingName} disabled={!editName.trim()} />
            </View>
            <View style={{ height: 1, backgroundColor: colors.border, marginHorizontal: spacing['5'] }} />
            <View style={{ paddingHorizontal: spacing['5'], paddingTop: spacing['4'], paddingBottom: spacing['5'] }}>
              <ThemedPressable label="Delete Draft" variant="danger" onPress={handleDeleteDraft} loading={deletingDraft} />
            </View>
          </Pressable>
        </Pressable>
      </Modal>

      {roundConcluded && (
        <View
          style={{
            paddingHorizontal: spacing[H_PAD],
            paddingBottom: bottomSpace + spacing['2'],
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
