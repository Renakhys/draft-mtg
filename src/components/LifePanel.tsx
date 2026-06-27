import * as Haptics from 'expo-haptics';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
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

// ── Mana slots ────────────────────────────────────────────────────────────────
const MANA_SLOTS: ReadonlyArray<{ field: ManaField; label: string; bg: string; textColor: string }> = [
  { field: 'manaW', label: 'W', bg: '#F0EBD4', textColor: '#1A1200' },
  { field: 'manaU', label: 'U', bg: '#0E68AB', textColor: '#FFF' },
  { field: 'manaB', label: 'B', bg: '#2C2236', textColor: '#FFF' },
  { field: 'manaR', label: 'R', bg: '#C0392B', textColor: '#FFF' },
  { field: 'manaG', label: 'G', bg: '#00733E', textColor: '#FFF' },
  { field: 'manaC', label: 'C', bg: '#7B7A78', textColor: '#FFF' },
];

// ── Contatori secondari (incremento) ─────────────────────────────────────────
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

// ── Ring Tempts You levels ────────────────────────────────────────────────────
const RING_LEVELS = [
  { n: 1, desc: 'Your Ring-bearer is legendary and can\'t be blocked by creatures with greater power.' },
  { n: 2, desc: 'Whenever your Ring-bearer attacks, draw a card, then discard a card.' },
  { n: 3, desc: 'Whenever your Ring-bearer becomes blocked by a creature, that creature\'s controller sacrifices it at the end of combat.' },
  { n: 4, desc: 'Whenever your Ring-bearer deals combat damage to a player, each opponent loses 3 life.' },
] as const;

// ── Tipi carousel ─────────────────────────────────────────────────────────────
type CarouselPage =
  | { kind: 'mana' }
  | { kind: 'ring' }
  | { kind: 'monarch' }
  | { kind: 'counter'; meta: typeof ALL_SECONDARY[number] }
  | { kind: 'settings' };

// ── Props ─────────────────────────────────────────────────────────────────────
interface Props {
  player: PlayerState;
  playerIndex: number;
  onDelta: (delta: number) => void;
  onCounterDelta: (field: CounterField, delta: number) => void;
  isCritical: boolean;
  isDead: boolean;
  showCounterOverlay: boolean;
  // per-player
  enabledCounters: Set<SecondaryCounterField>;
  onToggleCounter: (field: SecondaryCounterField) => void;
  ringEnabled: boolean;
  onToggleRing: () => void;
  // globale (stesso valore per entrambi i pannelli)
  monarchEnabled: boolean;
  onToggleMonarch: () => void;
  // dati monarch
  monarchId: number | null;
  onClaimMonarch: () => void;
  onReleaseMonarch: () => void;
  // ring
  onSetRingLevel: (level: number) => void;
}

// ── PanelBg ───────────────────────────────────────────────────────────────────
function PanelBg({ bg }: { bg: PanelBackground }) {
  if (bg.type === 'color') return <View style={[StyleSheet.absoluteFill, { backgroundColor: bg.value }]} />;
  if (bg.type === 'gradient') return <LinearGradient colors={bg.colors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />;
  return <Image source={{ uri: bg.uri }} style={StyleSheet.absoluteFill} contentFit="cover" />;
}

// ── Mana cell ─────────────────────────────────────────────────────────────────
function ManaCell({ label, bg, textColor, value, onDelta }: {
  label: string; bg: string; textColor: string; value: number; onDelta: (d: number) => void;
}) {
  const CELL_W = Math.floor((SCREEN_W - 48 - 20) / 3);
  return (
    <View style={[manaS.cell, { width: CELL_W }]}>
      <Pressable style={({ pressed }) => [manaS.zone, pressed && manaS.pressed]}
        onPress={() => { onDelta(1); Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); }}>
        <Text style={manaS.arrow}>▲</Text>
      </Pressable>
      <View style={manaS.content} pointerEvents="none">
        <View style={[manaS.symbol, { backgroundColor: bg }]}>
          <Text style={[manaS.symbolText, { color: textColor }]}>{label}</Text>
        </View>
        <Text style={manaS.value}>{value}</Text>
      </View>
      <Pressable style={({ pressed }) => [manaS.zone, pressed && manaS.pressed]}
        onPress={() => { onDelta(-1); Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); }}>
        <Text style={manaS.arrow}>▼</Text>
      </Pressable>
    </View>
  );
}
const manaS = StyleSheet.create({
  cell: { height: 96, flexDirection: 'column', borderRadius: 10, overflow: 'hidden', borderWidth: 1, borderColor: '#FFFFFF18' },
  zone: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  pressed: { backgroundColor: 'rgba(255,255,255,0.1)' },
  arrow: { fontSize: 9, color: '#FFFFFF40' },
  content: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center', gap: 3 },
  symbol: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  symbolText: { fontSize: 13, fontWeight: '900' },
  value: { fontSize: 20, fontWeight: '800', color: '#FAFAFA' },
});

