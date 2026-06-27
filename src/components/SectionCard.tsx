import type { ReactNode } from 'react';
import { View } from 'react-native';
import { useTheme } from '../hooks/useTheme';
import { ThemedText } from './ThemedText';
import { ThemedView } from './ThemedView';

interface Props {
  title: string;
  badge?: string;
  children: ReactNode;
}

export function SectionCard({ title, badge, children }: Props) {
  const { colors, spacing, radius, shadow } = useTheme();
  return (
    <ThemedView
      variant="surface"
      style={{
        borderRadius: radius.xl,
        borderWidth: 1,
        borderColor: colors.border,
        overflow: 'hidden',
        ...shadow.sm,
      }}
    >
      {/* Top accent line */}
      <View style={{ height: 2, backgroundColor: colors.primary + 'AA' }} />

      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          paddingHorizontal: spacing['4'],
          paddingTop: spacing['3'],
          paddingBottom: spacing['3'],
        }}
      >
        <ThemedText variant="label">{title}</ThemedText>
        {badge != null && (
          <View
            style={{
              paddingHorizontal: spacing['2'],
              paddingVertical: 2,
              borderRadius: radius.full,
              backgroundColor: colors.surfaceElevated,
              borderWidth: 1,
              borderColor: colors.borderStrong,
            }}
          >
            <ThemedText style={{ fontSize: 11, fontWeight: '600', color: colors.textMuted }}>
              {badge}
            </ThemedText>
          </View>
        )}
      </View>
      <View style={{ paddingHorizontal: spacing['4'], paddingBottom: spacing['4'] }}>
        {children}
      </View>
    </ThemedView>
  );
}
