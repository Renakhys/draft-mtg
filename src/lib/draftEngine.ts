import type { DraftPlayerStats, Match } from '../types/types';

export interface StandingsRow {
  playerId: number;
  rank: number;
  points: number;
  matchWins: number;
  matchLosses: number;
  matchDraws: number;
  matchPlayed: number;
  gamesWon: number;
  gamesLost: number;
  mwp: number;
  gwp: number;
  omwp: number;
  ogwp: number;
}

export type Pairing = readonly [number, number];

const FLOOR = 0.33;

function sortAndRank(rows: Omit<StandingsRow, 'rank'>[]): StandingsRow[] {
  return [...rows]
    .sort((a, b) => {
      if (b.points !== a.points) return b.points - a.points;
      if (b.omwp !== a.omwp) return b.omwp - a.omwp;
      if (b.gwp !== a.gwp) return b.gwp - a.gwp;
      return b.ogwp - a.ogwp;
    })
    .map((r, i) => ({ ...r, rank: i + 1 }));
}

function zeroRow(playerId: number): Omit<StandingsRow, 'rank'> {
  return {
    playerId,
    points: 0,
    matchWins: 0, matchLosses: 0, matchDraws: 0, matchPlayed: 0,
    gamesWon: 0, gamesLost: 0,
    mwp: FLOOR, gwp: FLOOR, omwp: FLOOR, ogwp: FLOOR,
  };
}

/**
 * Build standings from pre-calculated DB stats (fast path, used when stats are available).
 * Players missing from stats (e.g. no matches played yet) are inserted at 0 pts.
 */
export function standingsFromStats(
  stats: DraftPlayerStats[],
  playerIds: number[],
): StandingsRow[] {
  const statsMap = new Map(stats.map((s) => [s.player_id, s]));
  const rows: Omit<StandingsRow, 'rank'>[] = playerIds.map((pid) => {
    const s = statsMap.get(pid);
    if (!s) return zeroRow(pid);
    return {
      playerId: pid,
      points: s.points,
      matchWins: s.match_wins,
      matchLosses: s.match_losses,
      matchDraws: s.match_draws,
      matchPlayed: s.match_played,
      gamesWon: s.games_won,
      gamesLost: s.games_lost,
      mwp: s.match_win_percentage,
      gwp: s.game_win_percentage,
      omwp: s.opponent_match_win_percentage,
      ogwp: s.opponent_game_win_percentage,
    };
  });
  return sortAndRank(rows);
}

/**
 * Calculate standings locally from raw match data.
 * Used when DB stats are not yet available (e.g. during an active round).
 */
export function standingsFromMatches(
  playerIds: number[],
  matches: Match[],
): StandingsRow[] {
  type Rec = { w: number; l: number; d: number; gw: number; gl: number; gp: number; opponents: number[] };
  const rec: Record<number, Rec> = {};
  for (const pid of playerIds) rec[pid] = { w: 0, l: 0, d: 0, gw: 0, gl: 0, gp: 0, opponents: [] };

  for (const m of matches) {
    if (m.player_1_id === m.player_2_id) {
      // bye: automatic match win (2-0), no opponent for tiebreakers
      const r = rec[m.player_1_id];
      if (r) { r.w++; r.gw += 2; r.gp += 2; }
      continue;
    }
    const r1 = rec[m.player_1_id];
    const r2 = rec[m.player_2_id];
    if (!r1 || !r2) continue;
    r1.gw += m.score_1; r1.gl += m.score_2; r1.gp += m.score_1 + m.score_2;
    r2.gw += m.score_2; r2.gl += m.score_1; r2.gp += m.score_1 + m.score_2;
    r1.opponents.push(m.player_2_id);
    r2.opponents.push(m.player_1_id);
    if (m.score_1 > m.score_2) { r1.w++; r2.l++; }
    else if (m.score_2 > m.score_1) { r2.w++; r1.l++; }
    else { r1.d++; r2.d++; }
  }

  const mwpOf = (pid: number): number => {
    const r = rec[pid];
    const played = r.w + r.l + r.d;
    return played === 0 ? FLOOR : Math.max(FLOOR, r.w / played);
  };
  const gwpOf = (pid: number): number => {
    const r = rec[pid];
    return r.gp === 0 ? FLOOR : Math.max(FLOOR, r.gw / r.gp);
  };

  const rows: Omit<StandingsRow, 'rank'>[] = playerIds.map((pid) => {
    const r = rec[pid];
    const played = r.w + r.l + r.d;
    const omwp = r.opponents.length === 0
      ? FLOOR
      : r.opponents.reduce((s, o) => s + mwpOf(o), 0) / r.opponents.length;
    const ogwp = r.opponents.length === 0
      ? FLOOR
      : r.opponents.reduce((s, o) => s + gwpOf(o), 0) / r.opponents.length;
    return {
      playerId: pid,
      points: r.w * 3 + r.d,
      matchWins: r.w, matchLosses: r.l, matchDraws: r.d, matchPlayed: played,
      gamesWon: r.gw, gamesLost: r.gl,
      mwp: mwpOf(pid), gwp: gwpOf(pid), omwp, ogwp,
    };
  });
  return sortAndRank(rows);
}

/**
 * Swiss pairings: pair by current standings, preferring opponents not yet faced.
 * Falls back to the closest-ranked unpaired opponent when rematches are unavoidable.
 */
export function generatePairings(
  standings: StandingsRow[],
  playedMatches: Match[],
): Pairing[] {
  // Exclude bye matches from the "already faced" set
  const faced = new Set(
    playedMatches
      .filter((m) => m.player_1_id !== m.player_2_id)
      .map((m) => [m.player_1_id, m.player_2_id].sort().join('-')),
  );
  // Track who received a bye already; prefer giving byes to players who haven't had one
  const hadBye = new Set(
    playedMatches.filter((m) => m.player_1_id === m.player_2_id).map((m) => m.player_1_id),
  );
  const order = standings.map((s) => s.playerId);
  const used = new Set<number>();
  const pairings: Pairing[] = [];

  for (const pid of order) {
    if (used.has(pid)) continue;
    const opponent =
      order.find((o) => !used.has(o) && o !== pid && !faced.has([pid, o].sort().join('-'))) ??
      order.find((o) => !used.has(o) && o !== pid);
    if (opponent != null) {
      pairings.push([pid, opponent] as const);
      used.add(pid);
      used.add(opponent);
    }
  }

  // Any unpaired player receives a bye (prefer players who haven't had one yet)
  const unpaired = order.filter((pid) => !used.has(pid));
  if (unpaired.length > 0) {
    const byePlayer =
      unpaired.find((pid) => !hadBye.has(pid)) ?? unpaired[0];
    pairings.push([byePlayer, byePlayer] as const);
  }

  return pairings;
}
