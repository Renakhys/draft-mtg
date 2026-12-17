import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { Pressable, View } from 'react-native';
import { useTheme } from '../hooks/useTheme';
import { alpha } from '../lib/color';
import { ThemedText } from './ThemedText';

interface Props {
  isMonarch: boolean;
  otherIsMonarch: boolean;
  onClaim: () => void;
  onRelease: () => void;
}

/** The Monarch: tap the page to take the crown (or give it up). */
export function TrackerMonarchPage({ isMonarch, otherIsMonarch, onClaim, onRelease }: Props) {
  const { spacing, radius, typography, onArt, medal, size } = useTheme();
  const gold = medal.gold;

  return (
    <Pressable
      style={({ pressed }) => ({
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        gap: spacing['3'],
        backgroundColor: pressed ? alpha(gold, 0.06) : 'transparent',
      })}
      onPress={() => {
        if (isMonarch) { onRelease(); Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium); }
        else { onClaim(); Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success); }
      }}
      accessibilityRole="button"
      accessibilityLabel={isMonarch ? 'Release the monarch' : 'Become the monarch'}
    >
      <View
        style={{
          width: size.avatarXl + spacing['4'],
          height: size.avatarXl + spacing['4'],
          borderRadius: radius.full,
          alignItems: 'center',
          justifyContent: 'center',
          borderWidth: 2,
          borderColor: isMonarch ? gold : alpha(onArt.text, 0.15),
          backgroundColor: isMonarch ? alpha(gold, 0.16) : alpha(onArt.text, 0.04),
          boxShadow: isMonarch ? `0 0 32px 4px ${alpha(gold, 0.45)}` : undefined,
        }}
      >
        <MaterialCommunityIcons name={isMonarch ? 'crown' : 'crown-outline'} size={size.avatarLg - spacing['2']} color={isMonarch ? gold : alpha(onArt.text, 0.35)} />
      </View>

      <ThemedText style={{ fontSize: typography.size.xs, fontWeight: typography.weight.extrabold, letterSpacing: 3, color: alpha(onArt.text, 0.6) }}>
        THE MONARCH
      </ThemedText>
      <ThemedText style={{ fontSize: typography.size.xl, fontWeight: typography.weight.extrabold, color: isMonarch ? gold : onArt.text, textAlign: 'center' }}>
        {isMonarch ? 'You are the monarch' : otherIsMonarch ? 'Your opponent rules' : 'No one rules yet'}
      </ThemedText>
      <ThemedText style={{ fontSize: typography.size.sm, color: alpha(onArt.text, 0.55), textAlign: 'center' }}>
        {isMonarch ? 'Draw a card at the beginning of your end step' : 'Tap to take the crown'}
      </ThemedText>

      <View
        style={{
          marginTop: spacing['1'],
          paddingHorizontal: spacing['4'],
          paddingVertical: spacing['2'],
          borderRadius: radius.full,
          borderWidth: size.hairline,
          borderColor: isMonarch ? alpha(onArt.text, 0.25) : gold,
          backgroundColor: isMonarch ? 'transparent' : alpha(gold, 0.15),
        }}
      >
        <ThemedText style={{ fontSize: typography.size.xs, fontWeight: typography.weight.extrabold, letterSpacing: 2, color: isMonarch ? alpha(onArt.text, 0.7) : gold }}>
          {isMonarch ? 'RELEASE' : 'CLAIM'}
        </ThemedText>
      </View>
    </Pressable>
  );
}
