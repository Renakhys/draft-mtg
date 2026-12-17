import type { SecondaryCounterField } from '../types/lifeTracker';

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
  /** Extra line under the value, e.g. the commander tax. */
  note?: (value: number) => string;
}

export const COUNTER_DEFS: readonly CounterDef[] = [
  { field: 'cmdDamage', label: 'Commander damage', icon: 'sword-cross', lethalAt: 21,
    note: () => 'Also taken from life' },
  { field: 'commanderCasts', label: 'Commander casts', icon: 'shield-crown',
    note: (n) => `Next cast: +${2 * n} tax` },
  { field: 'poison', label: 'Poison', icon: 'bottle-tonic-skull', lethalAt: 10 },
  { field: 'energy', label: 'Energy', icon: 'lightning-bolt' },
  { field: 'experience', label: 'Experience', icon: 'star-four-points' },
  { field: 'rad', label: 'Rad counters', icon: 'radioactive' },
];

/** True when any lethal counter has reached its threshold. */
export function lostToCounters(player: Partial<Record<SecondaryCounterField, number>>): boolean {
  return COUNTER_DEFS.some((d) => d.lethalAt !== undefined && (player[d.field] ?? 0) >= d.lethalAt);
}
