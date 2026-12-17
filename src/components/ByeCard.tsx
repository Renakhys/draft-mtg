import { View } from 'react-native';
import { useTheme } from '../hooks/useTheme';
import { avatarProps } from '../lib/player';
import type { Player } from '../types/types';
import { Avatar } from './Avatar';
import { ThemedText } from './ThemedText';

/** A bye: quiet dashed row (the player rests and gets an automatic 2–0 win). */
export function ByeCard({ player }: { player?: Player }) {
  const { colors, spacing, radius, size, typography } = useTheme();
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing['3'],
        paddingVertical: spacing['2'],
        paddingHorizontal: spacing['3'],
        borderRadius: radius.lg,
        borderCurve: 'continuous',
        borderWidth: size.hairline,
        borderStyle: 'dashed',
        borderColor: colors.borderStrong,
      }}
    >
      <Avatar {...avatarProps(player)} size={size.avatarMd} />
      <View style={{ flex: 1 }}>
        <ThemedText style={{ fontSize: typography.size.md, fontWeight: typography.weight.semibold }}>
          {player?.name ?? '?'}
        </ThemedText>
        <ThemedText variant="caption">Bye this round · automatic 2–0 win</ThemedText>
      </View>
      <ThemedText style={{ fontSize: typography.size.lg, fontWeight: typography.weight.bold, color: colors.success }}>
        +3
      </ThemedText>
    </View>
  );
}
