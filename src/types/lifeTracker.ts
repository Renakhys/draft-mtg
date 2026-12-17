export type PanelBackground =
  | { type: 'color'; value: string }
  | { type: 'gradient'; colors: [string, string] }
  | { type: 'scryfall'; uri: string };

export type SecondaryCounterField = 'poison' | 'energy' | 'experience' | 'rad';

export type ManaField = 'manaW' | 'manaU' | 'manaB' | 'manaR' | 'manaG' | 'manaC';

export type CounterField = 'life' | SecondaryCounterField | ManaField;

export interface LifeEvent {
  playerId: number;
  delta: number;
  field: CounterField | 'cmdDamage' | 'commanderCasts';
  timestamp: number;
  /** cmdDamage: source commander key ("<player>:<commander>"); commanderCasts: own commander index. */
  key?: string;
  /** Life change applied together with this event (commander damage also costs life). */
  lifeDelta?: number;
}

export interface PlayerState {
  name: string;
  life: number;
  poison: number;
  energy: number;
  experience: number;
  rad: number;
  /** Number of commanders (1, or 2 with partner). Only meaningful in commander games. */
  commanders?: number;
  /** Times each of this player's commanders was cast (tax = 2 × casts). */
  commanderCasts?: number[];
  manaW: number;
  manaU: number;
  manaB: number;
  manaR: number;
  manaG: number;
  manaC: number;
  ringLevel: number; // 0-4: Ring Tempts You level
  /** Commander damage taken, per source commander: key "<playerIndex>:<commanderIndex>". */
  commanderDamage: Record<string, number>;
  background: PanelBackground;
  /** Commander games: second commander's art. Two backgrounds = partners (two commanders). */
  background2?: PanelBackground;
}

export type GameMode = '1v1' | 'multiplayer' | 'commander';

export interface GameConfig {
  mode: GameMode;
  startingLife: number;
  playerCount: number;
}

export interface LifeTrackerSession {
  config: GameConfig;
  players: PlayerState[];
  log: LifeEvent[];
  undoStack: LifeEvent[];
  startedAt: number;
  elapsedMs: number;
  active: boolean;
  monarchId: number | null; // index of the monarch player, null = no monarch
}

export const MANA_COLOR_HEX: Record<string, string> = {
  is_white: '#F8F4E3',
  is_blue: '#4A90D9',
  is_black: '#2C2236',
  is_red: '#C0392B',
  is_green: '#27AE60',
};

export const PRESET_GRADIENTS: Array<[string, string]> = [
  ['#6B46C1', '#2B6CB0'],
  ['#C0392B', '#E67E22'],
  ['#155724', '#1A7A4A'],
  ['#1A1A2E', '#16213E'],
  ['#8B0000', '#2C2236'],
  ['#0D3B66', '#1B6CA8'],
];

export const DEFAULT_GAME_CONFIG: GameConfig = {
  mode: '1v1',
  startingLife: 20,
  playerCount: 2,
};
