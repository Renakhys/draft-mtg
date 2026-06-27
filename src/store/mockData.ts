import type { Draft, DraftDeck, DraftPlayerStats, Match, Player, Round } from '../types/types';

export const MOCK_PLAYERS: Player[] = [
  { id: '1', name: 'Marco' },
  { id: '2', name: 'Luca' },
  { id: '3', name: 'Sara' },
  { id: '4', name: 'Giulia' },
  { id: '5', name: 'Davide' },
  { id: '6', name: 'Elena' },
];

export const MOCK_DRAFTS: Draft[] = [
  {
    id: '1',
    name: 'Foundations #1',
    created_at: new Date('2025-01-15').getTime(),
    player_ids: ['1', '2', '3', '4', '5', '6'],
    completed: true,
  },
  {
    id: '2',
    name: 'Foundations #2',
    created_at: new Date('2025-02-03').getTime(),
    player_ids: ['1', '2', '3', '4', '5', '6'],
    completed: true,
  },
];

export const MOCK_ROUNDS: Round[] = [
  // Draft 1
  { id: '1', draft_id: '1', round_number: 1, completed: true },
  { id: '2', draft_id: '1', round_number: 2, completed: true },
  { id: '3', draft_id: '1', round_number: 3, completed: true },
  // Draft 2
  { id: '4', draft_id: '2', round_number: 1, completed: true },
  { id: '5', draft_id: '2', round_number: 2, completed: true },
  { id: '6', draft_id: '2', round_number: 3, completed: true },
];

export const MOCK_MATCHES: Match[] = [
  // Draft 1, Round 1 — Marco>Luca 2-1, Sara>Giulia 2-0, Elena>Davide 2-1
  { id: '1',  round_id: '1', player_1_id: '1', player_2_id: '2', score_1: 2, score_2: 1 },
  { id: '2',  round_id: '1', player_1_id: '3', player_2_id: '4', score_1: 2, score_2: 0 },
  { id: '3',  round_id: '1', player_1_id: '5', player_2_id: '6', score_1: 1, score_2: 2 },
  // Draft 1, Round 2 — Marco>Sara 2-0, Luca>Elena 2-1, Giulia>Davide 2-1
  { id: '4',  round_id: '2', player_1_id: '1', player_2_id: '3', score_1: 2, score_2: 0 },
  { id: '5',  round_id: '2', player_1_id: '2', player_2_id: '6', score_1: 2, score_2: 1 },
  { id: '6',  round_id: '2', player_1_id: '4', player_2_id: '5', score_1: 2, score_2: 1 },
  // Draft 1, Round 3 — Marco>Elena 2-1, Luca>Giulia 2-0, Sara>Davide 2-1
  { id: '7',  round_id: '3', player_1_id: '1', player_2_id: '6', score_1: 2, score_2: 1 },
  { id: '8',  round_id: '3', player_1_id: '2', player_2_id: '4', score_1: 2, score_2: 0 },
  { id: '9',  round_id: '3', player_1_id: '3', player_2_id: '5', score_1: 2, score_2: 1 },
  // Draft 2, Round 1 — Luca>Davide 2-0, Elena>Sara 2-1, Giulia>Marco 2-0
  { id: '10', round_id: '4', player_1_id: '2', player_2_id: '5', score_1: 2, score_2: 0 },
  { id: '11', round_id: '4', player_1_id: '3', player_2_id: '6', score_1: 1, score_2: 2 },
  { id: '12', round_id: '4', player_1_id: '1', player_2_id: '4', score_1: 0, score_2: 2 },
  // Draft 2, Round 2 — Giulia>Luca 2-1, Elena>Marco 2-0, Sara>Davide 2-1
  { id: '13', round_id: '5', player_1_id: '4', player_2_id: '2', score_1: 2, score_2: 1 },
  { id: '14', round_id: '5', player_1_id: '6', player_2_id: '1', score_1: 2, score_2: 0 },
  { id: '15', round_id: '5', player_1_id: '3', player_2_id: '5', score_1: 2, score_2: 1 },
  // Draft 2, Round 3 — Giulia>Elena 2-1, Luca>Sara 2-1, Marco>Davide 2-0
  { id: '16', round_id: '6', player_1_id: '4', player_2_id: '6', score_1: 2, score_2: 1 },
  { id: '17', round_id: '6', player_1_id: '2', player_2_id: '3', score_1: 2, score_2: 1 },
  { id: '18', round_id: '6', player_1_id: '1', player_2_id: '5', score_1: 2, score_2: 0 },
];

