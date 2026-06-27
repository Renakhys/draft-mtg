import { View } from 'react-native';
import { useTheme } from '../hooks/useTheme';
import { ThemedText } from './ThemedText';
import { ThemedView } from './ThemedView';

export function ByeCard({ playerName }: { playerName: string }) {
  const { colors, spacing, radius } = useTheme();
  return (
    <ThemedView
      variant="surface"
      style={{
        borderRadius: radius.xl,
        borderWidth: 1,
        borderColor: colors.border,
        overflow: 'hidden',
      }}
    >
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          minHeight: 56,
          paddingHorizontal: spacing['4'],
          gap: spacing['3'],
        }}
      >
        <ThemedText
          numberOfLines={1}
          style={{ flex: 1, fontSize: 14, fontWeight: '600', color: colors.text }}
        >
          {playerName}
        </ThemedText>
        <View
          style={{
            backgroundColor: colors.primary + '22',
            borderRadius: 6,
            paddingHorizontal: 10,
            paddingVertical: 4,
            borderWidth: 1,
            borderColor: colors.primary + '66',
          }}
        >
          <ThemedText
            style={{ fontSize: 11, fontWeight: '800', color: colors.primary, letterSpacing: 0.5 }}
          >
            BYE
          </ThemedText>
        </View>
        <ThemedText
          style={{ fontSize: 18, fontWeight: '700', color: colors.textMuted }}
        >
          2 – 0
        </ThemedText>
      </View>
    </ThemedView>
  );
}
