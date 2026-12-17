import { MaterialCommunityIcons } from '@expo/vector-icons';
import type { ReactNode } from 'react';
import { Text, View } from 'react-native';
import { useTheme } from '../hooks/useTheme';
import { alpha } from '../lib/color';
import type { PanelBackground } from '../types/lifeTracker';
import { PanelArt } from './PanelArt';
import { ThemedText } from './ThemedText';
import { TrackerTileZones } from './TrackerTileZones';

interface Props {
  title: string;
  subtitle?: string;
  /** Shown left of the title. */
  leading?: ReactNode;
  /** Art behind the tile (dimmed), e.g. the commander this damage comes from. */
  art?: PanelBackground;
  value: number;
  color: string;
  lethalAt?: number;
  onDelta: (delta: number) => void;
  height: number;
}

/** Small tile counter for grids: +/− halves (side by side when wide enough), long press repeats. */
export function TrackerMiniCounter({ title, subtitle, leading, art, value, color, lethalAt, onDelta, height }: Props) {
  const { spacing, radius, typography, onArt, counterColor, size } = useTheme();
  const lethal = lethalAt !== undefined && value >= lethalAt;
  const c = lethal ? counterColor.danger : color;
  const active = value > 0;

  return (
    <View
      style={{
        flex: 1,
        height,
        borderRadius: radius.lg,
        borderCurve: 'continuous',
        overflow: 'hidden',
        borderWidth: lethal ? 2 : size.hairline,
        borderColor: alpha(c, active ? 0.7 : 0.25),
        backgroundColor: lethal ? alpha(c, 0.3) : alpha(c, active ? 0.14 : 0.05),
      }}
    >
      {art && (
        <>
          <PanelArt bg={art} />
          {/* dim the art so the number stays readable; tint it once damage is taken */}
          <View style={{ position: 'absolute', inset: 0, backgroundColor: alpha(onArt.scrim, active ? 0.45 : 0.6) }} />
          {(active || lethal) && <View style={{ position: 'absolute', inset: 0, backgroundColor: alpha(c, lethal ? 0.35 : 0.15) }} />}
        </>
      )}
      <TrackerTileZones onStep={onDelta} label={title}>
      <View style={{ alignItems: 'center', justifyContent: 'center', paddingHorizontal: spacing['1'], gap: 2, maxWidth: '100%' }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing['1'], maxWidth: '100%' }}>
          {leading}
          <ThemedText numberOfLines={1} style={{ flexShrink: 1, fontSize: typography.size.xs, lineHeight: 14, fontWeight: typography.weight.bold, color: alpha(onArt.text, 0.85) }}>
            {title}
          </ThemedText>
        </View>
        <Text
          style={{
            fontSize: Math.min(typography.size.display * 0.6, height * 0.36),
            fontWeight: typography.weight.extrabold,
            color: lethal ? onArt.text : active ? onArt.text : alpha(onArt.text, 0.4),
            fontVariant: ['tabular-nums'],
            textShadowColor: alpha(c, 0.6),
            textShadowRadius: active ? 14 : 0,
          }}
        >
          {value}
        </Text>
        {lethal ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}>
            <MaterialCommunityIcons name="skull" size={typography.size.xs} color={onArt.text} />
            <ThemedText style={{ fontSize: typography.size.xs, lineHeight: 14, fontWeight: typography.weight.extrabold, letterSpacing: 1.5, color: onArt.text }}>LETHAL</ThemedText>
          </View>
        ) : subtitle ? (
          <ThemedText numberOfLines={1} style={{ fontSize: typography.size.xs, lineHeight: 14, color: alpha(c, 0.95), fontWeight: typography.weight.semibold }}>
            {subtitle}
          </ThemedText>
        ) : null}
      </View>
      </TrackerTileZones>
    </View>
  );
}
