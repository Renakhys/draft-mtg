import { create } from 'zustand';
import { supabase } from '../lib/supabase';
import type { StandingsRow } from '../lib/draftEngine';
import { toast } from '../lib/toast';
import type { Draft, DraftDeck, DraftPlayerStats, Match, Round } from '../types/types';


interface DraftState {
  drafts: Draft[];
  /** draft_id → rounds */
  rounds: Record<number, Round[]>;
  /** round_id → matches */
  matches: Record<number, Match[]>;
  /** draft_id → player stats */
  playerStats: Record<number, DraftPlayerStats[]>;
  /** draft_id → decks */
  decks: Record<number, DraftDeck[]>;
  isLoading: boolean;
  error: string | null;

  fetchDrafts: () => Promise<void>;
  fetchDraftDetails: (draftId: number) => Promise<void>;
  createDraft: (name: string, playerIds: number[]) => Promise<Draft>;
  addRound: (draftId: number) => Promise<Round>;
  addRoundWithMatches: (draftId: number, pairings: ReadonlyArray<readonly [number, number]>) => Promise<Round>;
  recordMatch: (roundId: number, match: Omit<Match, 'id'>) => Promise<Match>;
  updateMatch: (matchId: number, score1: number, score2: number) => Promise<void>;
  completeRound: (roundId: number) => Promise<void>;
  uncompleteRound: (roundId: number) => Promise<void>;
  deleteRound: (roundId: number) => Promise<void>;
  completeDraft: (draftId: number, standings: StandingsRow[], allMatches: Match[]) => Promise<void>;
  fetchCompletedDraftStats: () => Promise<void>;
  fetchCompletedDraftMatches: () => Promise<void>;
  upsertDeck: (draftId: number, playerId: number, colors: DeckColors) => Promise<void>;
  renameDraft: (draftId: number, name: string) => Promise<void>;
  deleteDraft: (draftId: number) => Promise<void>;
}

type DeckColors = Pick<DraftDeck, 'is_white' | 'is_blue' | 'is_black' | 'is_red' | 'is_green' | 'is_colorless'>;

