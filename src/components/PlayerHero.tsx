import { Ionicons } from '@expo/vector-icons';
import { Pressable, View } from 'react-native';
import { useTheme } from '../hooks/useTheme';
import { alpha } from '../lib/color';
import type { PlayerStats } from '../lib/playerStats';
import type { Player } from '../types/types';
import { PlayerArt } from './PlayerArt';
import { ThemedText } from './ThemedText';

/** Player page header: full-width art banner with name, chips and edit button. */
export function PlayerHero({ player, stats, onEdit }: { player?: Player; stats: PlayerStats; onEdit?: () => void }) {
  const { colors, spacing, radius, size, typography, medal } = useTheme();
  const chip = (label: string, tint?: string, icon?: 'trophy') => (
    <View
      style={{
        paddingHorizontal: spacing['2'],
        paddingVertical: 2,
        borderRadius: radius.full,
        backgroundColor: alpha(colors.background, 0.6),
        borderWidth: size.hairline,
        borderColor: tint ? alpha(tint, 0.7) : colors.borderStrong,
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing['1'],
      }}
    >
      {icon && <Ionicons name={icon} size={typography.size.xs} color={tint ?? colors.text} />}
      <ThemedText style={{ fontSize: typography.size.xs, fontWeight: typography.weight.bold, color: tint ?? colors.text }}>{label}</ThemedText>
    </View>
  );
  return (
    <View
      style={{
        height: 190, // banner height: enough for the art to read
        borderRadius: radius.xl,
        borderCurve: 'continuous',
        overflow: 'hidden',
        backgroundColor: colors.surfaceElevated,
        justifyContent: 'flex-end',
        padding: spacing['4'],
        gap: spacing['2'],
      }}
    >
      <PlayerArt player={player} fade="toBottom" fadeTo={colors.background} />
      {onEdit && (
        <Pressable
          onPress={onEdit}
          accessibilityLabel="Edit player"
          hitSlop={8}
          style={({ pressed }) => ({
            position: 'absolute',
            top: spacing['3'],
            right: spacing['3'],
            width: size.avatarMd,
            height: size.avatarMd,
            borderRadius: radius.full,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: alpha(colors.background, pressed ? 0.9 : 0.6),
          })}
        >
          <Ionicons name="pencil" size={typography.size.md} color={colors.text} />
        </Pressable>
      )}
      <ThemedText style={{ fontSize: typography.size['3xl'], fontWeight: typography.weight.extrabold, textShadowColor: 'rgba(0, 0, 0, 0.7)', textShadowRadius: 6 }}>
        {player?.name ?? '?'}
      </ThemedText>
      <View style={{ flexDirection: 'row', gap: spacing['2'], flexWrap: 'wrap' }}>
        {chip(`${stats.drafts} draft${stats.drafts === 1 ? '' : 's'}`)}
        {stats.titles > 0 && chip(`${stats.titles} title${stats.titles === 1 ? '' : 's'}`, medal.gold, 'trophy')}
        {chip(`${stats.total.mw}-${stats.total.md}-${stats.total.ml}`)}
      </View>
    </View>
  );
}
