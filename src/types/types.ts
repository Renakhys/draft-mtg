export interface ProfileCustomization {
  avatar_url?: string;
  crop_x?: number;   // 0-100, position within cover-scaled overflow
  crop_y?: number;   // 0-100
  crop_scale?: number; // additional zoom multiplier on top of cover-fit (>=1)
  img_w?: number;    // natural image width (px) — needed to compute overflow in Avatar
  img_h?: number;    // natural image height (px)
}

export interface Player {
  id: number;
  name: string;
  profile_customization?: ProfileCustomization | null;
}

export interface Draft {
  id: number;
  name: string;
  created_at: Date;
  player_ids: number[];
  completed: boolean;
}

export interface Round {
  id: number;
  draft_id: number;
  round_number: number;
  completed: boolean;
}

export interface Match {
  id: number;
  round_id: number;
  player_1_id: number;
  player_2_id: number;
  score_1: number;
  score_2: number;
}

export interface DraftRound {
  id: number;
  round: Round;
  matches: Match[];
};

export interface DraftPlayerStats {
  id: number;
  draft_id: number;
  player_id: number;
  rank: number;
  points: number;
  match_wins: number;
  match_losses: number;
  match_draws: number;
  match_played: number;
  games_played: number;
  games_won: number;
  games_lost: number;
  faced_opponents: number[];

  match_win_percentage: number;
  game_win_percentage: number;
  opponent_match_win_percentage: number;
  opponent_game_win_percentage: number;
}

export interface DraftDeck {
  id: number;
  player_id: number;
  draft_id: number;
  is_red: boolean;
  is_blue: boolean;
  is_green: boolean;
  is_white: boolean;
  is_black: boolean;
  is_colorless: boolean;
};