import { Pressable, View } from 'react-native';
import { ThemedText } from './ThemedText';
import { useTheme } from '../hooks/useTheme';

type Props = {
  name: string;
  onPress?: () => void;
};

export function PlayerRow({ name, onPress }: Props) {
  const { colors, spacing, radius } = useTheme();

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: spacing['3'],
        paddingHorizontal: spacing['3'],
        borderRadius: radius.md,
        backgroundColor: pressed ? colors.primary + '18' : 'transparent',
        borderWidth: 1,
        borderColor: pressed ? colors.primary + '40' : colors.border,
        gap: spacing['2'],
      })}
    >
      <ThemedText style={{ flex: 1, fontSize: 14, fontWeight: '500' }}>{name}</ThemedText>
      <View
        style={{
          width: 20,
          height: 20,
          borderRadius: 10,
          borderWidth: 1.5,
          borderColor: colors.primary,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <ThemedText style={{ fontSize: 14, fontWeight: '300', color: colors.primary, lineHeight: 17 }}>
          +
        </ThemedText>
      </View>
    </Pressable>
  );
}
