import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { useTheme } from '../hooks/useTheme';
import { alpha } from '../lib/color';
import type { Player } from '../types/types';

type Fade = 'toRight' | 'toLeft' | 'toBottom';

interface Props {
  player?: Player;
  /** Direction in which the art dissolves into `fadeTo`. */
  fade: Fade;
  /** Colour the art fades into (defaults to the surface colour). */
  fadeTo?: string;
  /** Extra uniform tint over the art (0–1), to keep text readable. */
  dim?: number;
  style?: StyleProp<ViewStyle>;
}

const DIRS: Record<Fade, { start: { x: number; y: number }; end: { x: number; y: number } }> = {
  toRight: { start: { x: 0, y: 0.5 }, end: { x: 1, y: 0.5 } },
  toLeft: { start: { x: 1, y: 0.5 }, end: { x: 0, y: 0.5 } },
  toBottom: { start: { x: 0.5, y: 0 }, end: { x: 0.5, y: 1 } },
};

/**
 * A player's profile art as a background (fills its parent), dissolving into the
 * surface on one side. Renders nothing when the player has no art.
 */
export function PlayerArt({ player, fade, fadeTo, dim = 0, style }: Props) {
  const { colors } = useTheme();
  const pc = player?.profile_customization;
  if (!pc?.avatar_url) return null;
  const to = fadeTo ?? colors.surface;
  const position =
    pc.crop_x != null && pc.crop_y != null
      ? { left: `${pc.crop_x}%` as const, top: `${pc.crop_y}%` as const }
      : undefined;

  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, style]}>
      <Image source={{ uri: pc.avatar_url }} style={StyleSheet.absoluteFill} contentFit="cover" contentPosition={position} />
      {dim > 0 && <View style={[StyleSheet.absoluteFill, { backgroundColor: alpha(to, dim) }]} />}
      <LinearGradient
        colors={[alpha(to, 0), alpha(to, 0.1), alpha(to, 0.55), alpha(to, 0.96)]}
        locations={[0, 0.35, 0.7, 1]}
        {...DIRS[fade]}
        style={StyleSheet.absoluteFill}
      />
    </View>
  );
}
