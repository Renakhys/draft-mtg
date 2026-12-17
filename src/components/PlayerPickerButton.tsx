import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { useTheme } from '../hooks/useTheme';
import { avatarProps } from '../lib/player';
import type { Player } from '../types/types';
import { Avatar } from './Avatar';
import { ThemedText } from './ThemedText';

interface Props {
  /** Players in display order. */
  players: Player[];
  /** Optional overall rank and match win rate shown next to each player. */
  ranking?: Map<string, { rank: number; mwr: number }>;
  selectedId: string | null;
  onSelect: (playerId: string) => void;
}

/** Player selector: a button with the current player that opens a vertical dropdown list. */
export function PlayerPickerButton({ players, ranking, selectedId, onSelect }: Props) {
  const { colors, spacing, radius, size, typography, medal } = useTheme();
  const medals = [medal.gold, medal.silver, medal.bronze];
  const [open, setOpen] = useState(false);
  const current = players.find((p) => p.id === selectedId);
  return (
    <View style={{ gap: spacing['2'] }}>
      <Pressable
        onPress={() => setOpen((v) => !v)}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        style={({ pressed }) => ({
          flexDirection: 'row',
          alignItems: 'center',
          gap: spacing['3'],
          padding: spacing['2'],
          paddingRight: spacing['4'],
          borderRadius: radius.full,
          backgroundColor: colors.surfaceElevated,
          borderWidth: size.hairline,
          borderColor: colors.borderStrong,
          opacity: pressed ? 0.8 : 1,
        })}
      >
        <Avatar {...avatarProps(current)} size={size.avatarMd} />
        <View style={{ flex: 1 }}>
          <ThemedText variant="caption">PLAYER</ThemedText>
          <ThemedText style={{ fontSize: typography.size.md, fontWeight: typography.weight.bold }}>{current?.name ?? 'Choose…'}</ThemedText>
        </View>
        <Ionicons name={open ? 'chevron-up' : 'chevron-down'} size={typography.size.lg} color={colors.textMuted} />
      </Pressable>
      {open && (
        <View style={{ borderRadius: radius.lg, backgroundColor: colors.surfaceElevated, overflow: 'hidden' }}>
          {players.map((p, i) => (
            <Pressable
              key={p.id}
              onPress={() => { onSelect(p.id); setOpen(false); }}
              style={({ pressed }) => ({
                flexDirection: 'row',
                alignItems: 'center',
                gap: spacing['3'],
                paddingVertical: spacing['2'],
                paddingHorizontal: spacing['3'],
                borderTopWidth: i === 0 ? 0 : size.hairline,
                borderTopColor: colors.border,
                backgroundColor: pressed ? colors.surface : 'transparent',
              })}
            >
              {ranking && (
                <ThemedText
                  style={{
                    width: spacing['5'],
                    textAlign: 'center',
                    fontWeight: typography.weight.extrabold,
                    color: medals[(ranking.get(p.id)?.rank ?? 0) - 1] ?? colors.textMuted,
                  }}
                >
                  {ranking.get(p.id)?.rank ?? '–'}
                </ThemedText>
              )}
              <Avatar {...avatarProps(p)} size={size.avatarSm} />
              <ThemedText style={{ flex: 1, fontSize: typography.size.md }}>{p.name}</ThemedText>
              {ranking?.has(p.id) && (
                <ThemedText variant="caption" style={{ fontVariant: ['tabular-nums'] }}>
                  {Math.round(ranking.get(p.id)!.mwr * 100)}%
                </ThemedText>
              )}
              {p.id === selectedId && <Ionicons name="checkmark" size={typography.size.lg} color={colors.primary} />}
            </Pressable>
          ))}
        </View>
      )}
    </View>
  );
}
