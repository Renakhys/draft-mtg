import { Ionicons } from '@expo/vector-icons';
import type { ComponentProps } from 'react';
import { Pressable, View } from 'react-native';
import { useTheme } from '../hooks/useTheme';
import { Card } from './Card';
import { ThemedText } from './ThemedText';

interface Props {
  icon: ComponentProps<typeof Ionicons>['name'];
  title: string;
  body?: string;
  action?: { label: string; onPress: () => void };
}

/** Dashed card for "nothing here yet", with an optional call to action. */
export function EmptyState({ icon, title, body, action }: Props) {
  const { colors, spacing, radius, typography, size } = useTheme();
  return (
    <Card variant="dashed" style={{ alignItems: 'center', paddingVertical: spacing['8'], paddingHorizontal: spacing['6'], gap: spacing['2'] }}>
      <View style={{ width: size.avatarLg, height: size.avatarLg, borderRadius: radius.full, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surface, marginBottom: spacing['1'] }}>
        <Ionicons name={icon} size={typography.size['2xl']} color={colors.accent} />
      </View>
      <ThemedText style={{ fontSize: typography.size.lg, fontWeight: typography.weight.bold, textAlign: 'center' }}>{title}</ThemedText>
      {body && <ThemedText variant="muted" style={{ textAlign: 'center', fontSize: typography.size.sm }}>{body}</ThemedText>}
      {action && (
        <Pressable
          onPress={action.onPress}
          accessibilityRole="button"
          style={({ pressed }) => ({ marginTop: spacing['3'], paddingHorizontal: spacing['5'], paddingVertical: spacing['3'], borderRadius: radius.full, backgroundColor: colors.accent, opacity: pressed ? 0.8 : 1 })}
        >
          <ThemedText style={{ fontWeight: typography.weight.bold, color: colors.textInverse }}>{action.label}</ThemedText>
        </Pressable>
      )}
    </Card>
  );
}
