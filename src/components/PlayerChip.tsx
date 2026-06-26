import { Pressable } from 'react-native';
import { SymbolView } from 'expo-symbols';
import { ThemedText } from './ThemedText';
import { useTheme } from '../hooks/useTheme';

type Props = {
  name: string;
  position?: number;
  onPress?: () => void;
};

export function PlayerChip({ name, position, onPress }: Props) {
  const { colors, spacing, radius, shadow } = useTheme();

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: spacing['3'],
        paddingHorizontal: spacing['4'],
        borderRadius: radius.lg,
        borderWidth: 1,
        borderColor: colors.border,
        gap: spacing['3'],
        backgroundColor: pressed ? colors.surfaceElevated : colors.surface,
        ...shadow.sm,
      })}
    >
      {position != null && (
        <ThemedText
          style={{
            width: 20,
            fontSize: 12,
            fontWeight: '700',
            color: colors.textMuted,
            textAlign: 'center',
          }}
        >
          {position}
        </ThemedText>
      )}
      <ThemedText style={{ flex: 1, fontWeight: '500' }}>{name}</ThemedText>
      <SymbolView name="xmark" size={13} tintColor={colors.textMuted} />
    </Pressable>
  );
}