export const MOCK_PLAYER_STATS: Record<string, DraftPlayerStats[]> = {
  '1': [
    { id: '1',  draft_id: '1', player_id: '1', rank: 1, points: 9, match_wins: 3, match_losses: 0, match_draws: 0, match_played: 3, games_played: 8, games_won: 6, games_lost: 2, faced_opponents: ['2', '3', '6'], match_win_percentage: 1.000, game_win_percentage: 0.750, opponent_match_win_percentage: 0.556, opponent_game_win_percentage: 0.547 },
    { id: '7',  draft_id: '2', player_id: '1', rank: 4, points: 3, match_wins: 1, match_losses: 2, match_draws: 0, match_played: 3, games_played: 6, games_won: 2, games_lost: 4, faced_opponents: ['4', '6', '5'], match_win_percentage: 0.333, game_win_percentage: 0.333, opponent_match_win_percentage: 0.667, opponent_game_win_percentage: 0.506 },
  ],
  '2': [
    { id: '2',  draft_id: '1', player_id: '2', rank: 2, points: 6, match_wins: 2, match_losses: 1, match_draws: 0, match_played: 3, games_played: 8, games_won: 5, games_lost: 3, faced_opponents: ['1', '6', '4'], match_win_percentage: 0.667, game_win_percentage: 0.625, opponent_match_win_percentage: 0.556, opponent_game_win_percentage: 0.493 },
    { id: '8',  draft_id: '2', player_id: '2', rank: 3, points: 6, match_wins: 2, match_losses: 1, match_draws: 0, match_played: 3, games_played: 8, games_won: 5, games_lost: 3, faced_opponents: ['5', '4', '3'], match_win_percentage: 0.667, game_win_percentage: 0.625, opponent_match_win_percentage: 0.556, opponent_game_win_percentage: 0.446 },
  ],
  '3': [
    { id: '3',  draft_id: '1', player_id: '3', rank: 3, points: 6, match_wins: 2, match_losses: 1, match_draws: 0, match_played: 3, games_played: 7, games_won: 4, games_lost: 3, faced_opponents: ['4', '1', '5'], match_win_percentage: 0.667, game_win_percentage: 0.571, opponent_match_win_percentage: 0.556, opponent_game_win_percentage: 0.456 },
    { id: '9',  draft_id: '2', player_id: '3', rank: 5, points: 3, match_wins: 1, match_losses: 2, match_draws: 0, match_played: 3, games_played: 9, games_won: 4, games_lost: 5, faced_opponents: ['6', '5', '2'], match_win_percentage: 0.333, game_win_percentage: 0.444, opponent_match_win_percentage: 0.556, opponent_game_win_percentage: 0.464 },
  ],
  '4': [
    { id: '4',  draft_id: '1', player_id: '4', rank: 5, points: 3, match_wins: 1, match_losses: 2, match_draws: 0, match_played: 3, games_played: 7, games_won: 2, games_lost: 5, faced_opponents: ['3', '5', '2'], match_win_percentage: 0.333, game_win_percentage: 0.286, opponent_match_win_percentage: 0.556, opponent_game_win_percentage: 0.510 },
    { id: '10', draft_id: '2', player_id: '4', rank: 1, points: 9, match_wins: 3, match_losses: 0, match_draws: 0, match_played: 3, games_played: 8, games_won: 6, games_lost: 2, faced_opponents: ['1', '2', '6'], match_win_percentage: 1.000, game_win_percentage: 0.750, opponent_match_win_percentage: 0.556, opponent_game_win_percentage: 0.528 },
  ],
  '5': [
    { id: '5',  draft_id: '1', player_id: '5', rank: 6, points: 0, match_wins: 0, match_losses: 3, match_draws: 0, match_played: 3, games_played: 9, games_won: 3, games_lost: 6, faced_opponents: ['6', '4', '3'], match_win_percentage: 0.333, game_win_percentage: 0.333, opponent_match_win_percentage: 0.444, opponent_game_win_percentage: 0.434 },
    { id: '11', draft_id: '2', player_id: '5', rank: 6, points: 0, match_wins: 0, match_losses: 3, match_draws: 0, match_played: 3, games_played: 7, games_won: 1, games_lost: 6, faced_opponents: ['2', '3', '1'], match_win_percentage: 0.333, game_win_percentage: 0.143, opponent_match_win_percentage: 0.444, opponent_game_win_percentage: 0.467 },
  ],
  '6': [
    { id: '6',  draft_id: '1', player_id: '6', rank: 4, points: 3, match_wins: 1, match_losses: 2, match_draws: 0, match_played: 3, games_played: 9, games_won: 4, games_lost: 5, faced_opponents: ['5', '2', '1'], match_win_percentage: 0.333, game_win_percentage: 0.444, opponent_match_win_percentage: 0.667, opponent_game_win_percentage: 0.569 },
    { id: '12', draft_id: '2', player_id: '6', rank: 2, points: 6, match_wins: 2, match_losses: 1, match_draws: 0, match_played: 3, games_played: 8, games_won: 5, games_lost: 3, faced_opponents: ['3', '1', '4'], match_win_percentage: 0.667, game_win_percentage: 0.625, opponent_match_win_percentage: 0.556, opponent_game_win_percentage: 0.509 },
  ],
};

