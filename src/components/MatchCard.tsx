import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { useTheme } from '../hooks/useTheme';
import { ThemedText } from './ThemedText';
import { ThemedView } from './ThemedView';
import type { Match } from '../types/types';

interface Props {
  match: Match;
  player1Name: string;
  player2Name: string;
  player1AvatarUrl?: string | null;
  player1CropX?: number | null;
  player1CropY?: number | null;
  player2AvatarUrl?: string | null;
  player2CropX?: number | null;
  player2CropY?: number | null;
  onSave: (matchId: string, score1: number, score2: number) => Promise<void>;
  onTrackerPress?: () => void;
  readonly?: boolean;
}

const ABS_FILL = { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 } as const;

function incrementScore(current: number, other: number): number {
  const next = (current + 1) % 3;
  if (next === 2 && other === 2) return 0;
  return next;
}

export function MatchCard({ match, player1Name, player2Name, player1AvatarUrl, player1CropX, player1CropY, player2AvatarUrl, player2CropX, player2CropY, onSave, onTrackerPress, readonly = false }: Props) {
  const { colors, spacing, radius } = useTheme();
  const [score1, setScore1] = useState(match.score_1);
  const [score2, setScore2] = useState(match.score_2);

  const p1Winning = score1 > score2;
  const p2Winning = score2 > score1;
  const hasResult = score1 > 0 || score2 > 0;

  const press = (player: 1 | 2) => {
    const prev1 = score1;
    const prev2 = score2;
    const ns1 = player === 1 ? incrementScore(score1, score2) : score1;
    const ns2 = player === 2 ? incrementScore(score2, score1) : score2;
    setScore1(ns1);
    setScore2(ns2);
    onSave(match.id, ns1, ns2).catch(() => {
      setScore1(prev1);
      setScore2(prev2);
    });
  };

  const gradientFrom = colors.accent + '38';
  const gradientTo   = colors.accent + '00';

  // Smooth multi-stop fade: art fully visible on the outer edge, accelerating toward opaque at center
  const [sr, sg, sb] = [
    parseInt(colors.surface.slice(1, 3), 16),
    parseInt(colors.surface.slice(3, 5), 16),
    parseInt(colors.surface.slice(5, 7), 16),
  ];
  const sv = (a: number): string => `rgba(${sr},${sg},${sb},${a})`;
  const fadeLocs = [0, 0.28, 0.52, 0.76, 1] as const;
  const fadeP1 = [sv(0), sv(0), sv(0.12), sv(0.52), sv(0.94)] as [string, string, string, string, string];
  const fadeP2 = [sv(0.94), sv(0.52), sv(0.12), sv(0), sv(0)] as [string, string, string, string, string];

  const p1Pos = player1CropX != null && player1CropY != null
    ? { left: `${player1CropX}%` as `${number}%`, top: `${player1CropY}%` as `${number}%` }
    : undefined;
  const p2Pos = player2CropX != null && player2CropY != null
    ? { left: `${player2CropX}%` as `${number}%`, top: `${player2CropY}%` as `${number}%` }
    : undefined;

  return (
    <ThemedView
      variant="surface"
      style={{
        borderRadius: radius.xl,
        borderWidth: 1,
        borderColor: hasResult ? colors.accent + '50' : colors.border,
        overflow: 'hidden',
      }}
    >
      <View style={{ flexDirection: 'row', minHeight: 56 }}>

        {/* Player 1 half */}
        <Pressable onPress={() => press(1)} disabled={readonly} style={{ flex: 1 }}>
          {({ pressed }) => (
            <View style={{
              flex: 1, overflow: 'hidden',
              flexDirection: 'row', alignItems: 'center',
              paddingVertical: spacing['3'], paddingLeft: spacing['3'], paddingRight: spacing['5'],
            }}>
              {player1AvatarUrl && (
                <Image
                  source={{ uri: player1AvatarUrl }}
                  style={ABS_FILL}
                  contentFit="cover"
                  contentPosition={p1Pos}
                />
              )}
              {/* Fade art toward center (right side) */}
              <LinearGradient
                colors={fadeP1}
                locations={[...fadeLocs]}
                start={{ x: 0, y: 0.5 }}
                end={{ x: 1, y: 0.5 }}
                style={ABS_FILL}
              />
              {p1Winning && (
                <LinearGradient
                  colors={[gradientFrom, gradientTo]}
                  start={{ x: 0, y: 0.5 }}
                  end={{ x: 1, y: 0.5 }}
                  style={ABS_FILL}
                />
              )}
              {pressed && (
                <View style={[ABS_FILL, { backgroundColor: colors.accent + '18' }]} />
              )}
              <ThemedText
                numberOfLines={1}
                style={{ flex: 1, fontSize: 14, fontWeight: '600',
                         color: p1Winning ? colors.accent : colors.text,
                         textShadowColor: 'rgba(0,0,0,0.6)', textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 4 }}
              >
                {player1Name}
              </ThemedText>
              <ThemedText
                style={{ fontSize: 26, fontWeight: '800', marginLeft: spacing['2'],
                         color: p1Winning ? colors.accent : colors.textMuted,
                         textShadowColor: 'rgba(0,0,0,0.7)', textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 5 }}
              >
                {score1}
              </ThemedText>
            </View>
          )}
        </Pressable>

        {/* Player 2 half */}
        <Pressable onPress={() => press(2)} disabled={readonly} style={{ flex: 1 }}>
          {({ pressed }) => (
            <View style={{
              flex: 1, overflow: 'hidden',
              flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end',
              paddingVertical: spacing['3'], paddingLeft: spacing['5'], paddingRight: spacing['3'],
            }}>
              {player2AvatarUrl && (
                <Image
                  source={{ uri: player2AvatarUrl }}
                  style={ABS_FILL}
                  contentFit="cover"
                  contentPosition={p2Pos}
                />
              )}
              {/* Fade art toward center (left side) */}
              <LinearGradient
                colors={fadeP2}
                locations={[...fadeLocs]}
                start={{ x: 0, y: 0.5 }}
                end={{ x: 1, y: 0.5 }}
                style={ABS_FILL}
              />
              {p2Winning && (
                <LinearGradient
                  colors={[gradientTo, gradientFrom]}
                  start={{ x: 0, y: 0.5 }}
                  end={{ x: 1, y: 0.5 }}
                  style={ABS_FILL}
                />
              )}
              {pressed && (
                <View style={[ABS_FILL, { backgroundColor: colors.accent + '18' }]} />
              )}
              <ThemedText
                style={{ fontSize: 26, fontWeight: '800', marginRight: spacing['2'],
                         color: p2Winning ? colors.accent : colors.textMuted,
                         textShadowColor: 'rgba(0,0,0,0.7)', textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 5 }}
              >
                {score2}
              </ThemedText>
              <ThemedText
                numberOfLines={1}
                style={{ flex: 1, fontSize: 14, fontWeight: '600', textAlign: 'right',
                         color: p2Winning ? colors.accent : colors.text,
                         textShadowColor: 'rgba(0,0,0,0.6)', textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 4 }}
              >
                {player2Name}
              </ThemedText>
            </View>
          )}
        </Pressable>

        {/* VS badge — absolutely centered over the seam */}
        <View
          style={{ position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, alignItems: 'center', justifyContent: 'center' }}
          pointerEvents="box-none"
        >
          <Pressable
            onPress={onTrackerPress}
            disabled={!onTrackerPress}
            hitSlop={10}
            style={({ pressed }) => ({
              borderWidth: 1.5,
              borderColor: colors.accent + (onTrackerPress ? 'BB' : '55'),
              backgroundColor: pressed ? colors.accent + '35' : colors.surface + 'EE',
              paddingHorizontal: 8,
              paddingVertical: 5,
              borderRadius: 8,
              shadowColor: colors.accent,
              shadowOpacity: onTrackerPress ? 0.35 : 0,
              shadowRadius: 6,
              shadowOffset: { width: 0, height: 0 },
              elevation: onTrackerPress ? 3 : 0,
            })}
          >
            <ThemedText style={{
              fontSize: 10,
              fontWeight: '900',
              fontStyle: 'italic',
              color: colors.accent,
              letterSpacing: 1,
            }}>
              VS
            </ThemedText>
          </Pressable>
        </View>

      </View>
    </ThemedView>
  );
}
