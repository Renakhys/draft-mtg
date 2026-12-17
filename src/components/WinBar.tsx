import { View } from 'react-native';
import { useTheme } from '../hooks/useTheme';

/** Thin horizontal bar for a 0–1 rate. */
export function WinBar({ rate, color, height }: { rate: number; color?: string; height?: number }) {
  const { colors, radius, size } = useTheme();
  return (
    <View style={{ flex: 1, height: height ?? size.progress, borderRadius: radius.full, backgroundColor: colors.border, overflow: 'hidden' }}>
      <View style={{ width: `${Math.round(Math.min(1, Math.max(0, rate)) * 100)}%`, height: '100%', backgroundColor: color ?? colors.primary }} />
    </View>
  );
}
