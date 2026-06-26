import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { useTheme } from '../hooks/useTheme';
import { PanelBackground, PlayerState } from '../types/lifeTracker';
import { DeltaOverlay } from './DeltaOverlay';
import { LifeCounter } from './LifeCounter';
import { ThemedText } from './ThemedText';

interface Props {
  player: PlayerState;
  onDelta: (delta: number) => void;
  onNameChange: (name: string) => void;
  onBackgroundLongPress: () => void;
  isCritical: boolean;
  isDead: boolean;
}

function PanelBg({ bg }: { bg: PanelBackground }) {
  if (bg.type === 'color') {
    return <View style={[StyleSheet.absoluteFillObject, { backgroundColor: bg.value }]} />;
  }
  if (bg.type === 'gradient') {
    return (
      <LinearGradient
        colors={bg.colors}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFillObject}
      />
    );
  }
  return (
    <Image
      source={{ uri: bg.uri }}
      style={StyleSheet.absoluteFillObject}
      contentFit="cover"
    />
  );
}

export function LifePanel({ player, onDelta, onNameChange, onBackgroundLongPress, isCritical, isDead }: Props) {
  const { colors, typography } = useTheme();
  const [pendingDelta, setPendingDelta] = useState<number | null>(null);
  const [editingName, setEditingName] = useState(false);
  const [nameInput, setNameInput] = useState(player.name);

  const criticalOpacity = useSharedValue(1);

  if (isCritical && !isDead) {
    criticalOpacity.value = withRepeat(
      withSequence(withTiming(0.3, { duration: 400 }), withTiming(1, { duration: 400 })),
      -1,
      true
    );
  } else {
    criticalOpacity.value = withTiming(1, { duration: 200 });
  }

  const criticalBorderStyle = useAnimatedStyle(() => ({
    opacity: criticalOpacity.value,
  }));

  const handleDelta = (delta: number) => {
    onDelta(delta);
    setPendingDelta(prev => (prev ?? 0) + delta);
    setTimeout(() => setPendingDelta(null), 1600);
  };

  return (
    <Pressable style={styles.container} onLongPress={onBackgroundLongPress} delayLongPress={600}>
      {/* Sfondo */}
      <PanelBg bg={player.background} />

      {/* Overlay scuro per leggibilità */}
      <View style={[StyleSheet.absoluteFillObject, { backgroundColor: 'rgba(0,0,0,0.45)' }]} />

      {/* Bordo critico pulsante */}
      {isCritical && !isDead && (
        <Animated.View
          style={[
            StyleSheet.absoluteFillObject,
            { borderWidth: 3, borderColor: '#E74C3C', borderRadius: 0 },
            criticalBorderStyle,
          ]}
          pointerEvents="none"
        />
      )}

      {/* Tap zones sopra tutto */}
      <LifeCounter onDelta={handleDelta} disabled={isDead} />

      {/* Delta overlay */}
      <DeltaOverlay delta={pendingDelta} />

      {/* Vita al centro */}
      <View style={styles.lifeContainer} pointerEvents="none">
        <ThemedText style={[styles.lifeText, { color: isDead ? '#E74C3C' : '#FAFAFA' }]}>
          {player.life}
        </ThemedText>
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
    ...StyleSheet.absoluteFillObject,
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
  nameRow: {
    position: 'absolute',
    bottom: 20,
    left: 0,
    right: 0,
    alignItems: 'center',
  },
});
