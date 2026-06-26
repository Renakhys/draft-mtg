import { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, View } from 'react-native';
import Animated, {
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../hooks/useTheme';
import { toast, type ToastType } from '../lib/toast';
import { ThemedText } from './ThemedText';

const SPRING = { damping: 45, stiffness: 320 } as const;
const HIDDEN_Y = -120;
const AUTO_DISMISS_MS = 3500;

interface Entry {
  id: number;
  message: string;
  type: ToastType;
}

function iconFor(type: ToastType) {
  if (type === 'error') return '✕';
  if (type === 'success') return '✓';
  return 'ℹ';
}

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const { colors, spacing, radius, shadow } = useTheme();
  const insets = useSafeAreaInsets();
  const [entry, setEntry] = useState<Entry | null>(null);
  const translateY = useSharedValue(HIDDEN_Y);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const dismiss = useCallback(() => {
    if (timer.current) clearTimeout(timer.current);
    translateY.value = withTiming(HIDDEN_Y, { duration: 220 }, (done) => {
      if (done) runOnJS(setEntry)(null);
    });
  }, []);

  const show = useCallback(
    (message: string, type: ToastType) => {
      if (timer.current) clearTimeout(timer.current);
      translateY.value = HIDDEN_Y;
      setEntry({ id: Date.now(), message, type });
      translateY.value = withSpring(0, SPRING);
      timer.current = setTimeout(dismiss, AUTO_DISMISS_MS);
    },
    [dismiss],
  );

  useEffect(() => {
    toast._register(show);
    return () => toast._register(() => {});
  }, [show]);

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.value }],
  }));

  const accentColor = (t: ToastType) => {
    if (t === 'error') return colors.danger;
    if (t === 'success') return colors.success;
    return colors.primary;
  };

  return (
    <>
      {children}
      {entry != null && (
        <Animated.View
          style={[
            {
              position: 'absolute',
              top: insets.top + spacing['2'],
              left: spacing['4'],
              right: spacing['4'],
              zIndex: 9999,
            },
            animStyle,
          ]}
          pointerEvents="box-none"
        >
          <Pressable onPress={dismiss} style={({ pressed }) => ({ opacity: pressed ? 0.9 : 1 })}>
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                backgroundColor: colors.surface,
                borderRadius: radius.xl,
                borderWidth: 1,
                borderColor: accentColor(entry.type) + '50',
                overflow: 'hidden',
                ...shadow.md,
              }}
            >
              {/* Barra colorata sinistra */}
              <View style={{ width: 4, alignSelf: 'stretch', backgroundColor: accentColor(entry.type) }} />

              {/* Icona */}
              <View
                style={{
                  width: 30,
                  height: 30,
                  borderRadius: 15,
                  backgroundColor: accentColor(entry.type) + '18',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginLeft: spacing['3'],
                  flexShrink: 0,
                }}
              >
                <ThemedText
                  style={{ fontSize: 12, fontWeight: '800', color: accentColor(entry.type), lineHeight: 15 }}
                >
                  {iconFor(entry.type)}
                </ThemedText>
              </View>

              {/* Messaggio */}
              <ThemedText
                numberOfLines={2}
                style={{
                  flex: 1,
                  fontSize: 13,
                  fontWeight: '500',
                  lineHeight: 18,
                  paddingVertical: spacing['3'],
                  paddingHorizontal: spacing['3'],
                }}
              >
                {entry.message}
              </ThemedText>
            </View>
          </Pressable>
        </Animated.View>
      )}
    </>
  );
}
