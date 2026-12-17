/** Tap-to-cycle score for a best-of-3: 0 → 1 → 2 → 0 (2-2 is impossible). */
export function incrementScore(current: number, other: number): number {
  const next = (current + 1) % 3;
  if (next === 2 && other === 2) return 0;
  return next;
}
