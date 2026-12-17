import { Image } from 'expo-image';
import { useKeepAwake } from 'expo-keep-awake';
import { LinearGradient } from 'expo-linear-gradient';
import { useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  TextInput,
  View
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LifePanel } from '../components/LifePanel';
import { FirstPlayerPicker } from '../components/FirstPlayerPicker';
import { NewGameSetup } from '../components/NewGameSetup';
import { TrackerSeat } from '../components/TrackerSeat';
import type { CommanderSource } from '../components/TrackerCommanderPage';
import { alpha } from '../lib/color';
import { lostToCounters } from '../lib/trackerCounters';
import { seatLayout } from '../lib/trackerLayout';
import { LifeTrackerToolbar } from '../components/LifeTrackerToolbar';
import { ScryfallSearch } from '../components/ScryfallSearch';
import { ThemedText } from '../components/ThemedText';
import { useShakeUndo } from '../hooks/useShakeUndo';
import { useTheme } from '../hooks/useTheme';
import { castsOf, commanderKey, resolveBackground, useLifeTrackerStore, type NewGameSetup as NewGameSetupValue } from '../store/lifeTrackerStore';
import { DEFAULT_GAME_CONFIG, PanelBackground, PlayerState, SecondaryCounterField } from '../types/lifeTracker';

const CRITICAL_THRESHOLD = 5;

function formatTimer(ms: number): string {
  const totalSec = Math.floor(ms / 1000);
  const m = Math.floor(totalSec / 60).toString().padStart(2, '0');
  const s = (totalSec % 60).toString().padStart(2, '0');
  return `${m}:${s}`;
}

