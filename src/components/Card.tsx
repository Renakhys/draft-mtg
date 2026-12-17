import type { ReactNode } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';
import { useTheme } from '../hooks/useTheme';

interface Props {
  /** flat: filled surface, no border. dashed: empty state / placeholder, no fill. */
  variant?: 'flat' | 'dashed';
  /** Border colour for a state worth pointing out (played, selected, winner…). */
  outline?: string;
  /** Thicker outline, for the strongest state (e.g. a selection). */
  strong?: boolean;
  padded?: boolean;
  style?: StyleProp<ViewStyle>;
  children?: ReactNode;
}

/**
 * The app's card: one radius, a filled surface and no border, so depth comes from the fill
 * alone. Borders are kept for meaning (`outline`), and empty states use a dashed outline.
 * Layout from `style` is merged last.
 */
export function Card({ variant = 'flat', outline, strong, padded = false, style, children }: Props) {
  const { colors, spacing, radius, size } = useTheme();
  const dashed = variant === 'dashed';
  return (
    <View
      style={[
        {
          borderRadius: radius.xl,
          borderCurve: 'continuous',
          overflow: 'hidden',
          backgroundColor: dashed ? 'transparent' : colors.surface,
          padding: padded ? spacing['4'] : 0,
        },
        dashed && { borderWidth: size.hairline + 0.5, borderStyle: 'dashed', borderColor: outline ?? colors.borderStrong },
        !dashed && outline && { borderWidth: strong ? 2 : size.hairline, borderColor: outline },
        style,
      ]}
    >
      {children}
    </View>
  );
}
