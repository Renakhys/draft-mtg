import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import Animated, { FadeInDown, FadeOut, useAnimatedStyle, withTiming } from 'react-native-reanimated';
import { useTheme } from '../hooks/useTheme';
import { alpha } from '../lib/color';
import { avatarProps } from '../lib/player';
import type { Player } from '../types/types';
import { Avatar } from './Avatar';
import { PlayerArt } from './PlayerArt';
import { ThemedText } from './ThemedText';
import { WinBar } from './WinBar';

export interface PlayerRanking {
  rank: number;
  mwr: number;
  drafts: number;
  titles: number;
}

interface Props {
  /** Players in display order. */
  players: Player[];
  /** Overall ranking per player (players without drafts are missing). */
  ranking?: Map<string, PlayerRanking>;
  selectedId: string | null;
  onSelect: (playerId: string) => void;
}

const pct = (v: number) => `${Math.round(v * 100)}%`;
const TEXT_SHADOW = { textShadowColor: 'rgba(0, 0, 0, 0.7)', textShadowRadius: 4 } as const; // legibility over art

/** Player selector: a button with the current player that opens a ranked dropdown list. */
export function PlayerPickerButton({ players, ranking, selectedId, onSelect }: Props) {
  const { colors, spacing, radius, size, typography, medal, motion } = useTheme();
  const [open, setOpen] = useState(false);
  const medals = [medal.gold, medal.silver, medal.bronze];
  const medalOf = (id: string) => medals[(ranking?.get(id)?.rank ?? 0) - 1];

  const current = players.find((p) => p.id === selectedId);
  const currentRank = current ? ranking?.get(current.id) : undefined;
  const ring = current ? medalOf(current.id) : undefined;

  const chevronStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: withTiming(open ? '180deg' : '0deg', { duration: motion.base }) }],
  }));

  return (
    <View style={{ gap: spacing['2'] }}>
      {/* Button */}
      <Pressable
        onPress={() => setOpen((v) => !v)}
        accessibilityRole="button"
        accessibilityLabel={`Player: ${current?.name ?? 'none'}. Change player`}
        accessibilityState={{ expanded: open }}
        style={({ pressed }) => ({
          flexDirection: 'row',
          alignItems: 'center',
          gap: spacing['3'],
          padding: spacing['2'],
          paddingRight: spacing['3'],
          borderRadius: radius.full,
          backgroundColor: colors.surfaceElevated,
          borderWidth: size.hairline,
          borderColor: open ? colors.primary : colors.borderStrong,
          boxShadow: '0 4px 14px rgba(0, 0, 0, 0.25)',
          opacity: pressed ? 0.85 : 1,
        })}
      >
        <View style={{ padding: 2, borderRadius: radius.full, borderWidth: 2, borderColor: ring ?? 'transparent' }}>
          <Avatar {...avatarProps(current)} size={size.avatarMd + spacing['1']} />
        </View>
        <View style={{ flex: 1, gap: 2 }}>
          <ThemedText variant="caption" style={{ letterSpacing: 1, fontWeight: typography.weight.semibold }}>
            {currentRank ? `PLAYER · #${currentRank.rank} OF ${ranking?.size}` : 'PLAYER'}
          </ThemedText>
          <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: spacing['2'] }}>
            <ThemedText style={{ fontSize: typography.size.lg, fontWeight: typography.weight.extrabold }}>
              {current?.name ?? 'Choose a player'}
            </ThemedText>
            {currentRank && (
              <ThemedText style={{ fontSize: typography.size.sm, fontWeight: typography.weight.bold, color: ring ?? colors.primary }}>
                {pct(currentRank.mwr)}
              </ThemedText>
            )}
          </View>
        </View>
        <Animated.View
          style={[
            {
              width: size.avatarMd,
              height: size.avatarMd,
              borderRadius: radius.full,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: open ? colors.primary : alpha(colors.primary, 0.15),
            },
            chevronStyle,
          ]}
        >
          <Ionicons name="chevron-down" size={typography.size.lg} color={open ? colors.primaryText : colors.primary} />
        </Animated.View>
      </Pressable>

      {/* Dropdown */}
      {open && (
        <Animated.View
          entering={FadeInDown.duration(motion.base)}
          exiting={FadeOut.duration(motion.fast)}
          style={{
            borderRadius: radius.lg,
            borderCurve: 'continuous',
            backgroundColor: colors.surfaceElevated,
            borderWidth: size.hairline,
            borderColor: colors.borderStrong,
            overflow: 'hidden',
            boxShadow: '0 10px 28px rgba(0, 0, 0, 0.4)',
          }}
        >
          {players.map((p, i) => {
            const r = ranking?.get(p.id);
            const m = medalOf(p.id);
            const selected = p.id === selectedId;
            return (
              <Pressable
                key={p.id}
                onPress={() => { onSelect(p.id); setOpen(false); }}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                accessibilityLabel={r ? `${p.name}, rank ${r.rank}, ${pct(r.mwr)} match wins` : p.name}
                style={({ pressed }) => ({
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: spacing['3'],
                  minHeight: 52,
                  paddingHorizontal: spacing['3'],
                  borderTopWidth: i === 0 ? 0 : size.hairline,
                  borderTopColor: colors.border,
                  backgroundColor: selected ? alpha(colors.primary, 0.14) : pressed ? colors.surface : 'transparent',
                })}
              >
                <PlayerArt player={p} fade="toRight" fadeTo={colors.surfaceElevated} dim={0.35} style={{ right: '55%' }} />
                {selected && <View style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: 3, backgroundColor: colors.primary }} />}

                {/* Rank badge */}
                <View
                  style={{
                    width: size.avatarSm - spacing['1'],
                    height: size.avatarSm - spacing['1'],
                    borderRadius: radius.full,
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: m ?? alpha(colors.background, 0.6),
                    borderWidth: m ? 0 : size.hairline,
                    borderColor: colors.borderStrong,
                  }}
                >
                  <ThemedText style={{ fontSize: typography.size.xs, fontWeight: typography.weight.extrabold, color: m ? colors.textInverse : colors.textMuted }}>
                    {r?.rank ?? '–'}
                  </ThemedText>
                </View>

                <View style={{ flex: 1, gap: spacing['1'] }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing['2'] }}>
                    <ThemedText
                      numberOfLines={1}
                      style={{ flexShrink: 1, fontSize: typography.size.md, fontWeight: selected ? typography.weight.extrabold : typography.weight.bold, ...TEXT_SHADOW }}
                    >
                      {p.name}
                    </ThemedText>
                    {(r?.titles ?? 0) > 0 && (
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}>
                        <Ionicons name="trophy" size={typography.size.xs} color={medal.gold} />
                        <ThemedText style={{ fontSize: typography.size.xs, fontWeight: typography.weight.bold, color: medal.gold, ...TEXT_SHADOW }}>
                          {r!.titles}
                        </ThemedText>
                      </View>
                    )}
                  </View>
                  {r ? (
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing['2'] }}>
                      <WinBar rate={r.mwr} color={m ?? colors.primary} />
                      <ThemedText variant="caption" style={TEXT_SHADOW}>
                        {r.drafts} draft{r.drafts === 1 ? '' : 's'}
                      </ThemedText>
                    </View>
                  ) : (
                    <ThemedText variant="caption" style={TEXT_SHADOW}>No completed drafts</ThemedText>
                  )}
                </View>

                <View style={{ width: spacing['12'], alignItems: 'flex-end' }}>
                  {selected ? (
                    <Ionicons name="checkmark-circle" size={typography.size['2xl']} color={colors.primary} />
                  ) : r ? (
                    <ThemedText style={{ fontSize: typography.size.md, fontWeight: typography.weight.extrabold, color: m ?? colors.text, fontVariant: ['tabular-nums'] }}>
                      {pct(r.mwr)}
                    </ThemedText>
                  ) : null}
                </View>
              </Pressable>
            );
          })}
        </Animated.View>
      )}
    </View>
  );
}