/** Every commander of every other player, as damage sources for player `target`. */
function commanderSourcesFor(players: PlayerState[], target: number): CommanderSource[] {
  return players.flatMap((p, j) => {
    if (j === target) return [];
    const n = p.commanders ?? 1;
    return Array.from({ length: n }, (_, c) => ({
      key: commanderKey(j, c),
      playerName: p.name,
      background: p.background,
      commanderIndex: c,
      partners: n > 1,
    }));
  });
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
  const { colors, spacing, radius, onArt } = useTheme();

  const session = useLifeTrackerStore(s => s.session);
  const newGame = useLifeTrackerStore(s => s.newGame);
  const applyCommanderDamage = useLifeTrackerStore(s => s.applyCommanderDamage);
  const applyCommanderCast = useLifeTrackerStore(s => s.applyCommanderCast);
  const startSessionWithPlayers = useLifeTrackerStore(s => s.startSessionWithPlayers);
  const applyDelta = useLifeTrackerStore(s => s.applyDelta);
  const undo = useLifeTrackerStore(s => s.undo);
  const setBackground = useLifeTrackerStore(s => s.setBackground);
  const setName = useLifeTrackerStore(s => s.setName);
  const setRingLevel = useLifeTrackerStore(s => s.setRingLevel);
  const claimMonarch = useLifeTrackerStore(s => s.claimMonarch);
  const releaseMonarch = useLifeTrackerStore(s => s.releaseMonarch);
  const tick = useLifeTrackerStore(s => s.tick);
  const enabledCountersRaw = useLifeTrackerStore(s => s.enabledCounters);
  const ringEnabled = useLifeTrackerStore(s => s.ringEnabled);
  const monarchEnabled = useLifeTrackerStore(s => s.monarchEnabled);
  const toggleEnabledCounter = useLifeTrackerStore(s => s.toggleEnabledCounter);
  const setRingEnabled = useLifeTrackerStore(s => s.setRingEnabled);
  const setMonarchEnabled = useLifeTrackerStore(s => s.setMonarchEnabled);

  // Arrays from store → Sets for LifePanel (which uses .has()); one per seat
  const enabledCounters: Set<SecondaryCounterField>[] = [0, 1, 2, 3].map((i) => new Set(enabledCountersRaw[i] ?? []));

  // Screen size, measured: seats are laid out in absolute coordinates
  const [screen, setScreen] = useState<{ w: number; h: number } | null>(null);
  const [showSetup, setShowSetup] = useState(false);

  const [showConfig, setShowConfig] = useState(false);
  const [toolbarExpanded, setToolbarExpanded] = useState(false);
  const [editPlayer, setEditPlayer] = useState<number | null>(null);

  const toggleMonarch = () => setMonarchEnabled(!monarchEnabled);
  const [confirmConfig, setConfirmConfig] = useState<{
    title: string; body: string; confirmLabel: string; onConfirm: () => void;
  } | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // ── First player roulette ──────────────────────────────────────────────────
  // spinKey remounts the overlay so a new reset restarts it from scratch
  const [spin, setSpin] = useState<{ key: number; chosen: number } | null>(null);
  const startFirstPlayerSpin = (players = useLifeTrackerStore.getState().session?.players.length ?? 2) =>
    setSpin((prev) => ({ key: (prev?.key ?? 0) + 1, chosen: Math.floor(Math.random() * players) }));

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

  const handleNewGame = (setup: NewGameSetupValue) => {
    newGame(setup);
    setShowConfig(false);
    setShowSetup(false);
    startFirstPlayerSpin(setup.config.playerCount);
  };

  // Reset opens the setup, pre-filled with the current game (players, format, partners)
  const handleReset = () => setShowSetup(true);
  const setupInitial = {
    playerCount: session?.config.playerCount ?? session?.players.length ?? 2,
    mode: session?.config.mode ?? DEFAULT_GAME_CONFIG.mode,
    startingLife: session?.config.startingLife ?? DEFAULT_GAME_CONFIG.startingLife,
    commanders: session?.players.map((p) => p.commanders ?? 1) ?? [],
    names: session?.players.map((p) => p.name) ?? [],
  };

  const timerLabel = formatTimer(session?.elapsedMs ?? 0);
  const canUndo = (session?.undoStack.length ?? 0) > 0;

  useShakeUndo(undo, !!session);

  if (!session && !showConfig) return <View style={{ flex: 1, backgroundColor: onArt.scrim }} />;

  const seats = screen ? seatLayout(session?.players.length ?? 2, screen.w, screen.h) : [];
  const isCommander = session?.config.mode === 'commander';

  return (
    <View
      style={{ flex: 1, backgroundColor: onArt.scrim }}
      onLayout={(e) => setScreen({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}
    >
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

      {showSetup && session && (
        <Modal visible transparent statusBarTranslucent animationType="slide" onRequestClose={() => setShowSetup(false)}>
          <Pressable style={{ flex: 1, backgroundColor: alpha(onArt.scrim, 0.6) }} onPress={() => setShowSetup(false)} />
          <View style={{ maxHeight: '88%', padding: spacing['6'], paddingBottom: spacing['8'], backgroundColor: colors.background, borderTopLeftRadius: radius['2xl'], borderTopRightRadius: radius['2xl'] }}>
            <NewGameSetup initial={setupInitial} onStart={handleNewGame} onCancel={() => setShowSetup(false)} />
          </View>
        </Modal>
      )}

      {showConfig ? (
        <SafeAreaView style={{ flex: 1, padding: spacing['6'], backgroundColor: colors.background }}>
          <NewGameSetup initial={setupInitial} onStart={handleNewGame} />
        </SafeAreaView>
      ) : session && screen ? (
        <>
          {seats.map((seat, i) => {
            const player = session.players[i];
            if (!player) return null;
            return (
              <TrackerSeat key={i} seat={seat}>
                <LifePanel
                  width={seat.innerWidth}
                  height={seat.innerHeight}
                  player={player}
                  playerIndex={i}
                  onDelta={d => applyDelta(i, d, 'life')}
                  onCounterDelta={(field, d) => applyDelta(i, d, field)}
                  isCritical={player.life <= CRITICAL_THRESHOLD && player.life > 0}
                  isDead={player.life <= 0 || lostToCounters(player)}
                  showCounterOverlay={toolbarExpanded}
                  enabledCounters={enabledCounters[i]}
                  onToggleCounter={f => toggleEnabledCounter(i, f)}
                  ringEnabled={ringEnabled[i] ?? false}
                  onToggleRing={() => setRingEnabled(i, !ringEnabled[i])}
                  monarchEnabled={monarchEnabled}
                  onToggleMonarch={toggleMonarch}
                  monarchId={session.monarchId ?? null}
                  onSetRingLevel={level => setRingLevel(i, level)}
                  onClaimMonarch={() => claimMonarch(i)}
                  onReleaseMonarch={releaseMonarch}
                  commanderSources={isCommander ? commanderSourcesFor(session.players, i) : undefined}
                  onCommanderDamage={(key, d) => applyCommanderDamage(i, key, d)}
                  casts={castsOf(player)}
                  onCommanderCast={(c, d) => applyCommanderCast(i, c, d)}
                />
              </TrackerSeat>
            );
          })}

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

          {/* ── First player roulette ─────────────────────────────────── */}
          {spin && (
            <FirstPlayerPicker
              key={spin.key}
              chosen={spin.chosen}
              names={session.players.map((p) => p.name)}
              seats={seats}
              onDone={() => setSpin(null)}
            />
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
