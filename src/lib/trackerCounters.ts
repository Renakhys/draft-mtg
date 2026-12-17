import type { PlayerState, SecondaryCounterField } from '../types/lifeTracker';

/** MaterialCommunityIcons glyph names used by the tracker counters. */
export type CounterIcon =
  | 'bottle-tonic-skull' | 'lightning-bolt' | 'star-four-points' | 'radioactive'
  | 'sword-cross' | 'shield-crown';

export interface CounterDef {
  field: SecondaryCounterField;
  label: string;
  icon: CounterIcon;
  /** Value at which the counter means the player has lost. */
  lethalAt?: number;
}

export const COUNTER_DEFS: readonly CounterDef[] = [
  { field: 'poison', label: 'Poison', icon: 'bottle-tonic-skull', lethalAt: 10 },
  { field: 'energy', label: 'Energy', icon: 'lightning-bolt' },
  { field: 'experience', label: 'Experience', icon: 'star-four-points' },
  { field: 'rad', label: 'Rad', icon: 'radioactive' },
];

/** 21 combat damage from a single commander is a loss. */
export const COMMANDER_LETHAL = 21;

/** Highest commander damage taken from any single commander. */
export function maxCommanderDamage(player: Pick<PlayerState, 'commanderDamage'>): number {
  return Math.max(0, ...Object.values(player.commanderDamage ?? {}));
}

/** True when poison or damage from one commander has reached its lethal threshold. */
export function lostToCounters(player: PlayerState): boolean {
  const byCounter = COUNTER_DEFS.some((d) => d.lethalAt !== undefined && ((player[d.field] as number | undefined) ?? 0) >= d.lethalAt);
  return byCounter || maxCommanderDamage(player) >= COMMANDER_LETHAL;
}
