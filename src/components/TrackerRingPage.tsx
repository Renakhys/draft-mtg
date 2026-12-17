import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { View } from 'react-native';
import { useTheme } from '../hooks/useTheme';
import { alpha } from '../lib/color';
import { ThemedText } from './ThemedText';
import { TrackerStepZones } from './TrackerStepZones';

const LEVELS = [
  "Your Ring-bearer is legendary and can't be blocked by creatures with greater power.",
  'Whenever your Ring-bearer attacks, draw a card, then discard a card.',
  "Whenever your Ring-bearer becomes blocked by a creature, that creature's controller sacrifices it at end of combat.",
  'Whenever your Ring-bearer deals combat damage to a player, each opponent loses 3 life.',
] as const;

/**
 * The Ring Tempts You, level 0–4. Large panels list every level; compact panels
 * show the four steps and only the newest ability.
 */
export function TrackerRingPage({ level, onSetLevel, compact }: { level: number; onSetLevel: (l: number) => void; compact?: boolean }) {
  const { spacing, radius, typography, onArt, medal, size } = useTheme();
  const gold = medal.gold;

  const step = (delta: number) => {
    const next = Math.max(0, Math.min(LEVELS.length, level + delta));
    if (next === level) return;
    onSetLevel(next);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  const bullet = (i: number) => {
    const on = level > i;
    return (
      <View
        style={{
          width: spacing['5'],
          height: spacing['5'],
          borderRadius: radius.full,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: on ? gold : alpha(onArt.text, 0.1),
        }}
      >
        <ThemedText style={{ fontSize: typography.size.xs, lineHeight: 14, fontWeight: typography.weight.extrabold, color: on ? onArt.textOnGold : alpha(onArt.text, 0.5) }}>
          {i + 1}
        </ThemedText>
      </View>
    );
  };

  const header = (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing['2'] }}>
      <MaterialCommunityIcons name="ring" size={typography.size.xl} color={gold} />
      <ThemedText style={{ fontSize: typography.size.xs, fontWeight: typography.weight.extrabold, letterSpacing: 3, color: alpha(onArt.text, 0.75) }}>
        THE RING TEMPTS YOU
      </ThemedText>
    </View>
  );

  return (
    <TrackerStepZones onStep={step} color={gold} label="ring level" horizontal={compact} noRepeat>
      {compact ? (
        <View style={{ alignItems: 'center', gap: spacing['2'], paddingHorizontal: spacing['2'] }}>
          {header}
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing['2'] }}>
            {LEVELS.map((_, i) => (
              <View key={i} style={{ flexDirection: 'row', alignItems: 'center', gap: spacing['2'] }}>
                {i > 0 && <View style={{ width: spacing['4'], height: 2, backgroundColor: level > i ? gold : alpha(onArt.text, 0.12) }} />}
                {bullet(i)}
              </View>
            ))}
          </View>
          <ThemedText numberOfLines={2} style={{ fontSize: typography.size.xs, lineHeight: 15, textAlign: 'center', color: level > 0 ? onArt.text : alpha(onArt.text, 0.45) }}>
            {level > 0 ? LEVELS[level - 1] : 'Not tempted yet'}
          </ThemedText>
        </View>
      ) : (
        <View style={{ alignItems: 'center', gap: spacing['3'], width: '100%', paddingHorizontal: spacing['6'] }}>
          {header}
          <View style={{ width: '100%', gap: spacing['1'] }}>
            {LEVELS.map((desc, i) => {
              const on = level > i;
              return (
                <View
                  key={i}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: spacing['3'],
                    paddingVertical: spacing['2'],
                    paddingHorizontal: spacing['3'],
                    borderRadius: radius.md,
                    borderCurve: 'continuous',
                    borderWidth: size.hairline,
                    borderColor: on ? alpha(gold, 0.5) : alpha(onArt.text, 0.08),
                    backgroundColor: on ? alpha(gold, 0.14) : 'transparent',
                  }}
                >
                  {bullet(i)}
                  <ThemedText numberOfLines={2} style={{ flex: 1, fontSize: typography.size.xs, lineHeight: 15, color: on ? onArt.text : alpha(onArt.text, 0.4) }}>
                    {desc}
                  </ThemedText>
                </View>
              );
            })}
          </View>
        </View>
      )}
    </TrackerStepZones>
  );
}