// ── Mana page ─────────────────────────────────────────────────────────────────
function ManaPage({ player, onCounterDelta }: { player: PlayerState; onCounterDelta: (f: CounterField, d: number) => void }) {
  return (
    <View style={pgS.centered}>
      <Text style={pgS.pageTitle}>MANA POOL</Text>
      <View style={manaS2.grid}>
        {MANA_SLOTS.map(({ field, label, bg, textColor }) => (
          <ManaCell key={field} label={label} bg={bg} textColor={textColor}
            value={(player[field] as number | undefined) ?? 0}
            onDelta={d => onCounterDelta(field, d)} />
        ))}
      </View>
    </View>
  );
}
const manaS2 = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 10, paddingHorizontal: 24 },
});

// ── Stili condivisi zone top/bottom ───────────────────────────────────────────
// Pattern: Pressable zone (flex:1) x2 PRIMA nel JSX, contentOverlay ULTIMA.
// z-order: ultimo figlio = sopra. contentOverlay ha pointerEvents="none"
// quindi i tocchi passano attraverso alle zone pressabili sottostanti.
const zoneS = StyleSheet.create({
  page: { flex: 1, flexDirection: 'column' },
  zone: { flex: 1 },
  pressed: { backgroundColor: 'rgba(255,255,255,0.06)' },
  // Overlay non interattivo sopra le zone
  overlay: {
    position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
  },
  arrowHint: { fontSize: 16, color: '#FFFFFF35', lineHeight: 20 },
  center: { alignItems: 'center', gap: 8 },
});

// ── Counter page ──────────────────────────────────────────────────────────────
function CounterPage({ meta, player, onCounterDelta }: {
  meta: typeof ALL_SECONDARY[number]; player: PlayerState; onCounterDelta: (f: CounterField, d: number) => void;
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
    <View style={zoneS.page}>
      <Pressable style={({ pressed }) => [zoneS.zone, pressed && zoneS.pressed]}
        onPress={() => { onCounterDelta(meta.field, 1); Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); }}
        onLongPress={() => startRepeat(1)} onPressOut={stopRepeat} delayLongPress={300} />
      <Pressable style={({ pressed }) => [zoneS.zone, pressed && zoneS.pressed]}
        onPress={() => { onCounterDelta(meta.field, -1); Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); }}
        onLongPress={() => startRepeat(-1)} onPressOut={stopRepeat} delayLongPress={300} />
      {/* contentOverlay ULTIMO = z-order sopra le zone */}
      <View style={zoneS.overlay} pointerEvents="none">
        <Text style={[zoneS.arrowHint, { color: dim }]}>▲</Text>
        <View style={zoneS.center}>
          <Text style={[ctrS.icon, { color: dim }]}>{meta.icon}</Text>
          <Text style={[ctrS.label, { color: dim }]}>{meta.label.toUpperCase()}</Text>
          <Text style={[ctrS.value, { color: accent }]}>{value}</Text>
          {isAlert && <Text style={ctrS.alertText}>⚠ limite: {meta.alertAt}</Text>}
        </View>
        <Text style={[zoneS.arrowHint, { color: dim }]}>▼</Text>
      </View>
    </View>
  );
}
const ctrS = StyleSheet.create({
  icon: { fontSize: 36 },
  label: { fontSize: 11, fontWeight: '700', letterSpacing: 2 },
  value: { fontSize: 80, fontWeight: '900', lineHeight: 88 },
  alertText: { fontSize: 11, color: '#E74C3C' },
});

