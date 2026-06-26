import { TextInput, type TextInputProps, View, type StyleProp, type ViewStyle } from 'react-native';
import { useTheme } from '../hooks/useTheme';
import { ThemedText } from './ThemedText';

type Props = TextInputProps & {
  label?: string;
  containerStyle?: StyleProp<ViewStyle>;
};

export function ThemedInput({ label, style, containerStyle, ...props }: Props) {
  const { colors, typography, spacing, radius } = useTheme();

  return (
    <View style={[{ gap: spacing['1'] }, containerStyle]}>
      {label != null && <ThemedText variant="label">{label}</ThemedText>}
      <TextInput
        style={[
          {
            backgroundColor: colors.surface,
            color: colors.text,
            borderColor: colors.border,
            borderWidth: 1,
            borderRadius: radius.lg,
            paddingVertical: spacing['3'],
            paddingHorizontal: spacing['4'],
            fontSize: typography.size.md,
          },
          style,
        ]}
        placeholderTextColor={colors.textMuted}
        {...props}
      />
    </View>
  );
}
