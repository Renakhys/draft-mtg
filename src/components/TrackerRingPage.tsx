import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTheme } from '../hooks/useTheme';
import { alpha } from '../lib/color';
import { ThemedText } from './ThemedText';
import { TrackerChevron } from './TrackerChevron';

const LEVELS = [
  "Your Ring-bearer is legendary and can't be blocked by creatures with greater power.",
  'Whenever your Ring-bearer attacks, draw a card, then discard a card.',
  "Whenever your Ring-bearer becomes blocked by a creature, that creature's controller sacrifices it at end of combat.",
  'Whenever your Ring-bearer deals combat damage to a player, each opponent loses 3 life.',
] as const;

/** The Ring Tempts You: level 0–4, top half raises, bottom half lowers. */
export function TrackerRingPage({ level, onSetLevel }: { level: number; onSetLevel: (l: number) => void }) {
  const { spacing, radius, typography, onArt, medal, size } = useTheme();
  const gold = medal.gold;

  const step = (delta: number) => {
    const next = Math.max(0, Math.min(LEVELS.length, level + delta));
    if (next === level) return;
    onSetLevel(next);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  return (
    <View style={{ flex: 1 }}>
      {[1, -1].map((d) => (
        <Pressable
          key={d}
          style={({ pressed }) => ({ flex: 1, backgroundColor: pressed ? alpha(gold, 0.06) : 'transparent' })}
          onPress={() => step(d)}
          accessibilityRole="button"
          accessibilityLabel={d > 0 ? 'Raise ring level' : 'Lower ring level'}
        />
      ))}

      <View pointerEvents="none" style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'space-between', paddingTop: spacing['8'], paddingBottom: spacing['3'] }]}>
        <TrackerChevron dir="up" />

        <View style={{ alignItems: 'center', gap: spacing['3'], width: '100%', paddingHorizontal: spacing['6'] }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing['2'] }}>
            <MaterialCommunityIcons name="ring" size={typography.size.xl} color={gold} />
            <ThemedText style={{ fontSize: typography.size.xs, fontWeight: typography.weight.extrabold, letterSpacing: 3, color: alpha(onArt.text, 0.75) }}>
              THE RING TEMPTS YOU
            </ThemedText>
          </View>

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
                    <ThemedText style={{ fontSize: typography.size.xs, fontWeight: typography.weight.extrabold, color: on ? onArt.textOnGold : alpha(onArt.text, 0.5) }}>
                      {i + 1}
                    </ThemedText>
                  </View>
                  <ThemedText
                    numberOfLines={2}
                    style={{ flex: 1, fontSize: typography.size.xs, lineHeight: 15, color: on ? onArt.text : alpha(onArt.text, 0.4) }}
                  >
                    {desc}
                  </ThemedText>
                </View>
              );
            })}
          </View>
        </View>

        <TrackerChevron dir="down" />
      </View>
    </View>
  );
}