// ── Ring page ─────────────────────────────────────────────────────────────────
function RingPage({ ringLevel, onSetRingLevel }: { ringLevel: number; onSetRingLevel: (l: number) => void }) {
  return (
    <View style={zoneS.page}>
      <Pressable style={({ pressed }) => [zoneS.zone, pressed && zoneS.pressed]}
        onPress={() => { if (ringLevel < 4) { onSetRingLevel(ringLevel + 1); Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); } }} />
      <Pressable style={({ pressed }) => [zoneS.zone, pressed && zoneS.pressed]}
        onPress={() => { if (ringLevel > 0) { onSetRingLevel(ringLevel - 1); Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); } }} />
      {/* contentOverlay ULTIMO = z-order sopra le zone */}
      <View style={zoneS.overlay} pointerEvents="none">
        <Text style={zoneS.arrowHint}>▲</Text>
        <View style={zoneS.center}>
          {/* Cerchio dorato al posto dell'emoji anello */}
          <View style={ringS.ringIcon}>
            <View style={ringS.ringInner} />
          </View>
          <Text style={pgS.pageTitle}>ANELLO TI TENTA</Text>
          <View style={ringS.pipRow}>
            {[1, 2, 3, 4].map(n => (
              <View key={n} style={[ringS.pip, ringLevel >= n && ringS.pipActive]} />
            ))}
          </View>
          <View style={ringS.levels}>
            {RING_LEVELS.map(({ n, desc }) => {
              const active = ringLevel >= n;
              return (
                <View key={n} style={ringS.levelRow}>
                  <View style={[ringS.bullet, active && ringS.bulletActive]}>
                    <Text style={[ringS.bulletN, active && ringS.bulletNActive]}>{n}</Text>
                  </View>
                  <Text style={[ringS.desc, active && ringS.descActive]} numberOfLines={2}>{desc}</Text>
                </View>
              );
            })}
          </View>
        </View>
        <Text style={zoneS.arrowHint}>▼</Text>
      </View>
    </View>
  );
}
const ringS = StyleSheet.create({
  ringIcon: {
    width: 36, height: 36, borderRadius: 18,
    borderWidth: 5, borderColor: '#D4AF37',
    backgroundColor: 'transparent',
    shadowColor: '#D4AF37', shadowOpacity: 0.6, shadowRadius: 8, shadowOffset: { width: 0, height: 0 },
    elevation: 4,
  },
  ringInner: {
    position: 'absolute', top: 5, left: 5, right: 5, bottom: 5,
    borderRadius: 12, backgroundColor: 'transparent',
  },
  pipRow: { flexDirection: 'row', gap: 6 },
  pip: { width: 10, height: 10, borderRadius: 5, backgroundColor: '#FFFFFF20' },
  pipActive: { backgroundColor: '#D4AF37' },
  levels: { width: SCREEN_W - 64, gap: 6 },
  levelRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  bullet: { width: 18, height: 18, borderRadius: 9, borderWidth: 1, borderColor: '#FFFFFF30', alignItems: 'center', justifyContent: 'center', marginTop: 1, flexShrink: 0 },
  bulletActive: { backgroundColor: '#D4AF37', borderColor: '#D4AF37' },
  bulletN: { fontSize: 9, fontWeight: '900', color: '#FFFFFF55' },
  bulletNActive: { color: '#1A1200' },
  desc: { flex: 1, fontSize: 11, color: '#FFFFFF44', lineHeight: 15 },
  descActive: { color: '#EAD98B' },
});

