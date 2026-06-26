import * as Haptics from 'expo-haptics';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Dimensions,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { useTheme } from '../hooks/useTheme';
import {
  CounterField,
  ManaField,
  PanelBackground,
  PlayerState,
  SecondaryCounterField,
} from '../types/lifeTracker';
import { DeltaOverlay } from './DeltaOverlay';
import { ThemedText } from './ThemedText';

const SCREEN_W = Dimensions.get('window').width;

// ── Mana pool ─────────────────────────────────────────────────────────────────
const MANA_SLOTS: ReadonlyArray<{
  field: ManaField;
  label: string;
  bg: string;
  textColor: string;
}> = [
  { field: 'manaW', label: 'W', bg: '#F0EBD4', textColor: '#1A1200' },
  { field: 'manaU', label: 'U', bg: '#0E68AB', textColor: '#FFF' },
  { field: 'manaB', label: 'B', bg: '#2C2236', textColor: '#FFF' },
  { field: 'manaR', label: 'R', bg: '#C0392B', textColor: '#FFF' },
  { field: 'manaG', label: 'G', bg: '#00733E', textColor: '#FFF' },
  { field: 'manaC', label: 'C', bg: '#7B7A78', textColor: '#FFF' },
];

// ── Secondary counters ────────────────────────────────────────────────────────
const ALL_SECONDARY: ReadonlyArray<{
  field: SecondaryCounterField;
  label: string;
  icon: string;
  alertAt?: number;
}> = [
  { field: 'poison', label: 'Poison', icon: '☠', alertAt: 10 },
  { field: 'energy', label: 'Energy', icon: '⚡' },
  { field: 'experience', label: 'Experience', icon: '✦' },
  { field: 'rad', label: 'Rad counters', icon: '☢', alertAt: 10 },
];

// ── Types ─────────────────────────────────────────────────────────────────────
type CarouselPage =
  | { kind: 'mana' }
  | { kind: 'counter'; meta: typeof ALL_SECONDARY[number] }
  | { kind: 'settings' };

interface Props {
  player: PlayerState;
  onDelta: (delta: number) => void;
  onCounterDelta: (field: CounterField, delta: number) => void;
  onBackgroundLongPress: () => void;
  isCritical: boolean;
  isDead: boolean;
  showCounterOverlay: boolean;
  enabledCounters: Set<SecondaryCounterField>;
  onToggleCounter: (field: SecondaryCounterField) => void;
}

// ── PanelBg ───────────────────────────────────────────────────────────────────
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
    <Image source={{ uri: bg.uri }} style={StyleSheet.absoluteFill} contentFit="cover" />
  );
}

// ── Mana page ─────────────────────────────────────────────────────────────────
function ManaPage({
  player,
  onCounterDelta,
}: {
  player: PlayerState;
  onCounterDelta: (field: CounterField, delta: number) => void;
}) {
  const CELL_W = (SCREEN_W - 48) / 3;
  return (
    <View style={manaStyles.page}>
      <Text style={manaStyles.title}>MANA POOL</Text>
      <View style={manaStyles.grid}>
        {MANA_SLOTS.map(({ field, label, bg, textColor }) => {
          const value = player[field];
          return (
            <View key={field} style={[manaStyles.cell, { width: CELL_W }]}>
              <View style={[manaStyles.symbol, { backgroundColor: bg }]}>
                <Text style={[manaStyles.symbolText, { color: textColor }]}>{label}</Text>
              </View>
              <Text style={manaStyles.value}>{value}</Text>
              <View style={manaStyles.btns}>
                <Pressable
                  onPress={() => { onCounterDelta(field, -1); Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); }}
                  style={({ pressed }) => [manaStyles.btn, { opacity: pressed ? 0.4 : 1 }]}
                >
                  <Text style={manaStyles.btnText}>−</Text>
                </Pressable>
                <Pressable
                  onPress={() => { onCounterDelta(field, 1); Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); }}
                  style={({ pressed }) => [manaStyles.btn, { opacity: pressed ? 0.4 : 1 }]}
                >
                  <Text style={manaStyles.btnText}>+</Text>
                </Pressable>
              </View>
            </View>
          );
        })}
      </View>
    </View>
  );
}

const manaStyles = StyleSheet.create({
  page: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    paddingVertical: 16,
  },
  title: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 2,
    color: '#FFFFFF55',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 10,
    paddingHorizontal: 12,
  },
  cell: {
    alignItems: 'center',
    gap: 4,
  },
  symbol: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  symbolText: {
    fontSize: 16,
    fontWeight: '900',
  },
  value: {
    fontSize: 22,
    fontWeight: '800',
    color: '#FAFAFA',
  },
  btns: {
    flexDirection: 'row',
    gap: 6,
  },
  btn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: '#FFFFFF30',
    backgroundColor: '#FFFFFF10',
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnText: {
    fontSize: 18,
    fontWeight: '300',
    color: '#FFFFFF',
    lineHeight: 22,
  },
});

