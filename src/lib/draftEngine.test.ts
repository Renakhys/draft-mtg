/// <reference types="node" />
// Run with: npm test
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import type { Match } from '../types/types';
import {
  generatePairings,
  standingsFromMatches,
  validatePairings,
  type Pairing,
} from './draftEngine.ts';

// ─── Helpers ─────────────────────────────────────────────────────────────────

const ids = (n: number) => Array.from({ length: n }, (_, i) => `P${i}`);
const key = (a: string, b: string) => [a, b].sort().join('|');

function m(round: number, p1: string, p2: string, s1: number, s2: number): Match {
  return { id: `${round}-${p1}-${p2}`, round_id: `r${round}`, player_1_id: p1, player_2_id: p2, score_1: s1, score_2: s2 };
}

function rematchCount(pairs: readonly Pairing[], history: Match[]): number {
  const faced = new Set(history.filter((x) => x.player_1_id !== x.player_2_id).map((x) => key(x.player_1_id, x.player_2_id)));
  return pairs.filter(([a, b]) => a !== b && faced.has(key(a, b))).length;
}

function repeatByeCount(pairs: readonly Pairing[], history: Match[]): number {
  const hadBye = new Set(history.filter((x) => x.player_1_id === x.player_2_id).map((x) => x.player_1_id));
  return pairs.filter(([a, b]) => a === b && hadBye.has(a)).length;
}

/** Brute force: every possible round (all perfect matchings + bye choice). */
function allRounds(players: string[]): Pairing[][] {
  if (players.length === 0) return [[]];
  if (players.length % 2 === 1) {
    return players.flatMap((bye) =>
      allRounds(players.filter((p) => p !== bye)).map((r) => [...r, [bye, bye] as const]),
    );
  }
  const [first, ...rest] = players;
  return rest.flatMap((o) =>
    allRounds(rest.filter((p) => p !== o)).map((r) => [[first, o] as const, ...r]),
  );
}

/** Lexicographic optimum (rematches, repeat byes) over all possible rounds. */
function bruteForceOptimum(players: string[], history: Match[]) {
  let best = { rematches: Infinity, repeatByes: Infinity };
  for (const r of allRounds(players)) {
    const c = { rematches: rematchCount(r, history), repeatByes: repeatByeCount(r, history) };
    if (c.rematches < best.rematches || (c.rematches === best.rematches && c.repeatByes < best.repeatByes)) best = c;
  }
  return best;
}

// Deterministic PRNG so failures are reproducible
function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}
const RESULTS: [number, number][] = [[2, 0], [2, 1], [0, 2], [1, 2], [1, 1], [1, 0], [0, 1]];

/** Simulate a whole Swiss draft like the app does (round 1 by seat order, then Swiss). */
function simulateDraft(n: number, rounds: number, seed: number) {
  const rand = rng(seed);
  const players = ids(n);
  const history: Match[] = [];
  let pairs: Pairing[] = [];
  for (let i = 0; i + 1 < n; i += 2) pairs.push([players[i], players[i + 1]]);
  if (n % 2) pairs.push([players[n - 1], players[n - 1]]);
  const roundsPairs: Pairing[][] = [];
  for (let r = 1; r <= rounds; r++) {
    roundsPairs.push(pairs);
    for (const [a, b] of pairs) {
      const [s1, s2] = a === b ? [2, 0] : RESULTS[Math.floor(rand() * RESULTS.length)];
      history.push(m(r, a, b, s1, s2));
    }
    if (r < rounds) pairs = generatePairings(standingsFromMatches(players, history), history);
  }
  return { players, history, roundsPairs };
}

// ─── Regression: the reported bug ────────────────────────────────────────────