// ── Monarch page ──────────────────────────────────────────────────────────────
function MonarchPage({ playerIndex, monarchId, onClaimMonarch, onReleaseMonarch }: {
  playerIndex: number; monarchId: number | null; onClaimMonarch: () => void; onReleaseMonarch: () => void;
}) {
  const isMonarch = monarchId === playerIndex;
  const otherHas = monarchId !== null && !isMonarch;

  return (
    <Pressable style={({ pressed }) => [monS.page, pressed && monS.pressed]}
      onPress={() => {
        if (isMonarch) { onReleaseMonarch(); Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium); }
        else { onClaimMonarch(); Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success); }
      }}>
      <Text style={[monS.crown, isMonarch && monS.crownActive]}>👑</Text>
      <Text style={[monS.statusLabel, isMonarch && monS.statusLabelActive]}>
        {isMonarch ? 'SEI IL MONARCA' : otherHas ? 'ALTRO GIOCATORE\nÈ IL MONARCA' : 'NESSUN MONARCA'}
      </Text>
      <Text style={monS.hint}>
        {isMonarch ? '— tocca per rilasciare —' : '— tocca per dichiarare —'}
      </Text>
      {isMonarch && (
        <View style={monS.badge}>
          <Text style={monS.badgeText}>Peschi 1 carta al termine del tuo turno</Text>
        </View>
      )}
    </Pressable>
  );
}
const monS = StyleSheet.create({
  page: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 10 },
  pressed: { backgroundColor: 'rgba(255,255,255,0.04)' },
  crown: { fontSize: 56, opacity: 0.25 },
  crownActive: { opacity: 1 },
  statusLabel: { fontSize: 14, fontWeight: '700', letterSpacing: 1.5, color: '#FFFFFF55', textAlign: 'center', lineHeight: 20 },
  statusLabelActive: { color: '#D4AF37' },
  hint: { fontSize: 10, color: '#FFFFFF30', letterSpacing: 0.5 },
  badge: { paddingHorizontal: 12, paddingVertical: 6, backgroundColor: '#D4AF3722', borderRadius: 8, borderWidth: 1, borderColor: '#D4AF3744' },
  badgeText: { fontSize: 11, color: '#EAD98B', textAlign: 'center' },
});

// ── Settings page ─────────────────────────────────────────────────────────────
function SettingsPage({
  enabledCounters, onToggle,
  ringEnabled, onToggleRing,
  monarchEnabled, onToggleMonarch,
}: {
  enabledCounters: Set<SecondaryCounterField>;
  onToggle: (field: SecondaryCounterField) => void;
  ringEnabled: boolean;
  onToggleRing: () => void;
  monarchEnabled: boolean;
  onToggleMonarch: () => void;
}) {
  function Row({ icon, label, on, onPress, global: isGlobal }: {
    icon: string; label: string; on: boolean; onPress: () => void; global?: boolean;
  }) {
    return (
      <Pressable onPress={() => { onPress(); Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); }}
        style={({ pressed }) => [setS.row, on && setS.rowOn, { opacity: pressed ? 0.6 : 1 }]}>
        <Text style={setS.rowIcon}>{icon}</Text>
        <View style={{ flex: 1 }}>
          <Text style={[setS.rowLabel, { color: on ? '#FAFAFA' : '#FFFFFF88' }]}>{label}</Text>
          {isGlobal && <Text style={setS.globalTag}>tutti i giocatori</Text>}
        </View>
        <View style={[setS.pill, on && setS.pillOn]}>
          <Text style={[setS.pillText, { color: on ? '#0A0A0F' : '#FFFFFF55' }]}>{on ? 'ON' : 'OFF'}</Text>
        </View>
      </Pressable>
    );
  }

  return (
    <View style={pgS.centered}>
      <Text style={pgS.pageTitle}>CONTATORI AGGIUNTIVI</Text>
      <View style={setS.list}>
        {ALL_SECONDARY.map(({ field, label, icon }) => (
          <Row key={field} icon={icon} label={label}
            on={enabledCounters.has(field)} onPress={() => onToggle(field)} />
        ))}
        <Row icon="○" label="Anello ti Tenta" on={ringEnabled} onPress={onToggleRing} />
        <Row icon="👑" label="Monarca" on={monarchEnabled} onPress={onToggleMonarch} global />
      </View>
    </View>
  );
}
const setS = StyleSheet.create({
  list: { width: SCREEN_W - 48, gap: 6 },
  row: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 9, borderRadius: 12, borderWidth: 1, borderColor: '#FFFFFF20', backgroundColor: '#FFFFFF08', gap: 10 },
  rowOn: { borderColor: '#FFFFFF44', backgroundColor: '#FFFFFF18' },
  rowIcon: { fontSize: 16, width: 24, textAlign: 'center', color: '#FAFAFA' },
  rowLabel: { fontSize: 13, fontWeight: '500' },
  globalTag: { fontSize: 9, color: '#FFFFFF44', letterSpacing: 0.5 },
  pill: { paddingHorizontal: 10, paddingVertical: 3, borderRadius: 10, backgroundColor: '#FFFFFF20' },
  pillOn: { backgroundColor: '#FAFAFA' },
  pillText: { fontSize: 11, fontWeight: '700', letterSpacing: 1 },
});

