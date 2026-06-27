import { Pressable, ActivityIndicator, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import type { ReactNode } from 'react';
import Animated, { useSharedValue, useAnimatedStyle, withSpring } from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '../hooks/useTheme';
import { ThemedText } from './ThemedText';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger';

type Props = Omit<PressableProps, 'style' | 'children'> & {
  variant?: Variant;
  label?: string;
  loading?: boolean;
  style?: StyleProp<ViewStyle>;
  children?: ReactNode;
};

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export function ThemedPressable({
  style,
  variant = 'primary',
  label,
  loading = false,
  disabled,
  children,
  onPressIn,
  onPressOut,
  ...props
}: Props) {
  const { colors, spacing, radius } = useTheme();
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const isDisabled = disabled || loading;

  const variantStyle: ViewStyle = (() => {
    switch (variant) {
      case 'secondary':
        return { backgroundColor: 'transparent', borderWidth: 1.5, borderColor: colors.primary };
      case 'ghost':
        return { backgroundColor: 'transparent' };
      case 'danger':
        return { backgroundColor: colors.danger };
      default:
        return { backgroundColor: 'transparent', overflow: 'hidden' };
    }
  })();

  const textColor = (() => {
    switch (variant) {
      case 'secondary': return colors.primary;
      case 'ghost': return colors.text;
      default: return colors.primaryText;
    }
  })();

  return (
    <AnimatedPressable
      style={[
        {
          paddingVertical: spacing['3'],
          paddingHorizontal: spacing['6'],
          borderRadius: radius.lg,
          alignItems: 'center' as const,
          justifyContent: 'center' as const,
          opacity: isDisabled ? 0.5 : 1,
          ...variantStyle,
        },
        animatedStyle,
        style,
      ]}
      disabled={isDisabled}
      onPressIn={(e) => {
        scale.value = withSpring(0.96, { damping: 15, stiffness: 300 });
        onPressIn?.(e);
      }}
      onPressOut={(e) => {
        scale.value = withSpring(1, { damping: 15, stiffness: 300 });
        onPressOut?.(e);
      }}
      {...props}
    >
      {variant === 'primary' && (
        <LinearGradient
          colors={[colors.primaryHover, colors.primary]}
          start={{ x: 0, y: 0 }}
          end={{ x: 0, y: 1 }}
          style={{ position: 'absolute', inset: 0 } as any}
        />
      )}
      {loading ? (
        <ActivityIndicator color={textColor} />
      ) : label != null ? (
        <ThemedText style={{ color: textColor, fontWeight: '700', fontSize: 15, letterSpacing: 0.2 }}>
          {label}
        </ThemedText>
      ) : (
        children
      )}
    </AnimatedPressable>
  );
}