describe('generatePairings — regression (players matched twice)', () => {
  it('5 players: greedy pairing forced P0 vs P1 again in round 3', () => {
    // Real sequence that the old greedy algorithm got wrong
    const players = ids(5);
    const history = [
      m(1, 'P0', 'P1', 1, 1), m(1, 'P2', 'P3', 1, 1), m(1, 'P4', 'P4', 2, 0),
      m(2, 'P4', 'P0', 2, 0), m(2, 'P1', 'P2', 2, 1), m(2, 'P3', 'P3', 2, 0),
    ];
    const pairs = generatePairings(standingsFromMatches(players, history), history);
    assert.equal(validatePairings(players, pairs), null);
    assert.equal(rematchCount(pairs, history), 0, `rematch in ${JSON.stringify(pairs)}`);
    assert.equal(repeatByeCount(pairs, history), 0, `repeat bye in ${JSON.stringify(pairs)}`);
  });

  it('6 players: top-down greedy would strand the last pair on a rematch', () => {
    // After 2 rounds: P0-P1, P2-P3, P4-P5 / P0-P2, P1-P4, P3-P5.
    // Standings order puts P0, P1, P3, P2... A greedy pass pairs P0-P3, P1-P2, then P4-P5 (rematch).
    const players = ids(6);
    const history = [
      m(1, 'P0', 'P1', 2, 0), m(1, 'P2', 'P3', 2, 0), m(1, 'P4', 'P5', 2, 0),
      m(2, 'P0', 'P2', 2, 0), m(2, 'P1', 'P4', 2, 0), m(2, 'P3', 'P5', 2, 0),
    ];
    const pairs = generatePairings(standingsFromMatches(players, history), history);
    assert.equal(validatePairings(players, pairs), null);
    assert.equal(rematchCount(pairs, history), 0, `rematch in ${JSON.stringify(pairs)}`);
  });
});

// ─── Basic Swiss behaviour ───────────────────────────────────────────────────

describe('generatePairings — basics', () => {
  it('no history: pairs 1v2, 3v4 in standings order', () => {
    const players = ids(4);
    const pairs = generatePairings(standingsFromMatches(players, []), []);
    assert.deepEqual(pairs, [['P0', 'P1'], ['P2', 'P3']]);
  });

  it('pairs winners with winners when possible', () => {
    const players = ids(4);
    const history = [m(1, 'P0', 'P1', 2, 0), m(1, 'P2', 'P3', 2, 0)];
    const pairs = generatePairings(standingsFromMatches(players, history), history);
    const sets = pairs.map(([a, b]) => key(a, b)).sort();
    assert.deepEqual(sets, [key('P0', 'P2'), key('P1', 'P3')]);
  });

  it('odd players: bye goes to the lowest-ranked player without a previous bye', () => {
    const players = ids(5);
    const history = [m(1, 'P0', 'P1', 2, 0), m(1, 'P2', 'P3', 2, 0), m(1, 'P4', 'P4', 2, 0)];
    const standings = standingsFromMatches(players, history);
    const pairs = generatePairings(standings, history);
    const bye = pairs.find(([a, b]) => a === b)![0];
    assert.notEqual(bye, 'P4', 'P4 already had a bye');
    // lowest-ranked among those without a bye are the round-1 losers P1/P3
    assert.ok(['P1', 'P3'].includes(bye), `unexpected bye ${bye}`);
  });

  it('exactly one bye with odd players, none with even', () => {
    for (const n of [2, 3, 4, 5, 6, 7, 8, 9]) {
      const players = ids(n);
      const pairs = generatePairings(standingsFromMatches(players, []), []);
      assert.equal(pairs.filter(([a, b]) => a === b).length, n % 2);
      assert.equal(validatePairings(players, pairs), null);
    }
  });

  it('unavoidable rematch (4 players, round 4) still produces a valid round', () => {
    const players = ids(4);
    const history = [
      m(1, 'P0', 'P1', 2, 0), m(1, 'P2', 'P3', 2, 0),
      m(2, 'P0', 'P2', 2, 0), m(2, 'P1', 'P3', 2, 0),
      m(3, 'P0', 'P3', 2, 0), m(3, 'P1', 'P2', 2, 0),
    ];
    const pairs = generatePairings(standingsFromMatches(players, history), history);
    assert.equal(validatePairings(players, pairs), null);
    assert.equal(rematchCount(pairs, history), 2); // minimum possible
  });

  it('2 players: they play each other again (only option)', () => {
    const players = ids(2);
    const history = [m(1, 'P0', 'P1', 2, 0)];
    const pairs = generatePairings(standingsFromMatches(players, history), history);
    assert.deepEqual(pairs, [['P0', 'P1']]);
  });
});

