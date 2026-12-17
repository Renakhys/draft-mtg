import { mutation, query } from './_generated/server';
import { v } from 'convex/values';
import type { Id } from './_generated/dataModel';
import { generatePairings, standingsFromMatches, validatePairings } from '../src/lib/draftEngine';

// ─── Helpers ─────────────────────────────────────────────────────────────────

function mapDraft(d: { _id: Id<'drafts'>; _creationTime: number; name: string; player_ids: Id<'players'>[]; completed: boolean }) {
  return {
    id: d._id as string,
    created_at: d._creationTime,
    name: d.name,
    player_ids: d.player_ids as string[],
    completed: d.completed,
  };
}

function mapRound(r: { _id: Id<'rounds'>; draft_id: Id<'drafts'>; round_number: number; completed: boolean }) {
  return {
    id: r._id as string,
    draft_id: r.draft_id as string,
    round_number: r.round_number,
    completed: r.completed,
  };
}

function mapMatch(m: { _id: Id<'matches'>; round_id: Id<'rounds'>; player_1_id: Id<'players'>; player_2_id: Id<'players'>; score_1: number; score_2: number }) {
  return {
    id: m._id as string,
    round_id: m.round_id as string,
    player_1_id: m.player_1_id as string,
    player_2_id: m.player_2_id as string,
    score_1: m.score_1,
    score_2: m.score_2,
  };
}

function mapStats(s: {
  _id: Id<'draft_player_stats'>; draft_id: Id<'drafts'>; player_id: Id<'players'>;
  rank: number; points: number; match_wins: number; match_losses: number;
  match_draws: number; match_played: number; games_played: number;
  games_won: number; games_lost: number; faced_opponents: Id<'players'>[];
  match_win_percentage: number; game_win_percentage: number;
  opponent_match_win_percentage: number; opponent_game_win_percentage: number;
}) {
  return {
    id: s._id as string,
    draft_id: s.draft_id as string,
    player_id: s.player_id as string,
    rank: s.rank,
    points: s.points,
    match_wins: s.match_wins,
    match_losses: s.match_losses,
    match_draws: s.match_draws,
    match_played: s.match_played,
    games_played: s.games_played,
    games_won: s.games_won,
    games_lost: s.games_lost,
    faced_opponents: s.faced_opponents as string[],
    match_win_percentage: s.match_win_percentage,
    game_win_percentage: s.game_win_percentage,
    opponent_match_win_percentage: s.opponent_match_win_percentage,
    opponent_game_win_percentage: s.opponent_game_win_percentage,
  };
}

function mapDeck(d: { _id: Id<'draft_decks'>; draft_id: Id<'drafts'>; player_id: Id<'players'>; is_white: boolean; is_blue: boolean; is_black: boolean; is_red: boolean; is_green: boolean; is_colorless: boolean }) {
  return {
    id: d._id as string,
    draft_id: d.draft_id as string,
    player_id: d.player_id as string,
    is_white: d.is_white,
    is_blue: d.is_blue,
    is_black: d.is_black,
    is_red: d.is_red,
    is_green: d.is_green,
    is_colorless: d.is_colorless,
  };
}

// ─── Queries ─────────────────────────────────────────────────────────────────

export const list = query({
  handler: async (ctx) => {
    const docs = await ctx.db.query('drafts').order('desc').collect();
    return docs.map(mapDraft);
  },
});

export const details = query({
  args: { draftId: v.id('drafts') },
  handler: async (ctx, { draftId }) => {
    const roundDocs = await ctx.db
      .query('rounds')
      .withIndex('by_draft', (q) => q.eq('draft_id', draftId))
      .order('asc')
      .collect();

    const matchDocs = (
      await Promise.all(
        roundDocs.map((r) =>
          ctx.db.query('matches').withIndex('by_round', (q) => q.eq('round_id', r._id)).collect(),
        ),
      )
    ).flat();

    const statDocs = await ctx.db
      .query('draft_player_stats')
      .withIndex('by_draft', (q) => q.eq('draft_id', draftId))
      .collect();

    const deckDocs = await ctx.db
      .query('draft_decks')
      .withIndex('by_draft', (q) => q.eq('draft_id', draftId))
      .collect();

    return {
      rounds: roundDocs.map(mapRound),
      matches: matchDocs.map(mapMatch),
      stats: statDocs.map(mapStats),
      decks: deckDocs.map(mapDeck),
    };
  },
});

