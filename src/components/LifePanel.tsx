import * as Haptics from 'expo-haptics';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useRef, useState } from 'react';
import { Dimensions, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { useTheme } from '../hooks/useTheme';
import { CounterField, PanelBackground, PlayerState } from '../types/lifeTracker';
import { DeltaOverlay } from './DeltaOverlay';
import { ThemedText } from './ThemedText';

const SCREEN_W = Dimensions.get('window').width;

type SecondaryField = Extract<CounterField, 'poison' | 'energy' | 'experience'>;

const SECONDARY_COUNTERS: ReadonlyArray<{
  field: SecondaryField;
  label: string;
  icon: string;
  alertAt?: number;
}> = [
  { field: 'poison', label: 'Veleno', icon: '☠', alertAt: 10 },
  { field: 'energy', label: 'Energia', icon: '⚡' },
  { field: 'experience', label: 'Esperienza', icon: '✦' },
];

interface Props {
  player: PlayerState;
  onDelta: (delta: number) => void;
  onCounterDelta: (field: CounterField, delta: number) => void;
  onBackgroundLongPress: () => void;
  isCritical: boolean;
  isDead: boolean;
  showCounterOverlay: boolean;
}

function PanelBg({ bg }: { bg: PanelBackground }) {
  if (bg.type === 'color') {
    return <View style={[StyleSheet.absoluteFill, { backgroundColor: bg.value }]} />;
  }
  if (bg.type === 'gradient') {
    return (
      <LinearGradient
        colors={bg.colors}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
    );
  }
  return (
    <Image
      source={{ uri: bg.uri }}
      style={StyleSheet.absoluteFill}
      contentFit="cover"
    />
  );
}

export function LifePanel({
  player,
  onDelta,
  onCounterDelta,
  onBackgroundLongPress,
  isCritical,
  isDead,
  showCounterOverlay,
}: Props) {
  const { typography } = useTheme();
  const [pendingDelta, setPendingDelta] = useState<number | null>(null);
  const [counterPage, setCounterPage] = useState(0);

  // Reset carousel al primo contatore ad ogni apertura
  useEffect(() => {
    if (showCounterOverlay) setCounterPage(0);
  }, [showCounterOverlay]);

  // ── Bordo critico pulsante ────────────────────────────────────────────────
  const criticalOpacity = useSharedValue(0);
  useEffect(() => {
    if (isCritical && !isDead) {
      criticalOpacity.value = withRepeat(
        withSequence(withTiming(1, { duration: 350 }), withTiming(0.2, { duration: 350 })),
        -1,
        true
      );
    } else {
      criticalOpacity.value = withTiming(0, { duration: 200 });
    }
  }, [isCritical, isDead]);

  const criticalBorderStyle = useAnimatedStyle(() => ({
    opacity: criticalOpacity.value,
  }));

  // ── Thanos snap: dissolve quando isDead diventa true ─────────────────────
  const snapOpacity = useSharedValue(1);
  const flashOpacity = useSharedValue(0);
  const prevDead = useRef(false);

  useEffect(() => {
    if (isDead && !prevDead.current) {
      prevDead.current = true;
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      flashOpacity.value = withSequence(
        withTiming(0.85, { duration: 80 }),
        withTiming(0.5, { duration: 120 }),
        withTiming(0.75, { duration: 80 }),
        withTiming(0, { duration: 600 })
      );
      snapOpacity.value = withSequence(
        withTiming(1, { duration: 300 }),
        withTiming(0.15, { duration: 900 })
      );
    }
    if (!isDead) {
      prevDead.current = false;
      snapOpacity.value = withTiming(1, { duration: 200 });
      flashOpacity.value = 0;
    }
  }, [isDead]);

  const snapStyle = useAnimatedStyle(() => ({ opacity: snapOpacity.value }));
  const flashStyle = useAnimatedStyle(() => ({
    opacity: flashOpacity.value,
    backgroundColor: '#E74C3C',
  }));

  // ── Delta accumulation ────────────────────────────────────────────────────
  const deltaTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const repeatRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const accDelta = useRef(0);

  const handleDelta = (delta: number) => {
    onDelta(delta);
    accDelta.current += delta;
    setPendingDelta(accDelta.current);
    if (deltaTimer.current) clearTimeout(deltaTimer.current);
    deltaTimer.current = setTimeout(() => {
      setPendingDelta(null);
      accDelta.current = 0;
    }, 1600);
  };

  const startRepeat = (delta: number) => {
    handleDelta(delta);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    repeatRef.current = setInterval(() => {
      handleDelta(delta);
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }, 120);
  };

  const stopRepeat = () => {
    if (repeatRef.current) { clearInterval(repeatRef.current); repeatRef.current = null; }
  };

  return (
    <Pressable style={styles.container} onLongPress={onBackgroundLongPress} delayLongPress={600}>

      {/* 1. Sfondo */}
      <Animated.View style={[StyleSheet.absoluteFill, snapStyle]}>
        <PanelBg bg={player.background} />
      </Animated.View>

      {/* 2. Overlay scuro */}
      <View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(0,0,0,0.45)' }]} />

      {/* 3. Tap zones vita — disabilitate quando il carousel è visibile */}
      <View
        style={[StyleSheet.absoluteFill, { flexDirection: 'column' }]}
        pointerEvents={showCounterOverlay ? 'none' : 'box-none'}
      >
        <Pressable
          style={({ pressed }) => [styles.zone, pressed && { backgroundColor: 'rgba(255,255,255,0.06)' }]}
          onPress={() => { handleDelta(1); Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); }}
          onLongPress={() => startRepeat(5)}
          onPressOut={stopRepeat}
          delayLongPress={300}
        />
        <Pressable
          style={({ pressed }) => [styles.zone, pressed && { backgroundColor: 'rgba(255,255,255,0.06)' }]}
          onPress={() => { handleDelta(-1); Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); }}
          onLongPress={() => startRepeat(-5)}
          onPressOut={stopRepeat}
          delayLongPress={300}
        />
      </View>

      {/* 4. Frecce hint — nascoste quando il carousel è aperto */}
      {!showCounterOverlay && (
        <View style={[StyleSheet.absoluteFill, { flexDirection: 'column' }]} pointerEvents="none">
          <View style={styles.zone}>
            <ThemedText style={styles.zoneHint}>▲</ThemedText>
          </View>
          <View style={styles.zone}>
            <ThemedText style={styles.zoneHint}>▼</ThemedText>
          </View>
        </View>
      )}

      {/* 5. Vita al centro — nascosta quando il carousel è aperto */}
      {!showCounterOverlay && (
        <View style={styles.lifeContainer} pointerEvents="none">
          <Text style={[styles.lifeText, { color: isDead ? '#E74C3C' : '#FAFAFA' }]}>
            {player.life}
          </Text>
        </View>
      )}

      {/* 6. Skull */}
      {isDead && !showCounterOverlay && (
        <View style={styles.skullContainer} pointerEvents="none">
          <ThemedText style={{ fontSize: 32 }}>💀</ThemedText>
        </View>
      )}

      {/* 7. Carousel contatori secondari — visibile quando il menu è aperto */}
      {showCounterOverlay && (
        <View style={[StyleSheet.absoluteFill, styles.counterOverlay]}>
          <ScrollView
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            style={styles.counterScroll}
            onMomentumScrollEnd={(e) => {
              const page = Math.round(e.nativeEvent.contentOffset.x / SCREEN_W);
              setCounterPage(page);
            }}
          >
            {SECONDARY_COUNTERS.map(({ field, label, icon, alertAt }) => {
              const value = player[field] as number;
              const isAlert = alertAt !== undefined && value >= alertAt;
              return (
                <View key={field} style={[styles.counterPage, { width: SCREEN_W }]}>
                  <Text style={[styles.counterIcon, { color: isAlert ? '#E74C3C' : '#FFFFFF88' }]}>
                    {icon}
                  </Text>
                  <Text style={[styles.counterLabel, { color: isAlert ? '#E74C3CCC' : '#FFFFFF55' }]}>
                    {label}
                  </Text>
                  <Text style={[styles.counterValue, { color: isAlert ? '#E74C3C' : '#FAFAFA' }]}>
                    {value}
                  </Text>
                  {isAlert && (
                    <Text style={styles.counterAlertText}>⚠ limite: {alertAt}</Text>
                  )}
                  <View style={styles.counterBtns}>
                    <Pressable
                      onPress={() => { onCounterDelta(field, -1); Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); }}
                      style={({ pressed }) => [styles.counterBtn, { opacity: pressed ? 0.5 : 1 }]}
                    >
                      <Text style={styles.counterBtnText}>−</Text>
                    </Pressable>
                    <Pressable
                      onPress={() => { onCounterDelta(field, 1); Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); }}
                      style={({ pressed }) => [styles.counterBtn, { opacity: pressed ? 0.5 : 1 }]}
                    >
                      <Text style={styles.counterBtnText}>+</Text>
                    </Pressable>
                  </View>
                </View>
              );
            })}
          </ScrollView>

          {/* Indicatore di pagina */}
          <View style={styles.counterDots}>
            {SECONDARY_COUNTERS.map((_, i) => (
              <View
                key={i}
                style={[styles.counterDot, counterPage === i && styles.counterDotActive]}
              />
            ))}
          </View>
        </View>
      )}

      {/* 8. Nome — sempre visibile, anche con il carousel aperto */}
      <View style={styles.nameRow} pointerEvents="none">
        <ThemedText
          numberOfLines={1}
          style={{
            color: '#FAFAFACC',
            fontSize: typography.size.md,
            fontWeight: typography.weight.semibold,
            textShadowColor: 'rgba(0,0,0,0.8)',
            textShadowOffset: { width: 0, height: 1 },
            textShadowRadius: 4,
          }}
        >
          {player.name}
        </ThemedText>
      </View>

      {/* 9. Delta overlay */}
      <DeltaOverlay delta={pendingDelta} />

      {/* 10. Effetti visivi — ultimi nel DOM, sopra tutto */}
      <Animated.View
        style={[StyleSheet.absoluteFill, { borderWidth: 3, borderColor: '#E74C3C' }, criticalBorderStyle]}
        pointerEvents="none"
      />
      <Animated.View style={[StyleSheet.absoluteFill, flashStyle]} pointerEvents="none" />

    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  zone: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  zoneHint: {
    fontSize: 18,
    opacity: 0.3,
    color: '#FFFFFF',
  },
  lifeContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  lifeText: {
    fontSize: 96,
    fontWeight: '900',
    textShadowColor: 'rgba(0,0,0,0.9)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 12,
    letterSpacing: -2,
  },
  skullContainer: {
    position: 'absolute',
    top: 16,
    right: 16,
  },
  nameRow: {
    position: 'absolute',
    bottom: 10,
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  // ── Counter overlay ────────────────────────────────────────────────────────
  counterOverlay: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(10,10,15,0.82)',
  },
  counterScroll: {
    flexGrow: 0,
  },
  counterPage: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 20,
    gap: 6,
  },
  counterIcon: {
    fontSize: 36,
  },
  counterLabel: {
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 2,
    textTransform: 'uppercase',
  },
  counterValue: {
    fontSize: 80,
    fontWeight: '900',
    lineHeight: 88,
  },
  counterAlertText: {
    fontSize: 11,
    color: '#E74C3C',
  },
  counterBtns: {
    flexDirection: 'row',
    gap: 24,
    marginTop: 16,
  },
  counterBtn: {
    width: 64,
    height: 64,
    borderRadius: 32,
    borderWidth: 1.5,
    borderColor: '#FFFFFF30',
    backgroundColor: '#FFFFFF12',
    alignItems: 'center',
    justifyContent: 'center',
  },
  counterBtnText: {
    fontSize: 32,
    fontWeight: '300',
    color: '#FFFFFF',
    lineHeight: 40,
  },
  counterDots: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 16,
  },
  counterDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#FFFFFF30',
  },
  counterDotActive: {
    width: 20,
    backgroundColor: '#FFFFFFCC',
  },
});
