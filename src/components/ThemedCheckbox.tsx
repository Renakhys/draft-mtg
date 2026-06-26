import { Pressable, View } from 'react-native';
import { SymbolView } from 'expo-symbols';
import { ThemedText } from './ThemedText';
import { useTheme } from '../hooks/useTheme';

type Props = {
  label: string;
  description?: string;
  value: boolean;
  onChange: (v: boolean) => void;
};

export function ThemedCheckbox({ label, description, value, onChange }: Props) {
  const { colors, spacing, radius } = useTheme();

  return (
    <Pressable
      onPress={() => onChange(!value)}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: spacing['3'],
        opacity: pressed ? 0.7 : 1,
      })}
    >
      <View
        style={{
          width: 22,
          height: 22,
          marginTop: 1,
          borderRadius: radius.sm,
          borderWidth: 1.5,
          borderColor: value ? colors.primary : colors.borderStrong,
          backgroundColor: value ? colors.primary : 'transparent',
          alignItems: 'center',
          justifyContent: 'center',
          flexShrink: 0,
        }}
      >
        {value && <SymbolView name="checkmark" size={13} tintColor={colors.primaryText} />}
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        <ThemedText style={{ fontWeight: '500' }}>{label}</ThemedText>
        {description != null && (
          <ThemedText variant="caption">{description}</ThemedText>
        )}
      </View>
    </Pressable>
  );
}
