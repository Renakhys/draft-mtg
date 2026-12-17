import { View } from 'react-native';
import { useTheme } from '../hooks/useTheme';
import { avatarProps } from '../lib/player';
import { matchWinRate, type Rec } from '../lib/playerStats';
import type { Player } from '../types/types';
import { Avatar } from './Avatar';
import { ThemedText } from './ThemedText';
import { WinBar } from './WinBar';

/** Compact head-to-head: one hairline-separated row per opponent (no card per row). */
export function HeadToHeadList({ vs, players }: { vs: Record<string, Rec>; players: Map<string, Player> }) {
  const { colors, spacing, radius, size, typography } = useTheme();
  const rows = Object.entries(vs).sort(([, a], [, b]) => matchWinRate(b) - matchWinRate(a));
  return (
    <View style={{ borderRadius: radius.lg, backgroundColor: colors.surfaceElevated, overflow: 'hidden' }}>
      {rows.map(([id, r], i) => {
        const rate = matchWinRate(r);
        const tint = rate > 0.5 ? colors.success : rate < 0.5 ? colors.danger : colors.warning;
        return (
          <View
            key={id}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: spacing['3'],
              paddingVertical: spacing['2'],
              paddingHorizontal: spacing['3'],
              borderTopWidth: i === 0 ? 0 : size.hairline,
              borderTopColor: colors.border,
            }}
          >
            <Avatar {...avatarProps(players.get(id))} size={size.avatarSm} />
            <View style={{ flex: 1, gap: spacing['1'] }}>
              <ThemedText style={{ fontSize: typography.size.sm, fontWeight: typography.weight.semibold }}>{players.get(id)?.name ?? '?'}</ThemedText>
              <View style={{ flexDirection: 'row' }}><WinBar rate={rate} color={tint} /></View>
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <ThemedText style={{ fontSize: typography.size.md, fontWeight: typography.weight.extrabold, color: tint, fontVariant: ['tabular-nums'] }}>
                {r.mw}–{r.ml}{r.md ? `–${r.md}` : ''}
              </ThemedText>
              <ThemedText variant="caption">games {r.gw}–{r.gl}</ThemedText>
            </View>
          </View>
        );
      })}
    </View>
  );
}
