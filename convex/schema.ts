import { defineSchema, defineTable } from 'convex/server';
import { v } from 'convex/values';

export default defineSchema({
  players: defineTable({
    name: v.string(),
    profile_customization: v.optional(
      v.object({
        avatar_url: v.optional(v.string()),
        crop_x: v.optional(v.number()),
        crop_y: v.optional(v.number()),
        crop_scale: v.optional(v.number()),
        img_w: v.optional(v.number()),
        img_h: v.optional(v.number()),
      }),
    ),
  }),

  drafts: defineTable({
    name: v.string(),
    player_ids: v.array(v.id('players')),
    completed: v.boolean(),
  }),

  rounds: defineTable({
    draft_id: v.id('drafts'),
    round_number: v.number(),
    completed: v.boolean(),
  }).index('by_draft', ['draft_id']),

  matches: defineTable({
    round_id: v.id('rounds'),
    player_1_id: v.id('players'),
    player_2_id: v.id('players'),
    score_1: v.number(),
    score_2: v.number(),
  }).index('by_round', ['round_id']),

  draft_player_stats: defineTable({
    draft_id: v.id('drafts'),
    player_id: v.id('players'),
    rank: v.number(),
    points: v.number(),
    match_wins: v.number(),
    match_losses: v.number(),
    match_draws: v.number(),
    match_played: v.number(),
    games_played: v.number(),
    games_won: v.number(),
    games_lost: v.number(),
    faced_opponents: v.array(v.id('players')),
    match_win_percentage: v.number(),
    game_win_percentage: v.number(),
    opponent_match_win_percentage: v.number(),
    opponent_game_win_percentage: v.number(),
  }).index('by_draft', ['draft_id']),

  draft_decks: defineTable({
    draft_id: v.id('drafts'),
    player_id: v.id('players'),
    is_white: v.boolean(),
    is_blue: v.boolean(),
    is_black: v.boolean(),
    is_red: v.boolean(),
    is_green: v.boolean(),
    is_colorless: v.boolean(),
  }).index('by_draft', ['draft_id']),
});