// ── Stili pagine generiche ────────────────────────────────────────────────────
const pgS = StyleSheet.create({
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 14 },
  pageTitle: { fontSize: 10, fontWeight: '700', letterSpacing: 2, color: '#FFFFFF55' },
});

// ── Main LifePanel ────────────────────────────────────────────────────────────
export function LifePanel({
  player, playerIndex, onDelta, onCounterDelta,
  isCritical, isDead, showCounterOverlay,
  enabledCounters, onToggleCounter, ringEnabled, onToggleRing,
  monarchEnabled, onToggleMonarch,
  monarchId, onClaimMonarch, onReleaseMonarch, onSetRingLevel,
}: Props) {
  const { typography } = useTheme();
  const [pendingDelta, setPendingDelta] = useState<number | null>(null);
  const [counterPage, setCounterPage] = useState(0);
  const scrollRef = useRef<ScrollView>(null);
  const prevPagesLengthRef = useRef<number | null>(null);

  // ── Pagine reali ──────────────────────────────────────────────────────────
  const realPages = useMemo<CarouselPage[]>(() => [
    { kind: 'mana' },
    ...(ringEnabled ? [{ kind: 'ring' as const }] : []),
    ...(monarchEnabled ? [{ kind: 'monarch' as const }] : []),
    ...ALL_SECONDARY.filter(c => enabledCounters.has(c.field)).map(c => ({ kind: 'counter' as const, meta: c })),
    { kind: 'settings' },
  ], [enabledCounters, ringEnabled, monarchEnabled]);

  // ── Pagine estese per loop [clone_last, ...real, clone_first] ─────────────
  const extendedPages = useMemo<CarouselPage[]>(() => {
    if (realPages.length <= 1) return realPages;
    return [realPages[realPages.length - 1], ...realPages, realPages[0]];
  }, [realPages]);
  const LOOP_OFFSET = realPages.length > 1 ? 1 : 0;

  // Reset scroll quando overlay si apre
  useEffect(() => {
    if (showCounterOverlay) {
      setCounterPage(0);
      prevPagesLengthRef.current = realPages.length;
      scrollRef.current?.scrollTo({ x: LOOP_OFFSET * SCREEN_W, animated: false });
    }
  }, [showCounterOverlay]); // eslint-disable-line react-hooks/exhaustive-deps

  // useLayoutEffect: aggiorna page index PRIMA del paint al toggle counter
  useLayoutEffect(() => {
    const prev = prevPagesLengthRef.current;
    prevPagesLengthRef.current = realPages.length;
    if (prev === null || !showCounterOverlay || prev === realPages.length) return;
    const settingsRealIdx = realPages.length - 1;
    setCounterPage(settingsRealIdx);
    scrollRef.current?.scrollTo({ x: (settingsRealIdx + LOOP_OFFSET) * SCREEN_W, animated: false });
  }, [realPages.length, showCounterOverlay]); // eslint-disable-line react-hooks/exhaustive-deps

  // Loop handler
  const handleMomentumEnd = (x: number) => {
    const rawIdx = Math.round(x / SCREEN_W);
    if (rawIdx === 0 && realPages.length > 1) {
      scrollRef.current?.scrollTo({ x: realPages.length * SCREEN_W, animated: false });
      setCounterPage(realPages.length - 1);
    } else if (rawIdx === extendedPages.length - 1 && realPages.length > 1) {
      scrollRef.current?.scrollTo({ x: LOOP_OFFSET * SCREEN_W, animated: false });
      setCounterPage(0);
    } else {
      setCounterPage(rawIdx - LOOP_OFFSET);
    }
  };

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

  // ── Delta vita ────────────────────────────────────────────────────────────
  const deltaTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lifeRepeatRef = useRef<ReturnType<typeof setInterval> | null>(null);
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
    lifeRepeatRef.current = setInterval(() => {
      handleDelta(delta);
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }, 120);
  };
  const stopRepeat = () => {
    if (lifeRepeatRef.current) { clearInterval(lifeRepeatRef.current); lifeRepeatRef.current = null; }
  };

  const safeCounterPage = Math.min(counterPage, realPages.length - 1);
  const ringLevel = (player.ringLevel as number | undefined) ?? 0;
  const isMonarch = monarchEnabled && monarchId === playerIndex;

  return (
    <View style={styles.container}>

      {/* 1. Sfondo */}
      <Animated.View style={[StyleSheet.absoluteFill, snapStyle]}>
        <PanelBg bg={player.background} />
      </Animated.View>

      {/* 2. Overlay scuro */}
      <View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(0,0,0,0.45)' }]} />

      {/* 3. Tap zones vita */}
      <View style={[StyleSheet.absoluteFill, { flexDirection: 'column' }]}
        pointerEvents={showCounterOverlay ? 'none' : 'box-none'}>
        <Pressable style={({ pressed }) => [styles.lifeZone, pressed && { backgroundColor: 'rgba(255,255,255,0.06)' }]}
          onPress={() => { handleDelta(1); Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); }}
          onLongPress={() => startRepeat(5)} onPressOut={stopRepeat} delayLongPress={300} />
        <Pressable style={({ pressed }) => [styles.lifeZone, pressed && { backgroundColor: 'rgba(255,255,255,0.06)' }]}
          onPress={() => { handleDelta(-1); Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); }}
          onLongPress={() => startRepeat(-5)} onPressOut={stopRepeat} delayLongPress={300} />
      </View>

      {/* 4. Frecce vita */}
      {!showCounterOverlay && (
        <View style={[StyleSheet.absoluteFill, { flexDirection: 'column' }]} pointerEvents="none">
          <View style={styles.lifeZone}><ThemedText style={styles.zoneHint}>▲</ThemedText></View>
          <View style={styles.lifeZone}><ThemedText style={styles.zoneHint}>▼</ThemedText></View>
        </View>
      )}

      {/* 5. Vita */}
      {!showCounterOverlay && (
        <View style={styles.lifeContainer} pointerEvents="none">
          <Text style={[styles.lifeText, { color: isDead ? '#E74C3C' : '#FAFAFA' }]}>{player.life}</Text>
        </View>
      )}

      {/* 6. Icone angolo (skull / crown) — stessa posizione */}
      {!showCounterOverlay && (isDead || isMonarch) && (
        <View style={styles.cornerIcons} pointerEvents="none">
          {isDead && <Text style={styles.cornerIcon}>💀</Text>}
          {isMonarch && <Text style={styles.cornerIcon}>👑</Text>}
        </View>
      )}

      {/* 7. Carousel contatori */}
      {showCounterOverlay && (
        <View style={[StyleSheet.absoluteFill, styles.overlay]}>
          <ScrollView ref={scrollRef} horizontal pagingEnabled showsHorizontalScrollIndicator={false}
            style={styles.scroll} scrollEventThrottle={16}
            onMomentumScrollEnd={e => handleMomentumEnd(e.nativeEvent.contentOffset.x)}>
            {extendedPages.map((page, idx) => (
              <View key={idx} style={styles.page}>
                {page.kind === 'mana' && <ManaPage player={player} onCounterDelta={onCounterDelta} />}
                {page.kind === 'ring' && <RingPage ringLevel={ringLevel} onSetRingLevel={onSetRingLevel} />}
                {page.kind === 'monarch' && (
                  <MonarchPage playerIndex={playerIndex} monarchId={monarchId}
                    onClaimMonarch={onClaimMonarch} onReleaseMonarch={onReleaseMonarch} />
                )}
                {page.kind === 'counter' && <CounterPage meta={page.meta} player={player} onCounterDelta={onCounterDelta} />}
                {page.kind === 'settings' && (
                  <SettingsPage
                    enabledCounters={enabledCounters} onToggle={onToggleCounter}
                    ringEnabled={ringEnabled} onToggleRing={onToggleRing}
                    monarchEnabled={monarchEnabled} onToggleMonarch={onToggleMonarch} />
                )}
              </View>
            ))}
          </ScrollView>

          {/* Dots — pagine reali; paddingBottom 36 sopra il nameRow */}
          <View style={styles.dots}>
            {realPages.map((page, i) => (
              <View key={i} style={[
                styles.dot,
                i === safeCounterPage && styles.dotActive,
                page.kind === 'settings' && styles.dotGear,
                i === safeCounterPage && page.kind === 'settings' && styles.dotGearActive,
              ]} />
            ))}
          </View>
        </View>
      )}

      {/* 8. Nome */}
      <View style={styles.nameRow} pointerEvents="none">
        <ThemedText numberOfLines={1} style={{
          color: '#FAFAFACC',
          fontSize: typography.size.md,
          fontWeight: typography.weight.semibold,
          textShadowColor: 'rgba(0,0,0,0.8)',
          textShadowOffset: { width: 0, height: 1 },
          textShadowRadius: 4,
        }}>
          {player.name}
        </ThemedText>
      </View>

      {/* 9. Delta overlay */}
      <DeltaOverlay delta={pendingDelta} />

      {/* 10. Effetti visivi */}
      <Animated.View style={[StyleSheet.absoluteFill, { borderWidth: 3, borderColor: '#E74C3C' }, criticalBorderStyle]} pointerEvents="none" />
      <Animated.View style={[StyleSheet.absoluteFill, flashStyle]} pointerEvents="none" />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  lifeZone: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  zoneHint: { fontSize: 18, opacity: 0.3, color: '#FFFFFF' },
  lifeContainer: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' },
  lifeText: { fontSize: 96, fontWeight: '900', textShadowColor: 'rgba(0,0,0,0.9)', textShadowOffset: { width: 0, height: 2 }, textShadowRadius: 12, letterSpacing: -2 },
  cornerIcons: { position: 'absolute', top: 12, right: 12, gap: 4 },
  cornerIcon: { fontSize: 28 },
  nameRow: { position: 'absolute', bottom: 10, left: 0, right: 0, alignItems: 'center' },
  overlay: { backgroundColor: 'rgba(10,10,15,0.82)', flexDirection: 'column' },
  scroll: { width: SCREEN_W, flex: 1 },
  page: { width: SCREEN_W, flex: 1 },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: 7, paddingTop: 10, paddingBottom: 36, alignItems: 'center' },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#FFFFFF30' },
  dotActive: { width: 18, backgroundColor: '#FFFFFFCC' },
  dotGear: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#FFFFFF25' },
  dotGearActive: { width: 8, backgroundColor: '#FFFFFFCC' },
});
