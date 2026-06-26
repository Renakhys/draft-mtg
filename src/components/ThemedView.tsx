import { View, type ViewProps } from 'react-native';
import { useTheme } from '../hooks/useTheme';

type Variant = 'default' | 'surface' | 'elevated';

type Props = ViewProps & {
  variant?: Variant;
};

const bgForVariant = (colors: ReturnType<typeof useTheme>['colors'], variant: Variant) => {
  switch (variant) {
    case 'surface': return colors.surface;
    case 'elevated': return colors.surfaceElevated;
    default: return colors.background;
  }
};

export function ThemedView({ style, variant = 'default', ...props }: Props) {
  const { colors } = useTheme();
  return (
    <View style={[{ backgroundColor: bgForVariant(colors, variant) }, style]} {...props} />
  );
}
