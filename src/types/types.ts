export interface ProfileCustomization {
  avatar_url?: string;
  crop_x?: number;
  crop_y?: number;
  crop_scale?: number;
  img_w?: number;
  img_h?: number;
}

export interface Player {
  id: string;
  name: string;
  profile_customization?: ProfileCustomization | null;
}

export interface Draft {
  id: string;
  name: string;
  created_at: number; // ms timestamp (_creationTime from Convex)
  player_ids: string[];
  completed: boolean;
}

export interface Round {
  id: string;
  draft_id: string;
  round_number: number;
  completed: boolean;
}

export interface Match {
  id: string;
  round_id: string;
  player_1_id: string;
  player_2_id: string;
  score_1: number;
  score_2: number;
}

export interface DraftRound {
  id: string;
  round: Round;
  matches: Match[];
}

export interface DraftPlayerStats {
  id: string;
  draft_id: string;
  player_id: string;
  rank: number;
  points: number;
  match_wins: number;
  match_losses: number;
  match_draws: number;
  match_played: number;
  games_played: number;
  games_won: number;
  games_lost: number;
  faced_opponents: string[];
  match_win_percentage: number;
  game_win_percentage: number;
  opponent_match_win_percentage: number;
  opponent_game_win_percentage: number;
}

export interface DraftDeck {
  id: string;
  player_id: string;
  draft_id: string;
  is_red: boolean;
  is_blue: boolean;
  is_green: boolean;
  is_white: boolean;
  is_black: boolean;
  is_colorless: boolean;
}
