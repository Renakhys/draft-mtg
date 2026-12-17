import type { ReactNode } from 'react';
import { View } from 'react-native';
import { useTheme } from '../hooks/useTheme';
import { ThemedText } from './ThemedText';

interface Props {
  /** Small caps line above the title. */
  eyebrow?: string;
  title: string;
  /** Element at the right of the title (e.g. an action button). */
  trailing?: ReactNode;
}

/** Title block at the top of a carousel page. */
export function PageHeader({ eyebrow, title, trailing }: Props) {
  const { spacing, typography, colors } = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: spacing['3'] }}>
      <View style={{ flex: 1, gap: 2 }}>
        {eyebrow && (
          <ThemedText style={{ fontSize: typography.size.xs, fontWeight: typography.weight.bold, letterSpacing: 1.2, color: colors.textMuted }}>{eyebrow}</ThemedText>
        )}
        <ThemedText style={{ fontSize: typography.size['3xl'], fontWeight: typography.weight.extrabold, letterSpacing: -0.5 }}>{title}</ThemedText>
      </View>
      {trailing}
    </View>
  );
}
