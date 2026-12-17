import * as Haptics from 'expo-haptics';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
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
import { alpha } from '../lib/color';
import {
  CounterField,
  PlayerState,
  SecondaryCounterField,
} from '../types/lifeTracker';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { COUNTER_DEFS, type CounterDef } from '../lib/trackerCounters';
import { DeltaOverlay } from './DeltaOverlay';
import { FlashPressable } from './FlashPressable';
import { PanelArt } from './PanelArt';
import { COMPACT_HEIGHT } from '../lib/trackerLayout';
import { TrackerCastsPage } from './TrackerCastsPage';
import { TrackerCommanderPage, type CommanderSource } from './TrackerCommanderPage';
import { TrackerCounterChips } from './TrackerCounterChips';
import { TrackerCounterPage } from './TrackerCounterPage';
import { TrackerManaPage } from './TrackerManaPage';
import { TrackerMonarchPage } from './TrackerMonarchPage';
import { TrackerRingPage } from './TrackerRingPage';
import { TrackerSettingsPage } from './TrackerSettingsPage';
import { ThemedText } from './ThemedText';

// ── Carousel types ────────────────────────────────────────────────────────────
type CarouselPage =
  | { kind: 'mana' }
  | { kind: 'ring' }
  | { kind: 'monarch' }
  | { kind: 'counter'; meta: CounterDef }
  | { kind: 'settings' }
  | { kind: 'cmdDamage' }
  | { kind: 'casts' };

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
  // global (same value for both panels)
  monarchEnabled: boolean;
  onToggleMonarch: () => void;
  // monarch data
  monarchId: number | null;
  onClaimMonarch: () => void;
  onReleaseMonarch: () => void;
  // ring
  onSetRingLevel: (level: number) => void;
  /** Panel size as the player reads it (the seat may be rotated). */
  width: number;
  height: number;
  /** Commander games only: every opponent commander this player can take damage from. */
  commanderSources?: CommanderSource[];
  onCommanderDamage?: (sourceKey: string, delta: number) => void;
  casts?: number[];
  onCommanderCast?: (commanderIndex: number, delta: number) => void;
}

