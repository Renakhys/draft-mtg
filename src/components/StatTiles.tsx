import { View } from 'react-native';
import { useTheme } from '../hooks/useTheme';
import { gameWinRate, matchWinRate, type PlayerStats } from '../lib/playerStats';
import { Card } from './Card';
import { ThemedText } from './ThemedText';
import { WinBar } from './WinBar';

const pct = (v: number) => `${Math.round(v * 100)}%`;

/** Three KPI tiles: match win %, game win %, average placement. */
export function StatTiles({ stats }: { stats: PlayerStats }) {
  const { spacing, typography } = useTheme();
  const placements = Object.entries(stats.placements);
  const avg = stats.drafts === 0 ? 0 : placements.reduce((s, [rank, n]) => s + +rank * n, 0) / stats.drafts;
  const tile = (label: string, value: string, sub: string, rate?: number) => (
    <Card style={{ flex: 1, gap: spacing['1'], padding: spacing['3'] }}>
      <ThemedText variant="caption" style={{ letterSpacing: 0.8, fontWeight: typography.weight.semibold }}>{label}</ThemedText>
      <ThemedText style={{ fontSize: typography.size['2xl'], fontWeight: typography.weight.extrabold, fontVariant: ['tabular-nums'] }}>{value}</ThemedText>
      {rate != null && <View style={{ flexDirection: 'row' }}><WinBar rate={rate} /></View>}
      <ThemedText variant="caption">{sub}</ThemedText>
    </Card>
  );
  const t = stats.total;
  return (
    <View style={{ flexDirection: 'row', gap: spacing['2'] }}>
      {tile('MATCHES', pct(matchWinRate(t)), `${t.mw}W ${t.ml}L${t.md ? ` ${t.md}D` : ''}`, matchWinRate(t))}
      {tile('GAMES', pct(gameWinRate(t)), `${t.gw}W ${t.gl}L`, gameWinRate(t))}
      {tile('AVG PLACE', avg ? `${avg.toFixed(1)}°` : '–', `${stats.drafts} draft${stats.drafts === 1 ? '' : 's'}`)}
    </View>
  );
}