export const useDraftStore = create<DraftState>((set, get) => ({
  drafts: [],
  rounds: {},
  matches: {},
  playerStats: {},
  decks: {},
  isLoading: false,
  error: null,

  fetchDrafts: async () => {
    set({ isLoading: true, error: null });
    const { data, error } = await supabase
      .from('drafts')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) {
      toast.error(error.message);
      set({ error: error.message, isLoading: false });
      return;
    }
    const drafts = (data ?? []).map((d) => ({
      ...d,
      created_at: new Date(d.created_at),
    })) as Draft[];
    set({ drafts, isLoading: false });
  },

  fetchDraftDetails: async (draftId: number) => {
    set({ isLoading: true, error: null });

    // Draft rounds
    const { data: roundsData, error: roundsError } = await supabase
      .from('rounds')
      .select('*')
      .eq('draft_id', draftId)
      .order('round_number');
    if (roundsError) {
      toast.error(roundsError.message);
      set({ error: roundsError.message, isLoading: false });
      return;
    }
    const draftRounds = (roundsData ?? []) as Round[];

    // Matches for all rounds
    const roundIds = draftRounds.map((r) => r.id);
    const roundMatches: Record<number, Match[]> = {};
    if (roundIds.length > 0) {
      const { data: matchesData, error: matchesError } = await supabase
        .from('matches')
        .select('*')
        .in('round_id', roundIds);
      if (matchesError) {
        toast.error(matchesError.message);
        set({ error: matchesError.message, isLoading: false });
        return;
      }
      for (const match of (matchesData ?? []) as Match[]) {
        if (!roundMatches[match.round_id]) roundMatches[match.round_id] = [];
        roundMatches[match.round_id].push(match);
      }
    }

    // Player stats
    const { data: statsData, error: statsError } = await supabase
      .from('draft_player_stats')
      .select('*')
      .eq('draft_id', draftId);

    // Decks
    const { data: decksData, error: decksError } = await supabase
      .from('draft_decks')
      .select('*')
      .eq('draft_id', draftId);

    const firstError = statsError?.message ?? decksError?.message ?? null;
    if (firstError) toast.error(firstError);

    set((state) => ({
      rounds: { ...state.rounds, [draftId]: draftRounds },
      matches: { ...state.matches, ...roundMatches },
      playerStats: {
        ...state.playerStats,
        [draftId]: (statsData ?? []) as DraftPlayerStats[],
      },
      decks: { ...state.decks, [draftId]: (decksData ?? []) as DraftDeck[] },
      isLoading: false,
      error: firstError,
    }));
  },

  createDraft: async (name: string, playerIds: number[]) => {
    set({ isLoading: true, error: null });
    const { data, error } = await supabase
      .from('drafts')
      .insert({ name, player_ids: playerIds, completed: false })
      .select()
      .single();
    if (error) {
      toast.error(error.message);
      set({ error: error.message, isLoading: false });
      throw new Error(error.message);
    }
    const newDraft: Draft = { ...data, created_at: new Date(data.created_at) };

    const { data: roundData, error: roundError } = await supabase
      .from('rounds')
      .insert({ draft_id: newDraft.id, round_number: 1, completed: false })
      .select()
      .single();
    if (roundError) {
      toast.error(roundError.message);
      set({ error: roundError.message, isLoading: false });
      throw new Error(roundError.message);
    }
    const firstRound = roundData as Round;

    const round1Inserts = [];
    for (let i = 0; i + 1 < playerIds.length; i += 2) {
      round1Inserts.push({
        round_id: firstRound.id,
        player_1_id: playerIds[i],
        player_2_id: playerIds[i + 1],
        score_1: 0,
        score_2: 0,
      });
    }
    if (playerIds.length % 2 === 1) {
      const byePlayer = playerIds[playerIds.length - 1];
      round1Inserts.push({
        round_id: firstRound.id,
        player_1_id: byePlayer,
        player_2_id: byePlayer,
        score_1: 2,
        score_2: 0,
      });
    }
    const { data: round1Data, error: round1Error } = await supabase
      .from('matches')
      .insert(round1Inserts)
      .select();
    if (round1Error) {
      toast.error(round1Error.message);
      set({ error: round1Error.message, isLoading: false });
      throw new Error(round1Error.message);
    }
    const round1Matches = (round1Data ?? []) as Match[];

    set((state) => ({
      drafts: [newDraft, ...state.drafts],
      rounds: { ...state.rounds, [newDraft.id]: [firstRound] },
      matches: { ...state.matches, [firstRound.id]: round1Matches },
      isLoading: false,
    }));
    return newDraft;
  },

  addRound: async (draftId: number) => {
    set({ isLoading: true, error: null });
    const draftRounds = get().rounds[draftId] ?? [];
    const { data, error } = await supabase
      .from('rounds')
      .insert({ draft_id: draftId, round_number: draftRounds.length + 1, completed: false })
      .select()
      .single();
    if (error) {
      toast.error(error.message);
      set({ error: error.message, isLoading: false });
      throw new Error(error.message);
    }
    const newRound = data as Round;
    set((state) => ({
      rounds: { ...state.rounds, [draftId]: [...draftRounds, newRound] },
      matches: { ...state.matches, [newRound.id]: [] },
      isLoading: false,
    }));
    return newRound;
  },

  addRoundWithMatches: async (draftId, pairings) => {
    set({ isLoading: true, error: null });
    const draftRounds = get().rounds[draftId] ?? [];
    const { data, error } = await supabase
      .from('rounds')
      .insert({ draft_id: draftId, round_number: draftRounds.length + 1, completed: false })
      .select()
      .single();
    if (error) {
      toast.error(error.message);
      set({ error: error.message, isLoading: false });
      throw new Error(error.message);
    }
    const newRound = data as Round;

    const matchInserts = pairings.map(([p1, p2]) => ({
      round_id: newRound.id,
      player_1_id: p1,
      player_2_id: p2,
      score_1: p1 === p2 ? 2 : 0,
      score_2: 0,
    }));
    const { data: matchesData, error: matchesError } = await supabase
      .from('matches')
      .insert(matchInserts)
      .select();
    if (matchesError) {
      toast.error(matchesError.message);
      set({ error: matchesError.message, isLoading: false });
      throw new Error(matchesError.message);
    }
    const newMatches = (matchesData ?? []) as Match[];

    set((state) => ({
      rounds: { ...state.rounds, [draftId]: [...draftRounds, newRound] },
      matches: { ...state.matches, [newRound.id]: newMatches },
      isLoading: false,
    }));
    return newRound;
  },

  updateMatch: async (matchId, score1, score2) => {
    const { error } = await supabase
      .from('matches')
      .update({ score_1: score1, score_2: score2 })
      .eq('id', matchId);
    if (error) {
      toast.error(error.message);
      set({ error: error.message });
      throw new Error(error.message);
    }
    set((state) => {
      const updated: Record<number, Match[]> = {};
      for (const key of Object.keys(state.matches)) {
        const rid = +key;
        updated[rid] = state.matches[rid].map((m) =>
          m.id === matchId ? { ...m, score_1: score1, score_2: score2 } : m,
        );
      }
      return { matches: updated };
    });
  },

  completeRound: async (roundId) => {
    const { error } = await supabase
      .from('rounds')
      .update({ completed: true })
      .eq('id', roundId);
    if (error) {
      toast.error(error.message);
      set({ error: error.message });
      throw new Error(error.message);
    }
    set((state) => {
      const updated: Record<number, Round[]> = {};
      for (const key of Object.keys(state.rounds)) {
        const did = +key;
        updated[did] = state.rounds[did].map((r) =>
          r.id === roundId ? { ...r, completed: true } : r,
        );
      }
      return { rounds: updated };
    });
  },

  uncompleteRound: async (roundId) => {
    const { error } = await supabase
      .from('rounds')
      .update({ completed: false })
      .eq('id', roundId);
    if (error) {
      toast.error(error.message);
      set({ error: error.message });
      throw new Error(error.message);
    }
    set((state) => {
      const updated: Record<number, Round[]> = {};
      for (const key of Object.keys(state.rounds)) {
        const did = +key;
        updated[did] = state.rounds[did].map((r) =>
          r.id === roundId ? { ...r, completed: false } : r,
        );
      }
      return { rounds: updated };
    });
  },

  deleteRound: async (roundId) => {
    await supabase.from('matches').delete().eq('round_id', roundId);
    const { error } = await supabase.from('rounds').delete().eq('id', roundId);
    if (error) {
      toast.error(error.message);
      set({ error: error.message });
      throw new Error(error.message);
    }
    set((state) => {
      const updatedMatches = { ...state.matches };
      delete updatedMatches[roundId];
      const updatedRounds: Record<number, Round[]> = {};
      for (const key of Object.keys(state.rounds)) {
        const did = +key;
        updatedRounds[did] = state.rounds[did].filter((r) => r.id !== roundId);
      }
      return { rounds: updatedRounds, matches: updatedMatches };
    });
  },

  completeDraft: async (draftId, standings, allMatches) => {
    const statsRows = standings.map((row) => {
      const faced = allMatches
        .filter((m) => m.player_1_id !== m.player_2_id && (m.player_1_id === row.playerId || m.player_2_id === row.playerId))
        .map((m) => (m.player_1_id === row.playerId ? m.player_2_id : m.player_1_id));
      return {
        draft_id: draftId,
        player_id: row.playerId,
        rank: row.rank,
        points: row.points,
        match_wins: row.matchWins,
        match_losses: row.matchLosses,
        match_draws: row.matchDraws,
        match_played: row.matchPlayed,
        games_played: row.gamesWon + row.gamesLost,
        games_won: row.gamesWon,
        games_lost: row.gamesLost,
        faced_opponents: faced,
        match_win_percentage: row.mwp,
        game_win_percentage: row.gwp,
        opponent_match_win_percentage: row.omwp,
        opponent_game_win_percentage: row.ogwp,
      };
    });

    await supabase.from('draft_player_stats').delete().eq('draft_id', draftId);
    const { data: savedStats, error: statsError } = await supabase
      .from('draft_player_stats')
      .insert(statsRows)
      .select();
    if (statsError) {
      toast.error(statsError.message);
      set({ error: statsError.message });
      throw new Error(statsError.message);
    }

    const { error } = await supabase
      .from('drafts')
      .update({ completed: true })
      .eq('id', draftId);
    if (error) {
      toast.error(error.message);
      set({ error: error.message });
      throw new Error(error.message);
    }

    set((state) => ({
      drafts: state.drafts.map((d) => d.id === draftId ? { ...d, completed: true } : d),
      playerStats: { ...state.playerStats, [draftId]: (savedStats ?? []) as DraftPlayerStats[] },
    }));
  },

  recordMatch: async (roundId: number, match: Omit<Match, 'id'>) => {
    set({ isLoading: true, error: null });
    const { data, error } = await supabase
      .from('matches')
      .insert(match)
      .select()
      .single();
    if (error) {
      toast.error(error.message);
      set({ error: error.message, isLoading: false });
      throw new Error(error.message);
    }
    const newMatch = data as Match;
    set((state) => ({
      matches: {
        ...state.matches,
        [roundId]: [...(state.matches[roundId] ?? []), newMatch],
      },
      isLoading: false,
    }));
    return newMatch;
  },

  fetchCompletedDraftMatches: async () => {
    const completedIds = get().drafts.filter((d) => d.completed).map((d) => d.id);
    if (completedIds.length === 0) return;
    const { data: roundsData } = await supabase
      .from('rounds')
      .select('*')
      .in('draft_id', completedIds)
      .order('round_number');
    const roundsByDraft: Record<number, Round[]> = {};
    for (const r of (roundsData ?? []) as Round[]) {
      (roundsByDraft[r.draft_id] ??= []).push(r);
    }
    const roundIds = ((roundsData ?? []) as Round[]).map((r) => r.id);
    const matchesByRound: Record<number, Match[]> = {};
    if (roundIds.length > 0) {
      const { data: matchesData } = await supabase
        .from('matches')
        .select('*')
        .in('round_id', roundIds);
      for (const m of (matchesData ?? []) as Match[]) {
        (matchesByRound[m.round_id] ??= []).push(m);
      }
    }
    set((state) => ({
      rounds: { ...state.rounds, ...roundsByDraft },
      matches: { ...state.matches, ...matchesByRound },
    }));
  },

  fetchCompletedDraftStats: async () => {
    const ids = get().drafts.filter((d) => d.completed).map((d) => d.id);
    if (ids.length === 0) return;
    const [statsRes, decksRes] = await Promise.all([
      supabase.from('draft_player_stats').select('*').in('draft_id', ids),
      supabase.from('draft_decks').select('*').in('draft_id', ids),
    ]);
    const statsByDraft: Record<number, DraftPlayerStats[]> = {};
    for (const s of (statsRes.data ?? []) as DraftPlayerStats[]) {
      (statsByDraft[s.draft_id] ??= []).push(s);
    }
    const decksByDraft: Record<number, DraftDeck[]> = {};
    for (const d of (decksRes.data ?? []) as DraftDeck[]) {
      (decksByDraft[d.draft_id] ??= []).push(d);
    }
    set((state) => ({
      playerStats: { ...state.playerStats, ...statsByDraft },
      decks: { ...state.decks, ...decksByDraft },
    }));
  },

  renameDraft: async (draftId, name) => {
    const { error } = await supabase
      .from('drafts')
      .update({ name })
      .eq('id', draftId);
    if (error) {
      toast.error(error.message);
      set({ error: error.message });
      throw new Error(error.message);
    }
    set((state) => ({
      drafts: state.drafts.map((d) => (d.id === draftId ? { ...d, name } : d)),
    }));
  },

  deleteDraft: async (draftId) => {
    const roundIds = (get().rounds[draftId] ?? []).map((r) => r.id);
    if (roundIds.length > 0) {
      await supabase.from('matches').delete().in('round_id', roundIds);
    }
    await Promise.all([
      supabase.from('rounds').delete().eq('draft_id', draftId),
      supabase.from('draft_player_stats').delete().eq('draft_id', draftId),
      supabase.from('draft_decks').delete().eq('draft_id', draftId),
    ]);
    const { error } = await supabase.from('drafts').delete().eq('id', draftId);
    if (error) {
      toast.error(error.message);
      set({ error: error.message });
      throw new Error(error.message);
    }
    set((state) => {
      const updatedMatches = { ...state.matches };
      for (const rid of roundIds) delete updatedMatches[rid];
      const { [draftId]: _r, ...remainingRounds } = state.rounds;
      const { [draftId]: _s, ...remainingStats } = state.playerStats;
      const { [draftId]: _d, ...remainingDecks } = state.decks;
      return {
        drafts: state.drafts.filter((d) => d.id !== draftId),
        rounds: remainingRounds,
        matches: updatedMatches,
        playerStats: remainingStats,
        decks: remainingDecks,
      };
    });
  },

  upsertDeck: async (draftId, playerId, colors) => {
    const existing = get().decks[draftId]?.find((d) => d.player_id === playerId);
    let result: DraftDeck;
    if (existing) {
      const { data, error } = await supabase
        .from('draft_decks')
        .update(colors)
        .eq('id', existing.id)
        .select()
        .single();
      if (error) {
        toast.error(error.message);
        set({ error: error.message });
        throw new Error(error.message);
      }
      result = data as DraftDeck;
    } else {
      const { data, error } = await supabase
        .from('draft_decks')
        .insert({ draft_id: draftId, player_id: playerId, ...colors })
        .select()
        .single();
      if (error) {
        toast.error(error.message);
        set({ error: error.message });
        throw new Error(error.message);
      }
      result = data as DraftDeck;
    }
    set((state) => {
      const list = state.decks[draftId] ?? [];
      const updated = list.some((d) => d.player_id === playerId)
        ? list.map((d) => (d.player_id === playerId ? result : d))
        : [...list, result];
      return { decks: { ...state.decks, [draftId]: updated } };
    });
  },
}));
