import { useMutation, useQuery } from 'convex/react';
import { useState } from 'react';
import { api } from '../../convex/_generated/api';
import type { Player } from '../types/types';

export const MIN_PLAYERS = 6;
export const DRAFT_ROUNDS = 3;

const shuffled = <T,>(xs: T[]) => {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

/**
 * State and actions of the new-draft form, shared by its layouts. The name is optional:
 * an empty one falls back to "Draft #n". `dryRun` (design lab) never writes to the backend.
 */
export function useNewDraft({ dryRun = false } = {}) {
  const players = useQuery(api.players.list) ?? [];
  const drafts = useQuery(api.drafts.list) ?? [];
  const addPlayerMutation = useMutation(api.players.add);
  const createDraftMutation = useMutation(api.drafts.create);

  const [name, setName] = useState('');
  /** Selected players, in seat order. */
  const [seatIds, setSeatIds] = useState<string[]>([]);
  const [randomize, setRandomize] = useState(true);
  const [adding, setAdding] = useState(false);
  const [creating, setCreating] = useState(false);

  const defaultName = `Draft #${drafts.length + 1}`;
  const seats: Player[] = seatIds.flatMap((id) => players.filter((p) => p.id === id));
  const count = seats.length;
  const missing = Math.max(0, MIN_PLAYERS - count);
  const ready = missing === 0;

  const isSelected = (id: string) => seatIds.includes(id);
  const toggle = (id: string) => setSeatIds((ids) => (ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]));

  /** Adds a player to the roster and seats them. Returns false if nothing was added. */
  const addPlayer = async (raw: string) => {
    const playerName = raw.trim();
    if (!playerName) return false;
    if (dryRun) return true;
    setAdding(true);
    try {
      const p = await addPlayerMutation({ name: playerName });
      if (p) setSeatIds((ids) => [...ids, p.id]);
      return true;
    } finally {
      setAdding(false);
    }
  };

  const create = async () => {
    if (!ready || creating) return false;
    if (dryRun) return true;
    setCreating(true);
    try {
      const ids = randomize ? shuffled(seatIds) : seatIds;
      await createDraftMutation({ name: name.trim() || defaultName, playerIds: ids as never });
      setName('');
      setSeatIds([]);
      setRandomize(true);
      return true;
    } finally {
      setCreating(false);
    }
  };

  return {
    players, seats, count, missing, ready, defaultName,
    name, setName, randomize, setRandomize, adding, creating,
    isSelected, toggle, addPlayer, create,
  };
}

export type NewDraftForm = ReturnType<typeof useNewDraft>;
