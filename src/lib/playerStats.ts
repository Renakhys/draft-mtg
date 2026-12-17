import type { Draft, DraftDeck, DraftPlayerStats, Match, Round } from '../types/types';

export const DECK_COLOR_FIELDS = ['is_white', 'is_blue', 'is_black', 'is_red', 'is_green', 'is_colorless'] as const;
export type DeckColor = (typeof DECK_COLOR_FIELDS)[number];

/** One completed draft with everything needed for statistics. */
export interface CompletedDraftData {
  draft: Draft;
  rounds: Round[];
  matches: Match[];
  stats: DraftPlayerStats[];
  decks: DraftDeck[];
}

/** Match and game record. */
export interface Rec { mw: number; ml: number; md: number; gw: number; gl: number }

const emptyRec = (): Rec => ({ mw: 0, ml: 0, md: 0, gw: 0, gl: 0 });

export const matchWinRate = (r: Rec) => {
  const mp = r.mw + r.ml + r.md;
  return mp > 0 ? r.mw / mp : 0;
};
export const gameWinRate = (r: Rec) => {
  const gp = r.gw + r.gl;
  return gp > 0 ? r.gw / gp : 0;
};

export interface PlayerStats {
  drafts: number;
  titles: number;
  total: Rec;
  /** rank → how many times */
  placements: Record<number, number>;
  vsOpponents: Record<string, Rec>;
  ownColors: Partial<Record<DeckColor, Rec>>;
  opponentColors: Partial<Record<DeckColor, Rec>>;
}

/** Aggregate a player's results across completed drafts. */
export function computePlayerStats(data: CompletedDraftData[], playerId: string): PlayerStats {
  const total = emptyRec();
  const placements: Record<number, number> = {};
  const vsOpponents: Record<string, Rec> = {};
  const ownColors: Partial<Record<DeckColor, Rec>> = {};
  const opponentColors: Partial<Record<DeckColor, Rec>> = {};
  let drafts = 0;

  for (const { rounds, matches, stats, decks } of data) {
    const stat = stats.find((s) => s.player_id === playerId);
    if (!stat) continue;
    drafts++;
    placements[stat.rank] = (placements[stat.rank] ?? 0) + 1;
    total.mw += stat.match_wins; total.ml += stat.match_losses; total.md += stat.match_draws;
    total.gw += stat.games_won; total.gl += stat.games_lost;

    const deck = decks.find((d) => d.player_id === playerId);
    if (deck) {
      for (const field of DECK_COLOR_FIELDS) {
        if (!deck[field]) continue;
        const r = (ownColors[field] ??= emptyRec());
        r.mw += stat.match_wins; r.ml += stat.match_losses; r.md += stat.match_draws;
        r.gw += stat.games_won; r.gl += stat.games_lost;
      }
    }

    const roundIds = new Set(rounds.map((r) => r.id));
    for (const m of matches) {
      if (!roundIds.has(m.round_id) || m.player_1_id === m.player_2_id) continue; // skip byes
      const isP1 = m.player_1_id === playerId;
      if (!isP1 && m.player_2_id !== playerId) continue;
      const opp = isP1 ? m.player_2_id : m.player_1_id;
      const mine = isP1 ? m.score_1 : m.score_2;
      const theirs = isP1 ? m.score_2 : m.score_1;
      const add = (r: Rec) => {
        if (mine > theirs) r.mw++; else if (mine < theirs) r.ml++; else r.md++;
        r.gw += mine; r.gl += theirs;
      };
      add((vsOpponents[opp] ??= emptyRec()));
      const oppDeck = decks.find((d) => d.player_id === opp);
      if (oppDeck) {
        for (const field of DECK_COLOR_FIELDS) if (oppDeck[field]) add((opponentColors[field] ??= emptyRec()));
      }
    }
  }

  return { drafts, titles: placements[1] ?? 0, total, placements, vsOpponents, ownColors, opponentColors };
}

export interface LeaderboardRow {
  playerId: string;
  drafts: number;
  titles: number;
  total: Rec;
  mwr: number;
}

/** All players with at least one completed draft, best match win rate first. */
export function computeLeaderboard(data: CompletedDraftData[], playerIds: string[]): LeaderboardRow[] {
  return playerIds
    .map((playerId) => {
      const s = computePlayerStats(data, playerId);
      return { playerId, drafts: s.drafts, titles: s.titles, total: s.total, mwr: matchWinRate(s.total) };
    })
    .filter((r) => r.drafts > 0)
    .sort((a, b) => b.mwr - a.mwr || b.titles - a.titles || b.drafts - a.drafts);
}
