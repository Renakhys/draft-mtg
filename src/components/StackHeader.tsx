import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import type { ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../hooks/useTheme';
import { ThemedText } from './ThemedText';

interface Props {
  title: string;
  subtitle?: string;
  /** 'close' for screens presented as a modal, 'back' for pushed ones. */
  dismiss?: 'back' | 'close';
  trailing?: ReactNode;
}

/** Header for screens opened on top of an area: back (or close) button and title. */
export function StackHeader({ title, subtitle, dismiss = 'back', trailing }: Props) {
  const { colors, spacing, radius, size, typography } = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing['3'], paddingTop: insets.top + spacing['2'], paddingHorizontal: spacing['4'], paddingBottom: spacing['3'] }}>
      <Pressable
        onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
        hitSlop={8}
        accessibilityRole="button"
        accessibilityLabel={dismiss === 'close' ? 'Close' : 'Back'}
        style={({ pressed }) => ({ width: size.avatarMd, height: size.avatarMd, borderRadius: radius.full, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surface, opacity: pressed ? 0.6 : 1 })}
      >
        <Ionicons name={dismiss === 'close' ? 'close' : 'chevron-back'} size={typography.size.xl} color={colors.text} />
      </Pressable>
      <View style={{ flex: 1 }}>
        <ThemedText numberOfLines={1} style={{ fontSize: typography.size.xl, fontWeight: typography.weight.extrabold }}>{title}</ThemedText>
        {subtitle && <ThemedText variant="caption" numberOfLines={1}>{subtitle}</ThemedText>}
      </View>
      {trailing}
    </View>
  );
}
