import * as Haptics from 'expo-haptics';
import { Accelerometer } from 'expo-sensors';
import { useEffect, useRef } from 'react';

const SHAKE_THRESHOLD = 2.2;
const COOLDOWN_MS = 1000;

export function useShakeUndo(onUndo: () => void, enabled = true) {
  const lastShake = useRef(0);

  useEffect(() => {
    if (!enabled) return;

    Accelerometer.setUpdateInterval(100);
    const sub = Accelerometer.addListener(({ x, y, z }) => {
      const magnitude = Math.sqrt(x * x + y * y + z * z);
      const now = Date.now();
      if (magnitude > SHAKE_THRESHOLD && now - lastShake.current > COOLDOWN_MS) {
        lastShake.current = now;
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
        onUndo();
      }
    });

    return () => sub.remove();
  }, [enabled, onUndo]);
}