export const MOCK_DECKS: DraftDeck[] = [
  // Draft 1
  { id: '1',  player_id: '1', draft_id: '1', is_white: true,  is_blue: false, is_black: false, is_red: true,  is_green: false, is_colorless: false },
  { id: '2',  player_id: '2', draft_id: '1', is_white: false, is_blue: true,  is_black: false, is_red: false, is_green: true,  is_colorless: false },
  { id: '3',  player_id: '3', draft_id: '1', is_white: false, is_blue: false, is_black: true,  is_red: true,  is_green: false, is_colorless: false },
  { id: '4',  player_id: '4', draft_id: '1', is_white: true,  is_blue: true,  is_black: false, is_red: false, is_green: false, is_colorless: false },
  { id: '5',  player_id: '5', draft_id: '1', is_white: false, is_blue: false, is_black: true,  is_red: false, is_green: true,  is_colorless: false },
  { id: '6',  player_id: '6', draft_id: '1', is_white: false, is_blue: false, is_black: false, is_red: true,  is_green: true,  is_colorless: false },
  // Draft 2
  { id: '7',  player_id: '1', draft_id: '2', is_white: false, is_blue: true,  is_black: true,  is_red: false, is_green: false, is_colorless: false },
  { id: '8',  player_id: '2', draft_id: '2', is_white: true,  is_blue: false, is_black: false, is_red: true,  is_green: false, is_colorless: false },
  { id: '9',  player_id: '3', draft_id: '2', is_white: true,  is_blue: false, is_black: false, is_red: false, is_green: true,  is_colorless: false },
  { id: '10', player_id: '4', draft_id: '2', is_white: false, is_blue: true,  is_black: false, is_red: true,  is_green: false, is_colorless: false },
  { id: '11', player_id: '5', draft_id: '2', is_white: false, is_blue: false, is_black: true,  is_red: false, is_green: true,  is_colorless: false },
  { id: '12', player_id: '6', draft_id: '2', is_white: true,  is_blue: true,  is_black: false, is_red: false, is_green: false, is_colorless: false },
];