export const completedWithData = query({
  handler: async (ctx) => {
    const draftDocs = await ctx.db
      .query('drafts')
      .filter((q) => q.eq(q.field('completed'), true))
      .order('desc')
      .collect();

    return await Promise.all(
      draftDocs.map(async (draft) => {
        const roundDocs = await ctx.db
          .query('rounds')
          .withIndex('by_draft', (q) => q.eq('draft_id', draft._id))
          .order('asc')
          .collect();

        const matchDocs = (
          await Promise.all(
            roundDocs.map((r) =>
              ctx.db.query('matches').withIndex('by_round', (q) => q.eq('round_id', r._id)).collect(),
            ),
          )
        ).flat();

        const statDocs = await ctx.db
          .query('draft_player_stats')
          .withIndex('by_draft', (q) => q.eq('draft_id', draft._id))
          .collect();

        const deckDocs = await ctx.db
          .query('draft_decks')
          .withIndex('by_draft', (q) => q.eq('draft_id', draft._id))
          .collect();

        return {
          draft: mapDraft(draft),
          rounds: roundDocs.map(mapRound),
          matches: matchDocs.map(mapMatch),
          stats: statDocs.map(mapStats),
          decks: deckDocs.map(mapDeck),
        };
      }),
    );
  },
});

// ─── Draft mutations ──────────────────────────────────────────────────────────

export const create = mutation({
  args: {
    name: v.string(),
    playerIds: v.array(v.id('players')),
  },
  handler: async (ctx, { name, playerIds }) => {
    const draftId = await ctx.db.insert('drafts', {
      name,
      player_ids: playerIds,
      completed: false,
    });

    const roundId = await ctx.db.insert('rounds', {
      draft_id: draftId,
      round_number: 1,
      completed: false,
    });

    for (let i = 0; i + 1 < playerIds.length; i += 2) {
      await ctx.db.insert('matches', {
        round_id: roundId,
        player_1_id: playerIds[i],
        player_2_id: playerIds[i + 1],
        score_1: 0,
        score_2: 0,
      });
    }

    if (playerIds.length % 2 === 1) {
      const byePlayer = playerIds[playerIds.length - 1];
      await ctx.db.insert('matches', {
        round_id: roundId,
        player_1_id: byePlayer,
        player_2_id: byePlayer,
        score_1: 2,
        score_2: 0,
      });
    }

    const draft = await ctx.db.get(draftId);
    return mapDraft(draft!);
  },
});

export const rename = mutation({
  args: { draftId: v.id('drafts'), name: v.string() },
  handler: async (ctx, { draftId, name }) => {
    await ctx.db.patch(draftId, { name });
  },
});

export const remove = mutation({
  args: { draftId: v.id('drafts') },
  handler: async (ctx, { draftId }) => {
    const rounds = await ctx.db
      .query('rounds')
      .withIndex('by_draft', (q) => q.eq('draft_id', draftId))
      .collect();

    for (const round of rounds) {
      const roundMatches = await ctx.db
        .query('matches')
        .withIndex('by_round', (q) => q.eq('round_id', round._id))
        .collect();
      for (const m of roundMatches) await ctx.db.delete(m._id);
      await ctx.db.delete(round._id);
    }

    const stats = await ctx.db
      .query('draft_player_stats')
      .withIndex('by_draft', (q) => q.eq('draft_id', draftId))
      .collect();
    for (const s of stats) await ctx.db.delete(s._id);

    const decks = await ctx.db
      .query('draft_decks')
      .withIndex('by_draft', (q) => q.eq('draft_id', draftId))
      .collect();
    for (const d of decks) await ctx.db.delete(d._id);

    await ctx.db.delete(draftId);
  },
});

export const complete = mutation({
  args: {
    draftId: v.id('drafts'),
    standings: v.array(
      v.object({
        playerId: v.id('players'),
        rank: v.number(),
        points: v.number(),
        matchWins: v.number(),
        matchLosses: v.number(),
        matchDraws: v.number(),
        matchPlayed: v.number(),
        gamesWon: v.number(),
        gamesLost: v.number(),
        mwp: v.number(),
        gwp: v.number(),
        omwp: v.number(),
        ogwp: v.number(),
        facedOpponents: v.array(v.id('players')),
      }),
    ),
  },
  handler: async (ctx, { draftId, standings }) => {
    const old = await ctx.db
      .query('draft_player_stats')
      .withIndex('by_draft', (q) => q.eq('draft_id', draftId))
      .collect();
    for (const s of old) await ctx.db.delete(s._id);

    for (const row of standings) {
      await ctx.db.insert('draft_player_stats', {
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
        faced_opponents: row.facedOpponents,
        match_win_percentage: row.mwp,
        game_win_percentage: row.gwp,
        opponent_match_win_percentage: row.omwp,
        opponent_game_win_percentage: row.ogwp,
      });
    }

    await ctx.db.patch(draftId, { completed: true });
  },
});

