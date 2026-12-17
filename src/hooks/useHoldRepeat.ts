import * as Haptics from 'expo-haptics';
import { useEffect, useRef } from 'react';

const REPEAT_MS = 120;

/**
 * Tap = one step, long press = keeps stepping until release.
 * Wire `tap` to onPress, `start` to onLongPress and `stop` to onPressOut.
 */
export function useHoldRepeat(onStep: (delta: number) => void) {
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  const stop = () => {
    if (timer.current) clearInterval(timer.current);
    timer.current = null;
  };
  const tap = (delta: number) => {
    onStep(delta);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };
  const start = (delta: number) => {
    stop();
    onStep(delta);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    timer.current = setInterval(() => {
      onStep(delta);
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }, REPEAT_MS);
  };

  useEffect(() => stop, []);
  return { tap, start, stop };
}