// ── Main LifePanel ────────────────────────────────────────────────────────────
export function LifePanel({
  player, playerIndex, onDelta, onCounterDelta,
  isCritical, isDead, showCounterOverlay,
  enabledCounters, onToggleCounter, ringEnabled, onToggleRing,
  monarchEnabled, onToggleMonarch,
  monarchId, onClaimMonarch, onReleaseMonarch, onSetRingLevel,
  width, height, commanderSources, onCommanderDamage, casts, onCommanderCast,
}: Props) {
  const compact = height < COMPACT_HEIGHT;
  const isCommander = commanderSources !== undefined;
  const { typography, counterColor, medal, onArt } = useTheme();
  const [pendingDelta, setPendingDelta] = useState<number | null>(null);
  const [counterPage, setCounterPage] = useState(0);
  const scrollRef = useRef<ScrollView>(null);
  const prevPagesLengthRef = useRef<number | null>(null);

  // ── Real pages ────────────────────────────────────────────────────────────
  const realPages = useMemo<CarouselPage[]>(() => [
    ...(isCommander ? [{ kind: 'cmdDamage' as const }, { kind: 'casts' as const }] : []),
    { kind: 'mana' },
    ...(ringEnabled ? [{ kind: 'ring' as const }] : []),
    ...(monarchEnabled ? [{ kind: 'monarch' as const }] : []),
    ...COUNTER_DEFS.filter(c => enabledCounters.has(c.field)).map(c => ({ kind: 'counter' as const, meta: c })),
    { kind: 'settings' },
  ], [enabledCounters, ringEnabled, monarchEnabled, isCommander]);

  // ── Extended pages for loop [clone_last, ...real, clone_first] ───────────
  const extendedPages = useMemo<CarouselPage[]>(() => {
    if (realPages.length <= 1) return realPages;
    return [realPages[realPages.length - 1], ...realPages, realPages[0]];
  }, [realPages]);
  const LOOP_OFFSET = realPages.length > 1 ? 1 : 0;

  // Opening: draw only the current page first, the neighbours one frame later (they're
  // only needed once a swipe starts). Closing: reset to the first page, so the next
  // opening starts there with no extra render (the ScrollView's contentOffset matches).
  const [warm, setWarm] = useState(false);
  useEffect(() => {
    if (showCounterOverlay) {
      prevPagesLengthRef.current = realPages.length;
      const id = requestAnimationFrame(() => setWarm(true));
      return () => cancelAnimationFrame(id);
    }
    setWarm(false);
    setCounterPage(0);
  }, [showCounterOverlay]); // eslint-disable-line react-hooks/exhaustive-deps

  // useLayoutEffect: update page index BEFORE paint when toggling counters
  useLayoutEffect(() => {
    const prev = prevPagesLengthRef.current;
    prevPagesLengthRef.current = realPages.length;
    if (prev === null || !showCounterOverlay || prev === realPages.length) return;
    const settingsRealIdx = realPages.length - 1;
    setCounterPage(settingsRealIdx);
    scrollRef.current?.scrollTo({ x: (settingsRealIdx + LOOP_OFFSET) * width, animated: false });
  }, [realPages.length, showCounterOverlay]); // eslint-disable-line react-hooks/exhaustive-deps

  // Loop handler
  const handleMomentumEnd = (x: number) => {
    const rawIdx = Math.round(x / width);
    if (rawIdx === 0 && realPages.length > 1) {
      scrollRef.current?.scrollTo({ x: realPages.length * width, animated: false });
      setCounterPage(realPages.length - 1);
    } else if (rawIdx === extendedPages.length - 1 && realPages.length > 1) {
      scrollRef.current?.scrollTo({ x: LOOP_OFFSET * width, animated: false });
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

  // ── Life delta ────────────────────────────────────────────────────────────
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

      {/* 1. Background */}
      <Animated.View style={[StyleSheet.absoluteFill, snapStyle]}>
        {isCommander && player.background2 ? (
          // Partners: the two commanders' art side by side
          <View style={[StyleSheet.absoluteFill, { flexDirection: 'row', gap: 2 }]}>
            <View style={{ flex: 1 }}><PanelArt bg={player.background} /></View>
            <View style={{ flex: 1 }}><PanelArt bg={player.background2} /></View>
          </View>
        ) : (
          <PanelArt bg={player.background} />
        )}
      </Animated.View>

      {/* 2. Dark overlay */}
      <View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(0,0,0,0.45)' }]} />

      {/* 3. Life tap zones */}
      {/* left half removes, right half adds (panels are always wider than tall enough) */}
      <View style={[StyleSheet.absoluteFill, { flexDirection: 'row' }]}
        pointerEvents={showCounterOverlay ? 'none' : 'box-none'}>
        <FlashPressable style={styles.lifeZone} flashColor={alpha(onArt.text, 0.08)}
          onPress={() => { handleDelta(-1); Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); }}
          onLongPress={() => startRepeat(-5)} onPressOut={stopRepeat} delayLongPress={300}
          accessibilityRole="button" accessibilityLabel={`Remove life from ${player.name}`} />
        <FlashPressable style={styles.lifeZone} flashColor={alpha(onArt.text, 0.08)}
          onPress={() => { handleDelta(1); Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); }}
          onLongPress={() => startRepeat(5)} onPressOut={stopRepeat} delayLongPress={300}
          accessibilityRole="button" accessibilityLabel={`Add life to ${player.name}`} />
      </View>

      {/* 4. Life arrows */}
      {!showCounterOverlay && (
        <View style={[StyleSheet.absoluteFill, { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: compact ? 40 : 24 /* compact: clear the centre toolbar */ }]} pointerEvents="none">
          <Text style={styles.zoneHint}>−</Text>
          <Text style={styles.zoneHint}>+</Text>
        </View>
      )}

      {/* 5. Life */}
      {!showCounterOverlay && (
        <View style={styles.lifeContainer} pointerEvents="none">
          <Text style={[styles.lifeText, { color: isDead ? counterColor.danger : onArt.text }, compact && { fontSize: 80 }]}>{player.life}</Text>
        </View>
      )}

      {/* 5b. Active counters at a glance */}
      {!showCounterOverlay && (
        <View style={styles.chips} pointerEvents="none">
          <TrackerCounterChips player={player} enabled={enabledCounters} ringEnabled={ringEnabled} commander={isCommander} />
        </View>
      )}

      {/* 6. Corner icons (skull / crown) — same position */}
      {!showCounterOverlay && (isDead || isMonarch) && (
        <View style={styles.cornerIcons} pointerEvents="none">
          {isDead && <MaterialCommunityIcons name="skull" size={28} color={counterColor.danger} />}
          {isMonarch && <MaterialCommunityIcons name="crown" size={28} color={medal.gold} />}
        </View>
      )}

      {/* 7. Counter carousel */}
      {showCounterOverlay && (
        <View style={[StyleSheet.absoluteFill, styles.overlay]}>
          <ScrollView ref={scrollRef} horizontal pagingEnabled showsHorizontalScrollIndicator={false}
            style={{ width, flex: 1 }} scrollEventThrottle={16}
            contentOffset={{ x: LOOP_OFFSET * width, y: 0 }}
            onMomentumScrollEnd={e => handleMomentumEnd(e.nativeEvent.contentOffset.x)}>
            {extendedPages.map((page, idx) => (
              <View key={idx} style={{ width, flex: 1 }}>
                {/* Only the visible page and its neighbours are mounted: opening the menu
                    used to build every page of every panel at once (~0.7 s with 4 players) */}
                {(idx === safeCounterPage + LOOP_OFFSET || (warm && Math.abs(idx - (safeCounterPage + LOOP_OFFSET)) <= 1)) && (<>
                {page.kind === 'cmdDamage' && commanderSources && (
                  <TrackerCommanderPage sources={commanderSources} damage={player.commanderDamage ?? {}}
                    onDelta={(k, d) => onCommanderDamage?.(k, d)} compact={compact} />
                )}
                {page.kind === 'casts' && (
                  <TrackerCastsPage casts={casts ?? [0]} onDelta={(i, d) => onCommanderCast?.(i, d)} compact={compact} />
                )}
                {page.kind === 'mana' && (
                  <TrackerManaPage width={width} compact={compact}
                    values={{ manaW: player.manaW, manaU: player.manaU, manaB: player.manaB, manaR: player.manaR, manaG: player.manaG, manaC: player.manaC }}
                    onDelta={(f, d) => onCounterDelta(f, d)} />
                )}
                {page.kind === 'ring' && <TrackerRingPage level={ringLevel} onSetLevel={onSetRingLevel} compact={compact} />}
                {page.kind === 'monarch' && (
                  <TrackerMonarchPage isMonarch={monarchId === playerIndex} otherIsMonarch={monarchId !== null && monarchId !== playerIndex}
                    onClaim={onClaimMonarch} onRelease={onReleaseMonarch} compact={compact} />
                )}
                {page.kind === 'counter' && (
                  <TrackerCounterPage def={page.meta} value={(player[page.meta.field] as number | undefined) ?? 0}
                    onDelta={d => onCounterDelta(page.meta.field, d)} compact={compact} />
                )}
                {page.kind === 'settings' && (
                  <TrackerSettingsPage width={width} compact={compact}
                    enabledCounters={enabledCounters} onToggle={onToggleCounter}
                    ringEnabled={ringEnabled} onToggleRing={onToggleRing}
                    monarchEnabled={monarchEnabled} onToggleMonarch={onToggleMonarch} />
                )}
                </>)}
              </View>
            ))}
          </ScrollView>

          {/* Dots — real pages; paddingBottom 36 above nameRow */}
          <View style={styles.dots} pointerEvents="none">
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

      {/* 8. Name */}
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

      {/* 10. Visual effects */}
      <Animated.View style={[StyleSheet.absoluteFill, { borderWidth: 3, borderColor: '#E74C3C' }, criticalBorderStyle]} pointerEvents="none" />
      <Animated.View style={[StyleSheet.absoluteFill, flashStyle]} pointerEvents="none" />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  lifeZone: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  zoneHint: { fontSize: 28, fontWeight: '300', opacity: 0.35, color: '#FFFFFF' },
  lifeContainer: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' },
  lifeText: { fontSize: 96, fontWeight: '900', textShadowColor: 'rgba(0,0,0,0.9)', textShadowOffset: { width: 0, height: 2 }, textShadowRadius: 12, letterSpacing: -2 },
  cornerIcons: { position: 'absolute', top: 12, right: 12, gap: 4 },
  cornerIcon: { fontSize: 28 },
  chips: { position: 'absolute', bottom: 40, left: 16, right: 16 },
  nameRow: { position: 'absolute', bottom: 10, left: 0, right: 0, alignItems: 'center' },
  overlay: { backgroundColor: 'rgba(10,10,15,0.82)', flexDirection: 'column' },
  // floats over the pages (no touches) so it doesn't shrink their tap areas
  dots: { position: 'absolute', left: 0, right: 0, bottom: 36, flexDirection: 'row', justifyContent: 'center', gap: 7, alignItems: 'center' },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#FFFFFF30' },
  dotActive: { width: 18, backgroundColor: '#FFFFFFCC' },
  dotGear: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#FFFFFF25' },
  dotGearActive: { width: 8, backgroundColor: '#FFFFFFCC' },
});
