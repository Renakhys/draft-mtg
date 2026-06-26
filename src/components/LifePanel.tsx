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
const CELL_W = Math.floor((SCREEN_W - 48 - 20) / 3); // 3 colonne con padding e gap

// ── Costanti mana ─────────────────────────────────────────────────────────────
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

// ── Costanti contatori secondari ──────────────────────────────────────────────
export const ALL_SECONDARY: ReadonlyArray<{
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

// ── Tipi interni ──────────────────────────────────────────────────────────────
type CarouselPage =
  | { kind: 'mana' }
  | { kind: 'counter'; meta: typeof ALL_SECONDARY[number] }
  | { kind: 'settings' };

interface Props {
  player: PlayerState;
  onDelta: (delta: number) => void;
  onCounterDelta: (field: CounterField, delta: number) => void;
  isCritical: boolean;
  isDead: boolean;
  showCounterOverlay: boolean;
  // per-player: quali contatori secondari sono attivi
  enabledCounters: Set<SecondaryCounterField>;
  onToggleCounter: (field: SecondaryCounterField) => void;
}

// ── PanelBg ───────────────────────────────────────────────────────────────────
function PanelBg({ bg }: { bg: PanelBackground }) {
  if (bg.type === 'color') return <View style={[StyleSheet.absoluteFill, { backgroundColor: bg.value }]} />;
  if (bg.type === 'gradient') {
    return (
      <LinearGradient colors={bg.colors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
    );
  }
  return <Image source={{ uri: bg.uri }} style={StyleSheet.absoluteFill} contentFit="cover" />;
}

// ── Mana cell con zone top/bottom ─────────────────────────────────────────────
function ManaCell({
  label, bg, textColor, value, onDelta,
}: {
  label: string;
  bg: string;
  textColor: string;
  value: number;
  onDelta: (d: number) => void;
}) {
  return (
    <View style={[manaS.cell, { width: CELL_W }]}>
      <Pressable
        style={({ pressed }) => [manaS.zone, pressed && manaS.pressed]}
        onPress={() => { onDelta(1); Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); }}
      >
        <Text style={manaS.arrow}>▲</Text>
      </Pressable>

      <View style={manaS.content} pointerEvents="none">
        <View style={[manaS.symbol, { backgroundColor: bg }]}>
          <Text style={[manaS.symbolText, { color: textColor }]}>{label}</Text>
        </View>
        <Text style={manaS.value}>{value}</Text>
      </View>

      <Pressable
        style={({ pressed }) => [manaS.zone, pressed && manaS.pressed]}
        onPress={() => { onDelta(-1); Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); }}
      >
        <Text style={manaS.arrow}>▼</Text>
      </Pressable>
    </View>
  );
}

const manaS = StyleSheet.create({
  cell: {
    height: 96,
    flexDirection: 'column',
    borderRadius: 10,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#FFFFFF18',
  },
  zone: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: { backgroundColor: 'rgba(255,255,255,0.1)' },
  arrow: { fontSize: 9, color: '#FFFFFF40' },
  content: {
    position: 'absolute',
    top: 0, left: 0, right: 0, bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
  },
  symbol: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  symbolText: { fontSize: 13, fontWeight: '900' },
  value: { fontSize: 20, fontWeight: '800', color: '#FAFAFA' },
});

// ── Mana page ─────────────────────────────────────────────────────────────────
function ManaPage({
  player,
  onCounterDelta,
}: {
  player: PlayerState;
  onCounterDelta: (field: CounterField, delta: number) => void;
}) {
  return (
    <View style={pgS.centered}>
      <Text style={pgS.pageTitle}>MANA POOL</Text>
      <View style={manaS2.grid}>
        {MANA_SLOTS.map(({ field, label, bg, textColor }) => (
          <ManaCell
            key={field}
            label={label}
            bg={bg}
            textColor={textColor}
            value={(player[field] as number | undefined) ?? 0}
            onDelta={d => onCounterDelta(field, d)}
          />
        ))}
      </View>
    </View>
  );
}

const manaS2 = StyleSheet.create({
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 10,
    paddingHorizontal: 24,
  },
});

