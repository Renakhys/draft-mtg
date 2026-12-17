import { View } from 'react-native';
import { useTheme } from '../hooks/useTheme';
import { MTG_COLORS } from './DeckColorPicker';
import type { DraftDeck } from '../types/types';

/** Small mana-colour dots for a player's deck. Renders nothing without colours. */
export function DeckPips({ deck, size }: { deck?: DraftDeck | null; size?: number }) {
  const theme = useTheme();
  const d = size ?? theme.size.pip;
  if (!deck) return null;
  const active = MTG_COLORS.filter(({ field }) => deck[field]);
  if (active.length === 0) return null;
  return (
    <View style={{ flexDirection: 'row', gap: theme.spacing['1'] - 1 }}>
      {active.map(({ field, bg, border }) => (
        <View
          key={field}
          style={{
            width: d,
            height: d,
            borderRadius: theme.radius.full,
            backgroundColor: bg,
            borderWidth: border ? theme.size.hairline : 0,
            borderColor: border,
          }}
        />
      ))}
    </View>
  );
}
