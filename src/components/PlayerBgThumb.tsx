import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { View } from 'react-native';
import { useTheme } from '../hooks/useTheme';
import { alpha } from '../lib/color';
import type { PanelBackground } from '../types/lifeTracker';

/** Small round preview of a tracker player's panel background, to tell players apart. */
export function PlayerBgThumb({ background, size }: { background: PanelBackground; size: number }) {
  const { radius, onArt } = useTheme();
  const style = { width: size, height: size, borderRadius: radius.full, overflow: 'hidden' as const, borderWidth: 1, borderColor: alpha(onArt.text, 0.35) };
  if (background.type === 'scryfall') return <Image source={{ uri: background.uri }} style={style} contentFit="cover" />;
  if (background.type === 'gradient') return <LinearGradient colors={background.colors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={style} />;
  return <View style={[style, { backgroundColor: background.value }]} />;
}
