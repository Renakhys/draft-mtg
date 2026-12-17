import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, View } from 'react-native';
import type { PanelBackground } from '../types/lifeTracker';

/** Fills its parent with a tracker panel background (colour, gradient or card art). */
export function PanelArt({ bg }: { bg: PanelBackground }) {
  if (bg.type === 'color') return <View style={[StyleSheet.absoluteFill, { backgroundColor: bg.value }]} />;
  if (bg.type === 'gradient') return <LinearGradient colors={bg.colors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />;
  return <Image source={{ uri: bg.uri }} style={StyleSheet.absoluteFill} contentFit="cover" />;
}
