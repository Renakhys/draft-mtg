import * as Haptics from 'expo-haptics';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useLocalSearchParams } from 'expo-router';
import { useKeepAwake } from 'expo-keep-awake';
import { useEffect, useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LifePanel } from '../components/LifePanel';
import { LifeTrackerToolbar } from '../components/LifeTrackerToolbar';
import { ScryfallSearch } from '../components/ScryfallSearch';
import { ThemedText } from '../components/ThemedText';
import { useTheme } from '../hooks/useTheme';
import { useShakeUndo } from '../hooks/useShakeUndo';
import { resolveBackground, useLifeTrackerStore } from '../store/lifeTrackerStore';
import { DEFAULT_GAME_CONFIG, GameConfig, PanelBackground, PlayerState, SecondaryCounterField } from '../types/lifeTracker';

const LIFE_PRESETS = [20, 30, 40] as const;
const CRITICAL_THRESHOLD = 5;

function formatTimer(ms: number): string {
  const totalSec = Math.floor(ms / 1000);
  const m = Math.floor(totalSec / 60).toString().padStart(2, '0');
  const s = (totalSec % 60).toString().padStart(2, '0');
  return `${m}:${s}`;
}

// ─── Confirm modal ───────────────────────────────────────────────────────────

function ConfirmModal({
  title, body, confirmLabel = 'Confirm', cancelLabel = 'Cancel', danger = false,
  onCancel, onConfirm,
}: {
  title: string; body: string; confirmLabel?: string; cancelLabel?: string;
  danger?: boolean; onCancel: () => void; onConfirm: () => void;
}) {
  const { colors, spacing, radius, typography } = useTheme();
  return (
    <Modal visible transparent statusBarTranslucent animationType="fade" onRequestClose={onCancel}>
      <Pressable style={styles.modalBackdrop} onPress={onCancel}>
        <Pressable style={[styles.modalCard, { backgroundColor: colors.surface, borderColor: colors.border, borderRadius: radius['2xl'] }]}>
          <ThemedText style={{ fontSize: typography.size.xl, fontWeight: typography.weight.bold, marginBottom: spacing['2'] }}>
            {title}
          </ThemedText>
          <ThemedText style={{ color: colors.textMuted, marginBottom: spacing['6'], lineHeight: 22 }}>
            {body}
          </ThemedText>
          <Pressable
            onPress={onConfirm}
            style={[styles.modalBtn, { backgroundColor: danger ? '#E74C3C' : colors.accent, borderRadius: radius.lg, marginBottom: spacing['3'] }]}
          >
            <ThemedText style={{ color: '#fff', fontWeight: typography.weight.bold }}>
              {confirmLabel}
            </ThemedText>
          </Pressable>
          <Pressable
            onPress={onCancel}
            style={[styles.modalBtn, { backgroundColor: 'transparent', borderWidth: 1, borderColor: colors.border, borderRadius: radius.lg }]}
          >
            <ThemedText style={{ color: colors.textMuted }}>{cancelLabel}</ThemedText>
          </Pressable>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

// ─── Rename modal ─────────────────────────────────────────────────────────────

// ─── Player edit modal ────────────────────────────────────────────────────────

function PlayerEditModal({
  players, initialPlayer, onSave, onSetBackground, onClose,
}: {
  players: PlayerState[];
  initialPlayer: number;
  onSave: (index: number, name: string) => void;
  onSetBackground: (index: number, bg: PanelBackground) => void;
  onClose: () => void;
}) {
  const { colors, spacing, radius, typography } = useTheme();
  const [sel, setSel] = useState(initialPlayer);
  const [name, setName] = useState(players[initialPlayer].name);

  const switchPlayer = (i: number) => { setSel(i); setName(players[i].name); };
  const bg = players[sel].background;

  return (
    <Modal visible transparent statusBarTranslucent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        {/* small backdrop → sheet takes almost the whole screen */}
        <Pressable style={{ height: 60, backgroundColor: 'rgba(0,0,0,0.55)' }} onPress={onClose} />
        <View style={[styles.editSheet, { backgroundColor: colors.surface, borderTopColor: colors.border }]}>
          {/* Header */}
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing['4'] }}>
            <ThemedText style={{ fontWeight: typography.weight.semibold, fontSize: typography.size.lg }}>
              Edit player
            </ThemedText>
            <Pressable onPress={onClose} hitSlop={12}>
              <ThemedText style={{ color: colors.textMuted }}>Close</ThemedText>
            </Pressable>
          </View>

          {/* Player selection */}
          <View style={{ flexDirection: 'row', gap: spacing['2'], marginBottom: spacing['4'] }}>
            {players.map((p, i) => (
              <Pressable key={i} onPress={() => switchPlayer(i)}
                style={[styles.playerToggle, {
                  borderRadius: radius.md,
                  borderColor: sel === i ? colors.accent : colors.border,
                  backgroundColor: sel === i ? colors.accent + '20' : 'transparent',
                }]}>
                <ThemedText style={{ color: sel === i ? colors.accent : colors.textMuted, fontWeight: typography.weight.semibold }}>
                  {p.name}
                </ThemedText>
              </Pressable>
            ))}
          </View>

          {/* Current background */}
          <View style={[styles.bgPreview, { borderRadius: radius.lg, borderColor: colors.border }]}>
            {bg.type === 'color' && <View style={[StyleSheet.absoluteFill, { backgroundColor: bg.value }]} />}
            {bg.type === 'gradient' && (
              <LinearGradient colors={bg.colors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
            )}
            {bg.type === 'scryfall' && (
              <Image source={{ uri: bg.uri }} style={StyleSheet.absoluteFill} contentFit="cover" />
            )}
            <View style={{ position: 'absolute', bottom: 6, left: 10 }}>
              <ThemedText style={{ fontSize: 10, color: '#FFFFFF99', letterSpacing: 0.5 }}>CURRENT BACKGROUND</ThemedText>
            </View>
          </View>

          {/* Name */}
          <View style={{ flexDirection: 'row', gap: spacing['2'], marginBottom: spacing['4'] }}>
            <TextInput
              value={name}
              onChangeText={setName}
              returnKeyType="done"
              onSubmitEditing={() => onSave(sel, name.trim() || players[sel].name)}
              style={{
                flex: 1, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md,
                paddingHorizontal: spacing['3'], paddingVertical: spacing['2'],
                color: colors.text, fontSize: typography.size.md,
              }}
              placeholder="Name"
              placeholderTextColor={colors.textMuted}
            />
            <Pressable onPress={() => onSave(sel, name.trim() || players[sel].name)}
              style={[styles.saveBtn, { backgroundColor: colors.accent, borderRadius: radius.md }]}>
              <ThemedText style={{ color: '#0A0A0F', fontWeight: typography.weight.bold }}>Save</ThemedText>
            </Pressable>
          </View>

          {/* Scryfall */}
          <ThemedText style={{ color: colors.textMuted, fontSize: typography.size.sm, marginBottom: spacing['2'] }}>
            Change background — search a card
          </ThemedText>
          <View style={{ flex: 1 }}>
            <ScryfallSearch
              onSelect={uri => { onSetBackground(sel, { type: 'scryfall', uri }); onClose(); }}
              bottomPadding={0}
            />
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

// ─── Config modal ────────────────────────────────────────────────────────────

function ConfigModal({ onStart }: { onStart: (config: GameConfig) => void }) {
  const { colors, spacing, radius, typography } = useTheme();
  const [life, setLife] = useState(20);
  const [customLife, setCustomLife] = useState('');
  const [useCustom, setUseCustom] = useState(false);

  const effectiveLife = useCustom ? parseInt(customLife, 10) || 20 : life;

  return (
    <View style={[styles.configOverlay, { backgroundColor: '#0A0A0FEE' }]}>
      <View
        style={[
          styles.configCard,
          { backgroundColor: colors.surface, borderColor: colors.border, borderRadius: radius['2xl'] },
        ]}
      >
        <ThemedText style={{ fontSize: typography.size['2xl'], fontWeight: typography.weight.bold, marginBottom: spacing['6'] }}>
          New game
        </ThemedText>

        <ThemedText style={{ color: colors.textMuted, marginBottom: spacing['3'] }}>
          Starting life points
        </ThemedText>

        <View style={{ flexDirection: 'row', gap: spacing['2'], marginBottom: spacing['4'] }}>
          {LIFE_PRESETS.map(preset => (
            <Pressable
              key={preset}
              onPress={() => { setLife(preset); setUseCustom(false); }}
              style={[
                styles.presetBtn,
                {
                  borderColor: !useCustom && life === preset ? colors.accent : colors.border,
                  backgroundColor: !useCustom && life === preset ? colors.accent + '20' : 'transparent',
                  borderRadius: radius.lg,
                },
              ]}
            >
              <ThemedText style={{
                fontWeight: typography.weight.bold,
                color: !useCustom && life === preset ? colors.accent : colors.text,
              }}>
                {preset}
              </ThemedText>
            </Pressable>
          ))}
          <Pressable
            onPress={() => setUseCustom(true)}
            style={[
              styles.presetBtn,
              {
                borderColor: useCustom ? colors.accent : colors.border,
                backgroundColor: useCustom ? colors.accent + '20' : 'transparent',
                borderRadius: radius.lg,
              },
            ]}
          >
            <ThemedText style={{ fontWeight: typography.weight.bold, color: useCustom ? colors.accent : colors.textMuted }}>
              ?
            </ThemedText>
          </Pressable>
        </View>

        {useCustom && (
          <TextInput
            value={customLife}
            onChangeText={setCustomLife}
            keyboardType="number-pad"
            placeholder="es. 25"
            placeholderTextColor={colors.textMuted}
            style={{
              borderWidth: 1,
              borderColor: colors.accent,
              borderRadius: radius.md,
              paddingHorizontal: spacing['4'],
              paddingVertical: spacing['2'],
              color: colors.text,
              fontSize: typography.size.lg,
              marginBottom: spacing['4'],
              textAlign: 'center',
            }}
            autoFocus
          />
        )}

        <Pressable
          onPress={() => onStart({ ...DEFAULT_GAME_CONFIG, startingLife: effectiveLife })}
          style={[styles.startBtn, { backgroundColor: colors.accent, borderRadius: radius.lg }]}
        >
          <ThemedText style={{ color: '#0A0A0F', fontWeight: typography.weight.extrabold, fontSize: typography.size.lg }}>
            Start
          </ThemedText>
        </Pressable>
      </View>
    </View>
  );
}


// ─── First player spin ───────────────────────────────────────────────────────

function PanelFlash({ active, settled }: { active: boolean; settled: boolean }) {
  const opacity = useSharedValue(0);

  useEffect(() => {
    if (active && settled) {
      opacity.value = withRepeat(
        withSequence(
          withTiming(1, { duration: 650 }),
          withTiming(0.15, { duration: 650 }),
        ),
        -1,
        false,
      );
    } else {
      opacity.value = withTiming(active ? 1 : 0, { duration: 55 });
    }
  }, [active, settled]);

  const animStyle = useAnimatedStyle(() => ({ opacity: opacity.value }));

  return (
    <Animated.View
      style={[
        StyleSheet.absoluteFill,
        {
          borderWidth: 4,
          borderColor: '#FFD700',
          shadowColor: '#FFD700',
          shadowOpacity: 1,
          shadowRadius: 20,
          shadowOffset: { width: 0, height: 0 },
          elevation: 12,
        },
        animStyle,
      ]}
      pointerEvents="none"
    />
  );
}


// ─── Main screen ─────────────────────────────────────────────────────────────

export default function TrackerScreen() {
  const params = useLocalSearchParams<{
    p1?: string;
    p2?: string;
    p1Avatar?: string;
    p2Avatar?: string;
    p1Colors?: string;
    p2Colors?: string;
  }>();
  useKeepAwake();

  const session = useLifeTrackerStore(s => s.session);
  const startSession = useLifeTrackerStore(s => s.startSession);
  const startSessionWithPlayers = useLifeTrackerStore(s => s.startSessionWithPlayers);
  const resetSession = useLifeTrackerStore(s => s.resetSession);
  const applyDelta = useLifeTrackerStore(s => s.applyDelta);
  const undo = useLifeTrackerStore(s => s.undo);
  const setBackground = useLifeTrackerStore(s => s.setBackground);
  const setName = useLifeTrackerStore(s => s.setName);
  const setRingLevel = useLifeTrackerStore(s => s.setRingLevel);
  const claimMonarch = useLifeTrackerStore(s => s.claimMonarch);
  const releaseMonarch = useLifeTrackerStore(s => s.releaseMonarch);
  const tick = useLifeTrackerStore(s => s.tick);

  const [showConfig, setShowConfig] = useState(false);
  const [toolbarExpanded, setToolbarExpanded] = useState(false);
  const [editPlayer, setEditPlayer] = useState<number | null>(null);
  // enabledCounters[0] = P1, enabledCounters[1] = P2 — per-player secondary counters
  const [enabledCounters, setEnabledCounters] = useState<[Set<SecondaryCounterField>, Set<SecondaryCounterField>]>(
    [new Set(), new Set()]
  );
  // ringEnabled[0/1] per-player; monarchEnabled global
  const [ringEnabled, setRingEnabled] = useState<[boolean, boolean]>([false, false]);
  const [monarchEnabled, setMonarchEnabled] = useState(false);

  const toggleCounter = (playerIdx: number, field: SecondaryCounterField) => {
    setEnabledCounters(prev => {
      const next: [Set<SecondaryCounterField>, Set<SecondaryCounterField>] = [new Set(prev[0]), new Set(prev[1])];
      if (next[playerIdx].has(field)) next[playerIdx].delete(field);
      else next[playerIdx].add(field);
      return next;
    });
  };
  const toggleRing = (playerIdx: number) => {
    setRingEnabled(prev => {
      const next: [boolean, boolean] = [prev[0], prev[1]];
      next[playerIdx] = !next[playerIdx];
      return next;
    });
  };
  const toggleMonarch = () => setMonarchEnabled(prev => !prev);
  const [confirmConfig, setConfirmConfig] = useState<{
    title: string; body: string; confirmLabel: string; onConfirm: () => void;
  } | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // ── First player spin ──────────────────────────────────────────────────────
  type SpinPhase = 'idle' | 'spinning' | 'settled';
  const [spinPhase, setSpinPhase] = useState<SpinPhase>('idle');
  const [spinHighlight, setSpinHighlight] = useState<0 | 1>(0);
  const [firstPlayer, setFirstPlayer] = useState<0 | 1>(0);
  const spinTimeoutsRef = useRef<ReturnType<typeof setTimeout>[]>([]);

  const clearSpinTimeouts = () => {
    spinTimeoutsRef.current.forEach(clearTimeout);
    spinTimeoutsRef.current = [];
  };

  const startFirstPlayerSpin = () => {
    clearSpinTimeouts();
    const chosen: 0 | 1 = Math.random() < 0.5 ? 0 : 1;
    setFirstPlayer(chosen);
    setSpinPhase('spinning');
    setSpinHighlight(0);

    const STEPS = 7;
    let cumulative = 0;
    let current: 0 | 1 = 0;

    for (let step = 0; step < STEPS; step++) {
      // Ease-out: starts at 120ms, adds 45ms per step → ~120..390ms, total ~1.3s
      const stepDelay = 120 + step * 45;
      cumulative += stepDelay;
      const isLast = step === STEPS - 1;
      const next: 0 | 1 = isLast ? chosen : ((current === 0 ? 1 : 0) as 0 | 1);
      current = next;
      const capturedNext = next;

      const t = setTimeout(() => {
        setSpinHighlight(capturedNext);
        if (isLast) {
          setSpinPhase('settled');
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          const dismissT = setTimeout(() => setSpinPhase('idle'), 10000);
          spinTimeoutsRef.current.push(dismissT);
        }
      }, cumulative);
      spinTimeoutsRef.current.push(t);
    }
  };

  // Cleanup spin timeouts on unmount
  useEffect(() => () => clearSpinTimeouts(), []);

  // Timer start
  useEffect(() => {
    timerRef.current = setInterval(() => tick(1000), 1000);
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, []);

  // First open: if params arrive from MatchCard
  useEffect(() => {
    if (!params.p1 || !params.p2) return;

    const launch = (reset: boolean) => {
      const playerData = [
        {
          name: params.p1!,
          background: resolveBackground(params.p1Avatar || undefined, params.p1Colors || undefined, 0),
        },
        {
          name: params.p2!,
          background: resolveBackground(params.p2Avatar || undefined, params.p2Colors || undefined, 1),
        },
      ];
      if (reset || !session) { startSessionWithPlayers(DEFAULT_GAME_CONFIG, playerData); startFirstPlayerSpin(); }
    };

    if (session && session.active) {
      setConfirmConfig({
        title: 'Game in progress',
        body: 'Reset the current session and start a new one?',
        confirmLabel: 'New game',
        onConfirm: () => launch(true),
      });
    } else {
      launch(false);
    }
  }, []);

  // If no session and no params, show config
  useEffect(() => {
    if (!session && !params.p1) setShowConfig(true);
  }, [session]);

  const handleConfigStart = (config: GameConfig) => {
    startSession(config);
    setShowConfig(false);
    startFirstPlayerSpin();
  };

  const handleReset = () => {
    setConfirmConfig({
      title: 'Restart',
      body: 'Reset the game with the same configuration?',
      confirmLabel: 'Restart',
      onConfirm: () => { resetSession(); startFirstPlayerSpin(); },
    });
  };

  const timerLabel = formatTimer(session?.elapsedMs ?? 0);
  const canUndo = (session?.undoStack.length ?? 0) > 0;

  useShakeUndo(undo, !!session);

  if (!session && !showConfig) return <View style={{ flex: 1, backgroundColor: '#0A0A0F' }} />;

  return (
    <View style={{ flex: 1, backgroundColor: '#0A0A0F' }}>
      {/* Confirm modal — outside session block, works on open too */}
      {confirmConfig && (
        <ConfirmModal
          title={confirmConfig.title}
          body={confirmConfig.body}
          confirmLabel={confirmConfig.confirmLabel}
          danger
          onCancel={() => setConfirmConfig(null)}
          onConfirm={() => { const fn = confirmConfig.onConfirm; setConfirmConfig(null); fn(); }}
        />
      )}

      {showConfig ? (
        <SafeAreaView style={{ flex: 1 }}>
          <ConfigModal onStart={handleConfigStart} />
        </SafeAreaView>
      ) : session ? (
        <>
          {/* Player 2 panel — rotated 180° */}
          <View style={[styles.panel, { transform: [{ rotate: '180deg' }] }]}>
            <LifePanel
              player={session.players[1]}
              playerIndex={1}
              onDelta={d => applyDelta(1, d, 'life')}
              onCounterDelta={(field, d) => applyDelta(1, d, field)}
              isCritical={session.players[1].life <= CRITICAL_THRESHOLD && session.players[1].life > 0}
              isDead={session.players[1].life <= 0 || (session.players[1].poison ?? 0) >= 10}
              showCounterOverlay={toolbarExpanded}
              enabledCounters={enabledCounters[1]}
              onToggleCounter={f => toggleCounter(1, f)}
              ringEnabled={ringEnabled[1]}
              onToggleRing={() => toggleRing(1)}
              monarchEnabled={monarchEnabled}
              onToggleMonarch={toggleMonarch}
              monarchId={session.monarchId ?? null}
              onSetRingLevel={level => setRingLevel(1, level)}
              onClaimMonarch={() => claimMonarch(1)}
              onReleaseMonarch={releaseMonarch}
            />
          </View>

          {/* Player 1 panel */}
          <View style={styles.panel}>
            <LifePanel
              player={session.players[0]}
              playerIndex={0}
              onDelta={d => applyDelta(0, d, 'life')}
              onCounterDelta={(field, d) => applyDelta(0, d, field)}
              isCritical={session.players[0].life <= CRITICAL_THRESHOLD && session.players[0].life > 0}
              isDead={session.players[0].life <= 0 || (session.players[0].poison ?? 0) >= 10}
              showCounterOverlay={toolbarExpanded}
              enabledCounters={enabledCounters[0]}
              onToggleCounter={f => toggleCounter(0, f)}
              ringEnabled={ringEnabled[0]}
              onToggleRing={() => toggleRing(0)}
              monarchEnabled={monarchEnabled}
              onToggleMonarch={toggleMonarch}
              monarchId={session.monarchId ?? null}
              onSetRingLevel={level => setRingLevel(0, level)}
              onClaimMonarch={() => claimMonarch(0)}
              onReleaseMonarch={releaseMonarch}
            />
          </View>

          {/* Center toolbar */}
          <LifeTrackerToolbar
            onPlayerEdit={() => setEditPlayer(0)}
            onUndo={undo}
            onReset={handleReset}
            onExpandedChange={setToolbarExpanded}
            canUndo={canUndo}
            timerLabel={timerLabel}
          />

          {/* Player edit modal (name + Scryfall background) */}
          {editPlayer !== null && (
            <PlayerEditModal
              players={session.players}
              initialPlayer={editPlayer}
              onSave={(idx, name) => setName(idx, name)}
              onSetBackground={(idx, bg) => setBackground(idx, bg)}
              onClose={() => setEditPlayer(null)}
            />
          )}

          {/* ── First player spin overlays ───────────────────────────── */}
          {spinPhase !== 'idle' && (
            <>
              {/* P1 area — top half of screen */}
              <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: '50%' }} pointerEvents="none">
                <PanelFlash
                  active={spinPhase === 'spinning' ? spinHighlight === 1 : firstPlayer === 1}
                  settled={spinPhase === 'settled'}
                />
              </View>
              {/* P0 area — bottom half of screen */}
              <View style={{ position: 'absolute', top: '50%', left: 0, right: 0, bottom: 0 }} pointerEvents="none">
                <PanelFlash
                  active={spinPhase === 'spinning' ? spinHighlight === 0 : firstPlayer === 0}
                  settled={spinPhase === 'settled'}
                />
              </View>
            </>
          )}
        </>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    flex: 1,
  },
  bgPreview: {
    height: 90,
    borderWidth: 1,
    overflow: 'hidden',
    marginBottom: 12,
  },
  configOverlay: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  configCard: {
    width: '100%',
    maxWidth: 360,
    padding: 28,
    borderWidth: 1,
    alignItems: 'center',
  },
  presetBtn: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
    borderWidth: 1,
  },
  startBtn: {
    width: '100%',
    paddingVertical: 14,
    alignItems: 'center',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.72)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
  },
  modalCard: {
    width: '100%',
    maxWidth: 320,
    padding: 28,
    borderWidth: 1,
  },
  modalBtn: {
    paddingVertical: 13,
    alignItems: 'center',
  },
  numpadBackdrop: {
    flex: 1,
  },
  numpadSheet: {
    padding: 24,
    paddingBottom: 40,
    borderTopWidth: 1,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
  },
  playerToggle: {
    flex: 1,
    paddingVertical: 8,
    alignItems: 'center',
    borderWidth: 1,
  },
  applyBtn: {
    flex: 1,
    paddingVertical: 14,
    alignItems: 'center',
  },
  editSheet: {
    borderTopWidth: 1,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 24,
    paddingBottom: 8,
    flex: 1,
  },
  saveBtn: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