// ── Counter page (secondary) ──────────────────────────────────────────────────
function CounterPage({
  meta,
  player,
  onCounterDelta,
}: {
  meta: typeof ALL_SECONDARY[number];
  player: PlayerState;
  onCounterDelta: (field: CounterField, delta: number) => void;
}) {
  const value = player[meta.field];
  const isAlert = meta.alertAt !== undefined && value >= meta.alertAt;
  return (
    <View style={ctrStyles.page}>
      <Text style={[ctrStyles.icon, { color: isAlert ? '#E74C3C' : '#FFFFFF88' }]}>
        {meta.icon}
      </Text>
      <Text style={[ctrStyles.label, { color: isAlert ? '#E74C3CCC' : '#FFFFFF55' }]}>
        {meta.label.toUpperCase()}
      </Text>
      <Text style={[ctrStyles.value, { color: isAlert ? '#E74C3C' : '#FAFAFA' }]}>
        {value}
      </Text>
      {isAlert && (
        <Text style={{ color: '#E74C3C', fontSize: 11 }}>⚠ limite: {meta.alertAt}</Text>
      )}
      <View style={ctrStyles.btns}>
        <Pressable
          onPress={() => { onCounterDelta(meta.field, -1); Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); }}
          style={({ pressed }) => [ctrStyles.btn, { opacity: pressed ? 0.4 : 1 }]}
        >
          <Text style={ctrStyles.btnText}>−</Text>
        </Pressable>
        <Pressable
          onPress={() => { onCounterDelta(meta.field, 1); Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); }}
          style={({ pressed }) => [ctrStyles.btn, { opacity: pressed ? 0.4 : 1 }]}
        >
          <Text style={ctrStyles.btnText}>+</Text>
        </Pressable>
      </View>
    </View>
  );
}

const ctrStyles = StyleSheet.create({
  page: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 20,
  },
  icon: { fontSize: 36 },
  label: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 2,
  },
  value: {
    fontSize: 80,
    fontWeight: '900',
    lineHeight: 88,
  },
  btns: {
    flexDirection: 'row',
    gap: 24,
    marginTop: 12,
  },
  btn: {
    width: 64,
    height: 64,
    borderRadius: 32,
    borderWidth: 1.5,
    borderColor: '#FFFFFF30',
    backgroundColor: '#FFFFFF12',
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnText: {
    fontSize: 32,
    fontWeight: '300',
    color: '#FFFFFF',
    lineHeight: 40,
  },
});

