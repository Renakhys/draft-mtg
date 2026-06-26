import { Pressable, View } from 'react-native';
import { useTheme } from '../hooks/useTheme';
import { ThemedText } from './ThemedText';
import type { DraftDeck } from '../types/types';

export type DeckColorField = 'is_white' | 'is_blue' | 'is_black' | 'is_red' | 'is_green' | 'is_colorless';

export const MTG_COLORS: { field: DeckColorField; label: string; bg: string; border?: string; darkText: boolean }[] = [
  { field: 'is_white',     label: 'W', bg: '#D8CCAA',              darkText: true  },
  { field: 'is_blue',      label: 'U', bg: '#1B72B8',              darkText: false },
  { field: 'is_black',     label: 'B', bg: '#2A2A2A', border: '#707070', darkText: false },
  { field: 'is_red',       label: 'R', bg: '#C83020',              darkText: false },
  { field: 'is_green',     label: 'G', bg: '#167A40',              darkText: false },
  { field: 'is_colorless', label: 'C', bg: '#9090A8',              darkText: false },
];

interface Props {
  deck: DraftDeck | null | undefined;
  onToggle: (field: DeckColorField) => void;
}

export function DeckColorPicker({ deck, onToggle }: Props) {
  const { spacing, radius } = useTheme();
  return (
    <View style={{ flexDirection: 'row', gap: spacing['2'], paddingVertical: spacing['2'] }}>
      {MTG_COLORS.map(({ field, label, bg, border, darkText }) => {
        const active = deck?.[field] ?? false;
        const inactiveBorder = border ?? bg;
        return (
          <Pressable
            key={field}
            onPress={() => onToggle(field)}
            style={({ pressed }) => ({
              width: 32,
              height: 32,
              borderRadius: radius.full,
              backgroundColor: active ? bg : pressed ? bg + '28' : 'transparent',
              borderWidth: 2,
              borderColor: active ? bg : inactiveBorder + 'AA',
              alignItems: 'center',
              justifyContent: 'center',
            })}
          >
            <ThemedText
              style={{
                fontSize: 11,
                fontWeight: '700',
                color: active
                  ? darkText ? '#333333' : '#FFFFFF'
                  : (border ?? bg) + 'CC',
              }}
            >
              {label}
            </ThemedText>
          </Pressable>
        );
      })}
    </View>
  );
}