// ── Counter page con zone top/bottom (identiche alla vita) ────────────────────
function CounterPage({
  meta,
  player,
  onCounterDelta,
}: {
  meta: typeof ALL_SECONDARY[number];
  player: PlayerState;
  onCounterDelta: (field: CounterField, delta: number) => void;
}) {
  const value = (player[meta.field] as number | undefined) ?? 0;
  const isAlert = meta.alertAt !== undefined && value >= meta.alertAt;
  const accent = isAlert ? '#E74C3C' : '#FAFAFA';
  const dim = isAlert ? '#E74C3CCC' : '#FFFFFF55';

  const repeatRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const stopRepeat = () => { if (repeatRef.current) { clearInterval(repeatRef.current); repeatRef.current = null; } };
  const startRepeat = (delta: number) => {
    onCounterDelta(meta.field, delta);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    repeatRef.current = setInterval(() => {
      onCounterDelta(meta.field, delta);
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }, 120);
  };
  useEffect(() => () => stopRepeat(), []);

  return (
    <View style={ctrS.page}>
      {/* Zona superiore → + */}
      <Pressable
        style={({ pressed }) => [ctrS.zone, pressed && ctrS.pressed]}
        onPress={() => { onCounterDelta(meta.field, 1); Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); }}
        onLongPress={() => startRepeat(1)}
        onPressOut={stopRepeat}
        delayLongPress={300}
      >
        <Text style={[ctrS.arrow, { color: dim }]}>▲</Text>
      </Pressable>

      {/* Contenuto centrale — non interattivo */}
      <View style={ctrS.content} pointerEvents="none">
        <Text style={[ctrS.icon, { color: dim }]}>{meta.icon}</Text>
        <Text style={[ctrS.label, { color: dim }]}>{meta.label.toUpperCase()}</Text>
        <Text style={[ctrS.value, { color: accent }]}>{value}</Text>
        {isAlert && <Text style={ctrS.alertText}>⚠ limite: {meta.alertAt}</Text>}
      </View>

      {/* Zona inferiore → - */}
      <Pressable
        style={({ pressed }) => [ctrS.zone, pressed && ctrS.pressed]}
        onPress={() => { onCounterDelta(meta.field, -1); Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); }}
        onLongPress={() => startRepeat(-1)}
        onPressOut={stopRepeat}
        delayLongPress={300}
      >
        <Text style={[ctrS.arrow, { color: dim }]}>▼</Text>
      </Pressable>
    </View>
  );
}

