import type { ReactNode } from 'react';
import { View } from 'react-native';
import { useTheme } from '../hooks/useTheme';
import { ThemedText } from './ThemedText';

interface Props {
  title: string;
  badge?: string;
  /** Extra element at the right of the header (e.g. a small action). */
  trailing?: ReactNode;
  children: ReactNode;
}

/**
 * A page section: the title (and an optional count) above, the content below on the page
 * itself. The content is usually made of cards already, so it isn't wrapped in another one.
 */
export function SectionCard({ title, badge, trailing, children }: Props) {
  const { colors, spacing, radius, typography } = useTheme();
  return (
    <View style={{ gap: spacing['3'] }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing['2'], paddingHorizontal: spacing['1'] }}>
        <ThemedText variant="label">{title}</ThemedText>
        {badge != null && (
          <View style={{ minWidth: spacing['5'], paddingHorizontal: spacing['2'], paddingVertical: 1, borderRadius: radius.full, backgroundColor: colors.surface, alignItems: 'center' }}>
            <ThemedText style={{ fontSize: typography.size.xs, fontWeight: typography.weight.bold, color: colors.textMuted }}>{badge}</ThemedText>
          </View>
        )}
        <View style={{ flex: 1 }} />
        {trailing}
      </View>
      {children}
    </View>
  );
}
