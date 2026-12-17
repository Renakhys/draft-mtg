import { View } from 'react-native';
import { useTheme } from '../hooks/useTheme';
import { matchWinRate, type DeckColor, type Rec } from '../lib/playerStats';
import { MTG_COLORS } from './DeckColorPicker';
import { ThemedText } from './ThemedText';
import { WinBar } from './WinBar';

const NAMES: Record<DeckColor, string> = {
  is_white: 'White', is_blue: 'Blue', is_black: 'Black', is_red: 'Red', is_green: 'Green', is_colorless: 'Colorless',
};
const pct = (v: number) => `${Math.round(v * 100)}%`;

/** Win rate per mana colour: mana pip, bar tinted with the colour, record. */
export function ColorWinRates({ data }: { data: Partial<Record<DeckColor, Rec>> }) {
  const { colors, spacing, radius, size, typography } = useTheme();
  return (
    <View style={{ gap: spacing['3'] }}>
      {MTG_COLORS.filter(({ field }) => data[field]).map(({ field, label, bg, border, darkText }) => {
        const r = data[field]!;
        return (
          <View key={field} style={{ flexDirection: 'row', alignItems: 'center', gap: spacing['3'] }}>
            <View
              style={{
                width: size.avatarSm,
                height: size.avatarSm,
                borderRadius: radius.full,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: bg,
                borderWidth: border ? size.hairline : 0,
                borderColor: border,
              }}
            >
              <ThemedText style={{ fontSize: typography.size.xs, fontWeight: typography.weight.extrabold, color: darkText ? colors.textInverse : colors.text }}>{label}</ThemedText>
            </View>
            <View style={{ flex: 1, gap: spacing['1'] }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                <ThemedText style={{ fontSize: typography.size.sm, fontWeight: typography.weight.semibold }}>{NAMES[field]}</ThemedText>
                <ThemedText variant="caption">{r.mw}W {r.ml}L{r.md ? ` ${r.md}D` : ''}</ThemedText>
              </View>
              <View style={{ flexDirection: 'row' }}><WinBar rate={matchWinRate(r)} color={border ? colors.textMuted : bg} height={size.progress + 2} /></View>
            </View>
            <ThemedText style={{ width: spacing['10'], textAlign: 'right', fontWeight: typography.weight.extrabold }}>{pct(matchWinRate(r))}</ThemedText>
          </View>
        );
      })}
    </View>
  );
}
