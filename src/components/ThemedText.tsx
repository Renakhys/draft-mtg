import { Text, type TextProps } from 'react-native';
import { useTheme } from '../hooks/useTheme';

type Variant = 'default' | 'title' | 'subtitle' | 'label' | 'caption' | 'muted';

type Props = TextProps & {
  variant?: Variant;
};

export function ThemedText({ style, variant = 'default', ...props }: Props) {
  const { colors, typography } = useTheme();

  const variantStyle = (() => {
    switch (variant) {
      case 'title':
        return {
          fontSize: typography.size['3xl'],
          fontWeight: typography.weight.bold,
          color: colors.text,
          lineHeight: typography.size['3xl'] * typography.lineHeight.tight,
        };
      case 'subtitle':
        return {
          fontSize: typography.size.xl,
          fontWeight: typography.weight.semibold,
          color: colors.text,
          lineHeight: typography.size.xl * typography.lineHeight.normal,
        };
      case 'label':
        return {
          fontSize: typography.size.sm,
          fontWeight: typography.weight.medium,
          color: colors.textMuted,
          letterSpacing: 0.4,
        };
      case 'caption':
        return {
          fontSize: typography.size.xs,
          fontWeight: typography.weight.regular,
          color: colors.textMuted,
        };
      case 'muted':
        return {
          fontSize: typography.size.md,
          fontWeight: typography.weight.regular,
          color: colors.textMuted,
        };
      default:
        return {
          fontSize: typography.size.md,
          fontWeight: typography.weight.regular,
          color: colors.text,
          lineHeight: typography.size.md * typography.lineHeight.normal,
        };
    }
  })();

  return <Text style={[variantStyle, style]} {...props} />;
}
