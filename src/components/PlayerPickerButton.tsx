import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { useTheme } from '../hooks/useTheme';
import { avatarProps } from '../lib/player';
import type { Player } from '../types/types';
import { Avatar } from './Avatar';
import { ThemedText } from './ThemedText';

interface Props {
  players: Player[];
  selectedId: string | null;
  onSelect: (playerId: string) => void;
}

/** Player selector: a button with the current player that opens a vertical dropdown list. */
export function PlayerPickerButton({ players, selectedId, onSelect }: Props) {
  const { colors, spacing, radius, size, typography } = useTheme();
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
              <Avatar {...avatarProps(p)} size={size.avatarSm} />
              <ThemedText style={{ flex: 1, fontSize: typography.size.md }}>{p.name}</ThemedText>
              {p.id === selectedId && <Ionicons name="checkmark" size={typography.size.lg} color={colors.primary} />}
            </Pressable>
          ))}
        </View>
      )}
    </View>
  );
}
