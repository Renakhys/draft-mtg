import * as Haptics from 'expo-haptics';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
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
import { LifeCounter } from './LifeCounter';
import { SecondaryCounters } from './SecondaryCounters';
import { ThemedText } from './ThemedText';

interface Props {
  player: PlayerState;
  onDelta: (delta: number) => void;
  onCounterDelta: (field: CounterField, delta: number) => void;
  onNameChange: (name: string) => void;
  onBackgroundLongPress: () => void;
  isCritical: boolean;
  isDead: boolean;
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
  onNameChange,
  onBackgroundLongPress,
  isCritical,
  isDead,
}: Props) {
  const { colors, typography } = useTheme();
  const [pendingDelta, setPendingDelta] = useState<number | null>(null);
  const [editingName, setEditingName] = useState(false);
  const [nameInput, setNameInput] = useState(player.name);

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
      // Flash rosso → dissolvenza del contenuto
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

  return (
    <Pressable style={styles.container} onLongPress={onBackgroundLongPress} delayLongPress={600}>
      {/* Sfondo */}
      <Animated.View style={[StyleSheet.absoluteFill, snapStyle]}>
        <PanelBg bg={player.background} />
      </Animated.View>

      {/* Overlay scuro per leggibilità */}
      <View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(0,0,0,0.45)' }]} />

      {/* Flash rosso morte */}
      <Animated.View style={[StyleSheet.absoluteFill, flashStyle]} pointerEvents="none" />

      {/* Bordo critico pulsante */}
      <Animated.View
        style={[
          StyleSheet.absoluteFill,
          { borderWidth: 3, borderColor: '#E74C3C' },
          criticalBorderStyle,
        ]}
        pointerEvents="none"
      />

      {/* Tap zones */}
      <LifeCounter onDelta={handleDelta} disabled={isDead} />

      {/* Delta overlay */}
      <DeltaOverlay delta={pendingDelta} />

      {/* Vita al centro */}
      <View style={styles.lifeContainer} pointerEvents="none">
        <ThemedText style={[styles.lifeText, { color: isDead ? '#E74C3C' : '#FAFAFA' }]}>
          {player.life}
        </ThemedText>
      </View>

      {/* Skull se morto */}
      {isDead && (
        <View style={styles.skullContainer} pointerEvents="none">
          <ThemedText style={{ fontSize: 32 }}>💀</ThemedText>
        </View>
      )}

      {/* Contatori secondari sopra il nome */}
      <View style={styles.countersRow} pointerEvents="box-none">
        <SecondaryCounters player={player} onDelta={onCounterDelta} />
      </View>

      {/* Nome in basso */}
      <View style={styles.nameRow} pointerEvents="box-none">
        {editingName ? (
          <TextInput
            value={nameInput}
            onChangeText={setNameInput}
            onBlur={() => {
              onNameChange(nameInput.trim() || player.name);
              setEditingName(false);
            }}
            autoFocus
            style={{
              color: '#FAFAFA',
              fontSize: typography.size.md,
              fontWeight: typography.weight.semibold,
              borderBottomWidth: 1,
              borderBottomColor: colors.accent,
              minWidth: 80,
              textAlign: 'center',
            }}
          />
        ) : (
          <Pressable onPress={() => { setNameInput(player.name); setEditingName(true); }}>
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
          </Pressable>
        )}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    overflow: 'hidden',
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
  countersRow: {
    position: 'absolute',
    bottom: 44,
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  nameRow: {
    position: 'absolute',
    bottom: 10,
    left: 0,
    right: 0,
    alignItems: 'center',
  },
});
