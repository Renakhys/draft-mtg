/// <reference types="node" />
// Run with: npm test
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import type { DraftDeck, DraftPlayerStats, Match } from '../types/types';
import { computeLeaderboard, computePlayerStats, type CompletedDraftData } from './playerStats.ts';

const stat = (player_id: string, rank: number, w: number, l: number, gw: number, gl: number): DraftPlayerStats => ({
  id: player_id, draft_id: 'd', player_id, rank, points: w * 3, match_wins: w, match_losses: l, match_draws: 0,
  match_played: w + l, games_played: gw + gl, games_won: gw, games_lost: gl, faced_opponents: [],
  match_win_percentage: 0, game_win_percentage: 0, opponent_match_win_percentage: 0, opponent_game_win_percentage: 0,
});
const match = (p1: string, p2: string, s1: number, s2: number): Match =>
  ({ id: `${p1}${p2}`, round_id: 'r1', player_1_id: p1, player_2_id: p2, score_1: s1, score_2: s2 });
const deck = (player_id: string, colors: (keyof DraftDeck)[]): DraftDeck => {
  const d: DraftDeck = { id: player_id, draft_id: 'd', player_id, is_white: false, is_blue: false, is_black: false, is_red: false, is_green: false, is_colorless: false };
  for (const c of colors) (d[c] as boolean) = true;
  return d;
};

// 3 players: A beats B 2-1, C has a bye
const data: CompletedDraftData[] = [{
  draft: { id: 'd', name: 'X', created_at: 0, player_ids: ['A', 'B', 'C'], completed: true },
  rounds: [{ id: 'r1', draft_id: 'd', round_number: 1, completed: true }],
  matches: [match('A', 'B', 2, 1), match('C', 'C', 2, 0)],
  stats: [stat('A', 1, 1, 0, 2, 1), stat('C', 2, 1, 0, 2, 0), stat('B', 3, 0, 1, 1, 2)],
  decks: [deck('A', ['is_red']), deck('B', ['is_blue', 'is_green'])],
}];

describe('computePlayerStats', () => {
  it('aggregates record, placements and titles', () => {
    const s = computePlayerStats(data, 'A');
    assert.deepEqual(s.total, { mw: 1, ml: 0, md: 0, gw: 2, gl: 1 });
    assert.equal(s.drafts, 1);
    assert.equal(s.titles, 1);
    assert.deepEqual(s.placements, { 1: 1 });
  });
  it('head to head and colours', () => {
    const s = computePlayerStats(data, 'A');
    assert.deepEqual(s.vsOpponents, { B: { mw: 1, ml: 0, md: 0, gw: 2, gl: 1 } });
    assert.deepEqual(Object.keys(s.ownColors), ['is_red']);
    assert.deepEqual(Object.keys(s.opponentColors).sort(), ['is_blue', 'is_green']);
  });
  it('a bye is not a match against yourself', () => {
    const s = computePlayerStats(data, 'C');
    assert.deepEqual(s.vsOpponents, {});
    assert.deepEqual(s.opponentColors, {});
  });
  it('players without drafts', () => {
    assert.equal(computePlayerStats(data, 'Z').drafts, 0);
  });
});

describe('computeLeaderboard', () => {
  it('sorts by match win rate, skips players without drafts', () => {
    const lb = computeLeaderboard(data, ['B', 'A', 'C', 'Z']);
    assert.deepEqual(lb.map((r) => r.playerId), ['A', 'C', 'B']); // A and C 100%, A has the title
  });
});