// ─── Round mutations ──────────────────────────────────────────────────────────

/**
 * Create the next Swiss round. Pairings are computed HERE, inside the
 * transaction, from the matches stored in the DB: the client can't send
 * stale/wrong pairings, and two concurrent calls (double tap, two devices)
 * can't create the same round twice.
 * `pairings` is accepted only for compatibility with older app builds and ignored.
 */
export const addRoundWithMatches = mutation({
  args: {
    draftId: v.id('drafts'),
    roundNumber: v.number(),
    pairings: v.optional(v.array(v.array(v.id('players')))),
  },
  handler: async (ctx, { draftId, roundNumber }) => {
    const draft = await ctx.db.get(draftId);
    if (!draft) throw new Error('Draft not found');
    if (draft.completed) throw new Error('Draft already completed');

    const existingRounds = await ctx.db
      .query('rounds')
      .withIndex('by_draft', (q) => q.eq('draft_id', draftId))
      .collect();
    existingRounds.sort((a, b) => a.round_number - b.round_number);

    // Idempotent: the round already exists (double tap / other device) → return it.
    const already = existingRounds.find((r) => r.round_number === roundNumber);
    if (already) return mapRound(already);

    const last = existingRounds[existingRounds.length - 1];
    if (!last || last.round_number !== roundNumber - 1) {
      throw new Error(`Cannot create round ${roundNumber}: previous round missing`);
    }
    if (!last.completed) throw new Error('Previous round is not completed');

    const allMatches = (
      await Promise.all(
        existingRounds.map((r) =>
          ctx.db.query('matches').withIndex('by_round', (q) => q.eq('round_id', r._id)).collect(),
        ),
      )
    ).flat().map(mapMatch);

    const playerIds = draft.player_ids as string[];
    const pairings = generatePairings(standingsFromMatches(playerIds, allMatches), allMatches);
    const invalid = validatePairings(playerIds, pairings);
    if (invalid) throw new Error(`Invalid pairings: ${invalid}`);

    const roundId = await ctx.db.insert('rounds', {
      draft_id: draftId,
      round_number: roundNumber,
      completed: false,
    });

    for (const [p1, p2] of pairings) {
      await ctx.db.insert('matches', {
        round_id: roundId,
        player_1_id: p1 as Id<'players'>,
        player_2_id: p2 as Id<'players'>,
        score_1: p1 === p2 ? 2 : 0,
        score_2: 0,
      });
    }

    const round = await ctx.db.get(roundId);
    return mapRound(round!);
  },
});

export const completeRound = mutation({
  args: { roundId: v.id('rounds') },
  handler: async (ctx, { roundId }) => {
    await ctx.db.patch(roundId, { completed: true });
  },
});

export const uncompleteRound = mutation({
  args: { roundId: v.id('rounds') },
  handler: async (ctx, { roundId }) => {
    await ctx.db.patch(roundId, { completed: false });
  },
});

export const deleteRound = mutation({
  args: { roundId: v.id('rounds') },
  handler: async (ctx, { roundId }) => {
    const roundMatches = await ctx.db
      .query('matches')
      .withIndex('by_round', (q) => q.eq('round_id', roundId))
      .collect();
    for (const m of roundMatches) await ctx.db.delete(m._id);
    await ctx.db.delete(roundId);
  },
});

// ─── Match mutations ──────────────────────────────────────────────────────────

export const updateMatchScore = mutation({
  args: { matchId: v.id('matches'), score1: v.number(), score2: v.number() },
  handler: async (ctx, { matchId, score1, score2 }) => {
    await ctx.db.patch(matchId, { score_1: score1, score_2: score2 });
  },
});

// ─── Deck mutations ───────────────────────────────────────────────────────────

export const upsertDeck = mutation({
  args: {
    draftId: v.id('drafts'),
    playerId: v.id('players'),
    is_white: v.boolean(),
    is_blue: v.boolean(),
    is_black: v.boolean(),
    is_red: v.boolean(),
    is_green: v.boolean(),
    is_colorless: v.boolean(),
  },
  handler: async (ctx, { draftId, playerId, ...colors }) => {
    const existing = await ctx.db
      .query('draft_decks')
      .withIndex('by_draft', (q) => q.eq('draft_id', draftId))
      .filter((q) => q.eq(q.field('player_id'), playerId))
      .first();

    if (existing) {
      await ctx.db.patch(existing._id, colors);
    } else {
      await ctx.db.insert('draft_decks', { draft_id: draftId, player_id: playerId, ...colors });
    }
  },
});
