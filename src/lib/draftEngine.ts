import type { DraftPlayerStats, Match } from '../types/types';

export interface StandingsRow {
  playerId: string;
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

export type Pairing = readonly [string, string];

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

function zeroRow(playerId: string): Omit<StandingsRow, 'rank'> {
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
  playerIds: string[],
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
  playerIds: string[],
  matches: Match[],
): StandingsRow[] {
  type Rec = { w: number; l: number; d: number; gw: number; gl: number; gp: number; opponents: string[] };
  const rec: Record<string, Rec> = {};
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

  const mwpOf = (pid: string): number => {
    const r = rec[pid];
    const played = r.w + r.l + r.d;
    return played === 0 ? FLOOR : Math.max(FLOOR, r.w / played);
  };
  const gwpOf = (pid: string): number => {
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

const pairKey = (a: string, b: string) => (a < b ? `${a}|${b}` : `${b}|${a}`);

/**
 * Swiss pairings.
 *
 * Priorities, in order:
 *   1. as few rematches as possible (zero whenever a rematch-free pairing exists);
 *   2. no player receives a second bye if avoidable;
 *   3. players are paired as close as possible in the standings
 *      (top-down, the bye goes to the lowest-ranked eligible player).
 *
 * A greedy top-down pass is NOT enough: it can pair the top players in a way
 * that leaves the last two players with an unavoidable rematch, even though a
 * rematch-free pairing exists. We therefore backtrack over the standings order
 * (branch and bound on the number of rematches). Draft pods are small (≤ ~12),
 * and the search stops at the first rematch-free solution, so this is cheap.
 */
export function generatePairings(
  standings: StandingsRow[],
  playedMatches: Match[],
): Pairing[] {
  const faced = new Set(
    playedMatches
      .filter((m) => m.player_1_id !== m.player_2_id)
      .map((m) => pairKey(m.player_1_id, m.player_2_id)),
  );
  const hadBye = new Set(
    playedMatches.filter((m) => m.player_1_id === m.player_2_id).map((m) => m.player_1_id),
  );
  const order = standings.map((s) => s.playerId);

  // Bye candidates: lowest-ranked first, players without a previous bye first.
  const byeCandidates: (string | null)[] =
    order.length % 2 === 0
      ? [null]
      : [...order].reverse().sort((a, b) => Number(hadBye.has(a)) - Number(hadBye.has(b)));

  let best: { pairs: Pairing[]; rematches: number; repeatBye: number } | null = null;

  for (const bye of byeCandidates) {
    const repeatBye = bye != null && hadBye.has(bye) ? 1 : 0;
    // Candidates are sorted so repeatBye never decreases: once the best has
    // zero rematches, later candidates cannot improve on it.
    if (best && best.rematches === 0 && best.repeatBye <= repeatBye) break;

    const pool = order.filter((p) => p !== bye);
    const bound = best == null ? Infinity : best.repeatBye > repeatBye ? best.rematches + 1 : best.rematches;
    const found = pairPool(pool, faced, bound);
    if (found && (best == null || found.rematches < best.rematches ||
        (found.rematches === best.rematches && repeatBye < best.repeatBye))) {
      best = {
        pairs: bye == null ? found.pairs : [...found.pairs, [bye, bye] as const],
        rematches: found.rematches,
        repeatBye,
      };
    }
  }

  return best?.pairs ?? [];
}

/**
 * Pair an even-sized pool (in standings order) minimising rematches.
 * Returns the first solution in standings-preference order among those with
 * the minimum number of rematches, or null if none beats `bound`.
 */
function pairPool(
  pool: string[],
  faced: Set<string>,
  bound: number,
): { pairs: Pairing[]; rematches: number } | null {
  let bestRematches = bound;
  let bestPairs: Pairing[] | null = null;
  const used = new Set<string>();
  const current: Pairing[] = [];

  const search = (rematches: number): boolean => {
    if (rematches >= bestRematches) return false;
    const pid = pool.find((p) => !used.has(p));
    if (pid == null) {
      bestRematches = rematches;
      bestPairs = [...current];
      return rematches === 0; // perfect: stop the whole search
    }
    used.add(pid);
    const rest = pool.filter((o) => !used.has(o));
    // Try fresh opponents first (closest in standings), then rematches.
    const fresh = rest.filter((o) => !faced.has(pairKey(pid, o)));
    const repeat = rest.filter((o) => faced.has(pairKey(pid, o)));
    for (const [opps, cost] of [[fresh, 0], [repeat, 1]] as const) {
      for (const o of opps) {
        used.add(o);
        current.push([pid, o] as const);
        const done = search(rematches + cost);
        current.pop();
        used.delete(o);
        if (done) { used.delete(pid); return true; }
      }
    }
    used.delete(pid);
    return false;
  };

  search(0);
  // (cast: TS can't see the assignment inside the closure)
  const pairs = bestPairs as Pairing[] | null;
  return pairs ? { pairs, rematches: bestRematches } : null;
}

/**
 * Validate a round's pairings: every player appears exactly once
 * (a bye is [p, p]) and at most one bye exists. Returns an error message or null.
 */
export function validatePairings(playerIds: string[], pairings: readonly (readonly string[])[]): string | null {
  const expected = new Set(playerIds);
  const seen = new Set<string>();
  let byes = 0;
  for (const pair of pairings) {
    if (pair.length !== 2) return 'Each pairing must have exactly two entries';
    const [a, b] = pair;
    if (!expected.has(a) || !expected.has(b)) return 'Pairing contains a player not in the draft';
    if (a === b) byes++;
    for (const p of a === b ? [a] : [a, b]) {
      if (seen.has(p)) return 'A player appears in more than one pairing';
      seen.add(p);
    }
  }
  if (byes > 1) return 'More than one bye in a round';
  if (seen.size !== expected.size) return 'Not every player has been paired';
  return null;
}