// ─── Property tests against brute force ──────────────────────────────────────

describe('generatePairings — optimal vs brute force', () => {
  it('matches the brute-force minimum (rematches, repeat byes) on random histories', () => {
    let checked = 0;
    for (let n = 3; n <= 9; n++) {
      for (let seed = 1; seed <= 150; seed++) {
        for (const rounds of [2, 3, 4]) {
          const { players, history } = simulateDraft(n, rounds, seed * 31 + n);
          const pairs = generatePairings(standingsFromMatches(players, history), history);
          assert.equal(validatePairings(players, pairs), null);
          const opt = bruteForceOptimum(players, history);
          const got = { rematches: rematchCount(pairs, history), repeatByes: repeatByeCount(pairs, history) };
          assert.deepEqual(got, opt, `n=${n} seed=${seed} rounds=${rounds} pairs=${JSON.stringify(pairs)}`);
          checked++;
        }
      }
    }
    assert.ok(checked > 3000);
  });

  it('full 3-round drafts (the app MAX_ROUNDS) never contain a rematch for 4–12 players', () => {
    for (let n = 4; n <= 12; n++) {
      for (let seed = 1; seed <= 400; seed++) {
        const { history } = simulateDraft(n, 3, seed * 7919 + n);
        const seen = new Set<string>();
        for (const x of history) {
          if (x.player_1_id === x.player_2_id) continue;
          const k = key(x.player_1_id, x.player_2_id);
          assert.ok(!seen.has(k), `n=${n} seed=${seed}: ${k} matched twice`);
          seen.add(k);
        }
      }
    }
  });

  it('nobody gets a second bye in a 3-round draft with ≥3 players', () => {
    for (const n of [3, 5, 7, 9, 11]) {
      for (let seed = 1; seed <= 300; seed++) {
        const { history } = simulateDraft(n, 3, seed + n * 1000);
        const byes = history.filter((x) => x.player_1_id === x.player_2_id).map((x) => x.player_1_id);
        assert.equal(new Set(byes).size, byes.length, `n=${n} seed=${seed}: byes ${byes}`);
      }
    }
  });

  it('is fast enough for a 16-player pod', () => {
    const t = Date.now();
    simulateDraft(16, 5, 42);
    assert.ok(Date.now() - t < 2000);
  });
});

// ─── validatePairings ────────────────────────────────────────────────────────

describe('validatePairings', () => {
  const players = ids(5);
  it('accepts a correct round', () => {
    assert.equal(validatePairings(players, [['P0', 'P1'], ['P2', 'P3'], ['P4', 'P4']]), null);
  });
  it('rejects a player paired twice', () => {
    assert.match(validatePairings(players, [['P0', 'P1'], ['P0', 'P3'], ['P4', 'P4']])!, /more than one/);
  });
  it('rejects a missing player', () => {
    assert.match(validatePairings(players, [['P0', 'P1'], ['P2', 'P3']])!, /Not every/);
  });
  it('rejects two byes', () => {
    assert.match(validatePairings(ids(6), [['P0', 'P1'], ['P2', 'P3'], ['P4', 'P4'], ['P5', 'P5']])!, /bye/);
  });
  it('rejects unknown players', () => {
    assert.match(validatePairings(players, [['P0', 'X'], ['P2', 'P3'], ['P4', 'P4'], ['P1', 'P1']])!, /not in the draft/);
  });
});
