import { Ionicons } from '@expo/vector-icons';
import type { ComponentProps } from 'react';
import { View } from 'react-native';
import { useTheme } from '../hooks/useTheme';
import { Card } from './Card';
import { ThemedText } from './ThemedText';

interface Props {
  icon: ComponentProps<typeof Ionicons>['name'];
  title: string;
  /** What the screen will contain, one line each. */
  items: string[];
}

/** Placeholder for a screen whose navigation exists but whose content is still to build. */
export function ComingSoon({ icon, title, items }: Props) {
  const { colors, spacing, radius, size, typography } = useTheme();
  return (
    <Card padded style={{ gap: spacing['3'] }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing['3'] }}>
        <View style={{ width: size.avatarMd + 4, height: size.avatarMd + 4, borderRadius: radius.full, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surfaceElevated }}>
          <Ionicons name={icon} size={typography.size.xl} color={colors.accent} />
        </View>
        <View style={{ flex: 1 }}>
          <ThemedText style={{ fontWeight: typography.weight.bold }}>{title}</ThemedText>
          <ThemedText variant="caption">Coming soon</ThemedText>
        </View>
      </View>
      <View style={{ gap: spacing['2'] }}>
        {items.map((it) => (
          <View key={it} style={{ flexDirection: 'row', gap: spacing['2'], alignItems: 'flex-start' }}>
            <Ionicons name="ellipse" size={size.pip - 2} color={colors.textMuted} style={{ marginTop: spacing['2'] - 1 }} />
            <ThemedText variant="muted" style={{ flex: 1, fontSize: typography.size.sm }}>{it}</ThemedText>
          </View>
        ))}
      </View>
    </Card>
  );
}