// ── Settings page ─────────────────────────────────────────────────────────────
function SettingsPage({
  enabledCounters,
  onToggle,
}: {
  enabledCounters: Set<SecondaryCounterField>;
  onToggle: (field: SecondaryCounterField) => void;
}) {
  return (
    <View style={setStyles.page}>
      <Text style={setStyles.title}>CONTATORI AGGIUNTIVI</Text>
      <View style={setStyles.list}>
        {ALL_SECONDARY.map(({ field, label, icon }) => {
          const on = enabledCounters.has(field);
          return (
            <Pressable
              key={field}
              onPress={() => { onToggle(field); Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); }}
              style={({ pressed }) => [
                setStyles.row,
                on && setStyles.rowOn,
                { opacity: pressed ? 0.6 : 1 },
              ]}
            >
              <Text style={setStyles.rowIcon}>{icon}</Text>
              <Text style={[setStyles.rowLabel, { color: on ? '#FAFAFA' : '#FFFFFF88' }]}>
                {label}
              </Text>
              <View style={[setStyles.pill, on && setStyles.pillOn]}>
                <Text style={[setStyles.pillText, { color: on ? '#0A0A0F' : '#FFFFFF55' }]}>
                  {on ? 'ON' : 'OFF'}
                </Text>
              </View>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const setStyles = StyleSheet.create({
  page: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 14,
    paddingVertical: 16,
    paddingHorizontal: 24,
  },
  title: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 2,
    color: '#FFFFFF55',
  },
  list: {
    width: '100%',
    gap: 8,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#FFFFFF20',
    backgroundColor: '#FFFFFF08',
    gap: 10,
  },
  rowOn: {
    borderColor: '#FFFFFF44',
    backgroundColor: '#FFFFFF18',
  },
  rowIcon: {
    fontSize: 18,
    width: 26,
    textAlign: 'center',
  },
  rowLabel: {
    flex: 1,
    fontSize: 14,
    fontWeight: '500',
  },
  pill: {
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 10,
    backgroundColor: '#FFFFFF20',
  },
  pillOn: {
    backgroundColor: '#FAFAFA',
  },
  pillText: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1,
  },
});

// ── Main LifePanel ────────────────────────────────────────────────────────────
export function LifePanel({
  player,
  onDelta,
  onCounterDelta,
  onBackgroundLongPress,
  isCritical,
  isDead,
  showCounterOverlay,
  enabledCounters,
  onToggleCounter,
}: Props) {
  const { typography } = useTheme();
  const [pendingDelta, setPendingDelta] = useState<number | null>(null);
  const [counterPage, setCounterPage] = useState(0);
  const scrollRef = useRef<ScrollView>(null);

  // Carousel pages
  const carouselPages = useMemo<CarouselPage[]>(() => [
    { kind: 'mana' },
    ...ALL_SECONDARY
      .filter(c => enabledCounters.has(c.field))
      .map(c => ({ kind: 'counter' as const, meta: c })),
    { kind: 'settings' },
  ], [enabledCounters]);

  // Reset to page 0 when overlay opens
  useEffect(() => {
    if (showCounterOverlay) {
      setCounterPage(0);
      scrollRef.current?.scrollTo({ x: 0, animated: false });
    }
  }, [showCounterOverlay]);

  // When counter is toggled (pages change), jump to settings page
  useEffect(() => {
    if (!showCounterOverlay) return;
    const settingsIdx = carouselPages.length - 1;
    setCounterPage(settingsIdx);
    scrollRef.current?.scrollTo({ x: settingsIdx * SCREEN_W, animated: false });
  }, [carouselPages.length]);

  // ── Critical border ───────────────────────────────────────────────────────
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

  const criticalBorderStyle = useAnimatedStyle(() => ({ opacity: criticalOpacity.value }));

  // ── Snap animation on death ───────────────────────────────────────────────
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

  const safeCounterPage = Math.min(counterPage, carouselPages.length - 1);

  return (
    <Pressable style={styles.container} onLongPress={onBackgroundLongPress} delayLongPress={600}>

      {/* 1. Sfondo */}
      <Animated.View style={[StyleSheet.absoluteFill, snapStyle]}>
        <PanelBg bg={player.background} />
      </Animated.View>

      {/* 2. Overlay scuro */}
      <View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(0,0,0,0.45)' }]} />

      {/* 3. Tap zones vita — disabilitate col carousel */}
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

      {/* 4. Frecce hint */}
      {!showCounterOverlay && (
        <View style={[StyleSheet.absoluteFill, { flexDirection: 'column' }]} pointerEvents="none">
          <View style={styles.zone}><ThemedText style={styles.zoneHint}>▲</ThemedText></View>
          <View style={styles.zone}><ThemedText style={styles.zoneHint}>▼</ThemedText></View>
        </View>
      )}

      {/* 5. Vita */}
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

      {/* 7. Carousel contatori */}
      {showCounterOverlay && (
        <View style={[StyleSheet.absoluteFill, styles.overlayContainer]}>
          <ScrollView
            ref={scrollRef}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            style={styles.scroll}          // width: SCREEN_W — fondamentale per pagingEnabled
            scrollEventThrottle={16}
            onMomentumScrollEnd={(e) => {
              const page = Math.round(e.nativeEvent.contentOffset.x / SCREEN_W);
              setCounterPage(page);
            }}
          >
            {carouselPages.map((page, idx) => (
              <View key={idx} style={styles.page}>
                {page.kind === 'mana' && (
                  <ManaPage player={player} onCounterDelta={onCounterDelta} />
                )}
                {page.kind === 'counter' && (
                  <CounterPage meta={page.meta} player={player} onCounterDelta={onCounterDelta} />
                )}
                {page.kind === 'settings' && (
                  <SettingsPage enabledCounters={enabledCounters} onToggle={onToggleCounter} />
                )}
              </View>
            ))}
          </ScrollView>

          {/* Dots */}
          <View style={styles.dots}>
            {carouselPages.map((page, i) => (
              <View
                key={i}
                style={[
                  styles.dot,
                  i === safeCounterPage && styles.dotActive,
                  page.kind === 'settings' && styles.dotSettings,
                  i === safeCounterPage && page.kind === 'settings' && styles.dotSettingsActive,
                ]}
              />
            ))}
          </View>
        </View>
      )}

      {/* 8. Nome — sempre visibile */}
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

      {/* 10. Effetti visivi */}
      <Animated.View
        style={[StyleSheet.absoluteFill, { borderWidth: 3, borderColor: '#E74C3C' }, criticalBorderStyle]}
        pointerEvents="none"
      />
      <Animated.View style={[StyleSheet.absoluteFill, flashStyle]} pointerEvents="none" />

    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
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
    top: 0, left: 0, right: 0, bottom: 0,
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
  // Carousel overlay
  overlayContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(10,10,15,0.82)',
  },
  // width ESPLICITA: senza questa pagingEnabled non sa dove fare snap
  scroll: {
    width: SCREEN_W,
    flexGrow: 0,
  },
  page: {
    width: SCREEN_W,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dots: {
    flexDirection: 'row',
    gap: 7,
    marginTop: 14,
    alignItems: 'center',
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#FFFFFF30',
  },
  dotActive: {
    width: 18,
    backgroundColor: '#FFFFFFCC',
  },
  dotSettings: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#FFFFFF25',
  },
  dotSettingsActive: {
    backgroundColor: '#FFFFFFCC',
    width: 8,
  },
});