const ctrS = StyleSheet.create({
  page: { flex: 1, flexDirection: 'column' },
  zone: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  pressed: { backgroundColor: 'rgba(255,255,255,0.06)' },
  arrow: { fontSize: 20, opacity: 0.7 },
  content: {
    position: 'absolute',
    top: 0, left: 0, right: 0, bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  icon: { fontSize: 36 },
  label: { fontSize: 11, fontWeight: '700', letterSpacing: 2 },
  value: { fontSize: 80, fontWeight: '900', lineHeight: 88 },
  alertText: { fontSize: 11, color: '#E74C3C' },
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
    <View style={pgS.centered}>
      <Text style={pgS.pageTitle}>CONTATORI AGGIUNTIVI</Text>
      <View style={setS.list}>
        {ALL_SECONDARY.map(({ field, label, icon }) => {
          const on = enabledCounters.has(field);
          return (
            <Pressable
              key={field}
              onPress={() => { onToggle(field); Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); }}
              style={({ pressed }) => [setS.row, on && setS.rowOn, { opacity: pressed ? 0.6 : 1 }]}
            >
              <Text style={setS.rowIcon}>{icon}</Text>
              <Text style={[setS.rowLabel, { color: on ? '#FAFAFA' : '#FFFFFF88' }]}>{label}</Text>
              <View style={[setS.pill, on && setS.pillOn]}>
                <Text style={[setS.pillText, { color: on ? '#0A0A0F' : '#FFFFFF55' }]}>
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

const pgS = StyleSheet.create({
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 14,
  },
  pageTitle: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 2,
    color: '#FFFFFF55',
  },
});

const setS = StyleSheet.create({
  list: { width: SCREEN_W - 48, gap: 8 },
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
  rowOn: { borderColor: '#FFFFFF44', backgroundColor: '#FFFFFF18' },
  rowIcon: { fontSize: 18, width: 26, textAlign: 'center' },
  rowLabel: { flex: 1, fontSize: 14, fontWeight: '500' },
  pill: { paddingHorizontal: 10, paddingVertical: 3, borderRadius: 10, backgroundColor: '#FFFFFF20' },
  pillOn: { backgroundColor: '#FAFAFA' },
  pillText: { fontSize: 11, fontWeight: '700', letterSpacing: 1 },
});

// ── Main LifePanel ────────────────────────────────────────────────────────────
export function LifePanel({
  player,
  onDelta,
  onCounterDelta,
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

  const carouselPages = useMemo<CarouselPage[]>(() => [
    { kind: 'mana' },
    ...ALL_SECONDARY
      .filter(c => enabledCounters.has(c.field))
      .map(c => ({ kind: 'counter' as const, meta: c })),
    { kind: 'settings' },
  ], [enabledCounters]);

  // Reset a pagina 0 quando il carousel si apre
  useEffect(() => {
    if (showCounterOverlay) {
      setCounterPage(0);
      scrollRef.current?.scrollTo({ x: 0, animated: false });
    }
  }, [showCounterOverlay]);

  // Quando viene abilitato/disabilitato un counter, torna alla settings page
  useEffect(() => {
    if (!showCounterOverlay) return;
    const settingsIdx = carouselPages.length - 1;
    setCounterPage(settingsIdx);
    scrollRef.current?.scrollTo({ x: settingsIdx * SCREEN_W, animated: false });
  }, [carouselPages.length]); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Critical border ───────────────────────────────────────────────────────
  const criticalOpacity = useSharedValue(0);
  useEffect(() => {
    criticalOpacity.value = (isCritical && !isDead)
      ? withRepeat(withSequence(withTiming(1, { duration: 350 }), withTiming(0.2, { duration: 350 })), -1, true)
      : withTiming(0, { duration: 200 });
  }, [isCritical, isDead]);
  const criticalBorderStyle = useAnimatedStyle(() => ({ opacity: criticalOpacity.value }));

  // ── Death animation ───────────────────────────────────────────────────────
  const snapOpacity = useSharedValue(1);
  const flashOpacity = useSharedValue(0);
  const prevDead = useRef(false);

  useEffect(() => {
    if (isDead && !prevDead.current) {
      prevDead.current = true;
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      flashOpacity.value = withSequence(
        withTiming(0.85, { duration: 80 }), withTiming(0.5, { duration: 120 }),
        withTiming(0.75, { duration: 80 }), withTiming(0, { duration: 600 })
      );
      snapOpacity.value = withSequence(withTiming(1, { duration: 300 }), withTiming(0.15, { duration: 900 }));
    }
    if (!isDead) {
      prevDead.current = false;
      snapOpacity.value = withTiming(1, { duration: 200 });
      flashOpacity.value = 0;
    }
  }, [isDead]);

  const snapStyle = useAnimatedStyle(() => ({ opacity: snapOpacity.value }));
  const flashStyle = useAnimatedStyle(() => ({ opacity: flashOpacity.value, backgroundColor: '#E74C3C' }));

  // ── Delta accumulation per la vita ────────────────────────────────────────
  const deltaTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const repeatRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const accDelta = useRef(0);

  const handleDelta = (delta: number) => {
    onDelta(delta);
    accDelta.current += delta;
    setPendingDelta(accDelta.current);
    if (deltaTimer.current) clearTimeout(deltaTimer.current);
    deltaTimer.current = setTimeout(() => { setPendingDelta(null); accDelta.current = 0; }, 1600);
  };

  const startRepeat = (delta: number) => {
    handleDelta(delta);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    repeatRef.current = setInterval(() => {
      handleDelta(delta);
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }, 120);
  };

  const stopRepeat = () => { if (repeatRef.current) { clearInterval(repeatRef.current); repeatRef.current = null; } };

  const safeCounterPage = Math.min(counterPage, carouselPages.length - 1);

  return (
    // VIEW (non Pressable): così lo ScrollView figlio riceve correttamente
    // i gesture event di swipe su Android senza interferenze
    <View style={styles.container}>

      {/* 1. Sfondo */}
      <Animated.View style={[StyleSheet.absoluteFill, snapStyle]}>
        <PanelBg bg={player.background} />
      </Animated.View>

      {/* 2. Overlay scuro */}
      <View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(0,0,0,0.45)' }]} />

      {/* 3. Tap zones vita — disabilitate col carousel aperto */}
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

      {/* 4. Frecce vita */}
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
        <View style={[StyleSheet.absoluteFill, styles.overlay]}>
          {/* ScrollView con width esplicita = fondamentale per pagingEnabled */}
          <ScrollView
            ref={scrollRef}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            style={styles.scroll}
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

          {/* Indicatore di pagina */}
          <View style={styles.dots}>
            {carouselPages.map((page, i) => (
              <View
                key={i}
                style={[
                  styles.dot,
                  i === safeCounterPage && styles.dotActive,
                  page.kind === 'settings' && styles.dotGear,
                  i === safeCounterPage && page.kind === 'settings' && styles.dotGearActive,
                ]}
              />
            ))}
          </View>
        </View>
      )}

      {/* 8. Nome */}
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
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  zone: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  zoneHint: { fontSize: 18, opacity: 0.3, color: '#FFFFFF' },
  lifeContainer: {
    position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
    alignItems: 'center', justifyContent: 'center',
  },
  lifeText: {
    fontSize: 96, fontWeight: '900',
    textShadowColor: 'rgba(0,0,0,0.9)', textShadowOffset: { width: 0, height: 2 }, textShadowRadius: 12,
    letterSpacing: -2,
  },
  skullContainer: { position: 'absolute', top: 16, right: 16 },
  nameRow: { position: 'absolute', bottom: 10, left: 0, right: 0, alignItems: 'center' },
  overlay: { backgroundColor: 'rgba(10,10,15,0.82)', flexDirection: 'column' },
  // width ESPLICITA e flex:1: senza width il pagingEnabled non sa dove fare snap
  scroll: { width: SCREEN_W, flex: 1 },
  page: { width: SCREEN_W, flex: 1 },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: 7, paddingVertical: 12, alignItems: 'center' },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#FFFFFF30' },
  dotActive: { width: 18, backgroundColor: '#FFFFFFCC' },
  dotGear: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#FFFFFF25' },
  dotGearActive: { width: 8, backgroundColor: '#FFFFFFCC' },
});
