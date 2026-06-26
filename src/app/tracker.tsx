import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import {
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LifePanel } from '../components/LifePanel';
import { LifeTrackerToolbar } from '../components/LifeTrackerToolbar';
import { ScryfallSearch } from '../components/ScryfallSearch';
import { ThemedText } from '../components/ThemedText';
import { useTheme } from '../hooks/useTheme';
import { useShakeUndo } from '../hooks/useShakeUndo';
import { resolveBackground, useLifeTrackerStore } from '../store/lifeTrackerStore';
import { DEFAULT_GAME_CONFIG, GameConfig, PanelBackground } from '../types/lifeTracker';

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
  title, body, confirmLabel = 'Conferma', cancelLabel = 'Annulla', danger = false,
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
  players: Array<{ name: string }>;
  initialPlayer: number;
  onSave: (index: number, name: string) => void;
  onSetBackground: (index: number, bg: PanelBackground) => void;
  onClose: () => void;
}) {
  const { colors, spacing, radius, typography } = useTheme();
  const [sel, setSel] = useState(initialPlayer);
  const [name, setName] = useState(players[initialPlayer].name);

  const switchPlayer = (i: number) => { setSel(i); setName(players[i].name); };

  return (
    <Modal visible transparent statusBarTranslucent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        {/* backdrop piccolo → sheet prende quasi tutta la schermata */}
        <Pressable style={{ height: 60, backgroundColor: 'rgba(0,0,0,0.55)' }} onPress={onClose} />
        <View style={[styles.editSheet, { backgroundColor: colors.surface, borderTopColor: colors.border }]}>
          {/* Header */}
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing['4'] }}>
            <ThemedText style={{ fontWeight: typography.weight.semibold, fontSize: typography.size.lg }}>
              Modifica giocatore
            </ThemedText>
            <Pressable onPress={onClose} hitSlop={12}>
              <ThemedText style={{ color: colors.textMuted }}>Chiudi</ThemedText>
            </Pressable>
          </View>

          {/* Selezione giocatore */}
          <View style={{ flexDirection: 'row', gap: spacing['2'], marginBottom: spacing['4'] }}>
            {players.map((p, i) => (
              <Pressable
                key={i}
                onPress={() => switchPlayer(i)}
                style={[
                  styles.playerToggle,
                  {
                    borderRadius: radius.md,
                    borderColor: sel === i ? colors.accent : colors.border,
                    backgroundColor: sel === i ? colors.accent + '20' : 'transparent',
                  },
                ]}
              >
                <ThemedText style={{ color: sel === i ? colors.accent : colors.textMuted, fontWeight: typography.weight.semibold }}>
                  {p.name}
                </ThemedText>
              </Pressable>
            ))}
          </View>

          {/* Nome */}
          <View style={{ flexDirection: 'row', gap: spacing['2'], marginBottom: spacing['5'] }}>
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
              placeholder="Nome"
              placeholderTextColor={colors.textMuted}
            />
            <Pressable
              onPress={() => onSave(sel, name.trim() || players[sel].name)}
              style={[styles.saveBtn, { backgroundColor: colors.accent, borderRadius: radius.md }]}
            >
              <ThemedText style={{ color: '#0A0A0F', fontWeight: typography.weight.bold }}>Salva</ThemedText>
            </Pressable>
          </View>

          {/* Scryfall */}
          <ThemedText style={{ color: colors.textMuted, fontSize: typography.size.sm, marginBottom: spacing['2'] }}>
            Sfondo — cerca una carta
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
          Nuova partita
        </ThemedText>

        <ThemedText style={{ color: colors.textMuted, marginBottom: spacing['3'] }}>
          Punti vita iniziali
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
            Inizia
          </ThemedText>
        </Pressable>
      </View>
    </View>
  );
}

// ─── Numpad modal ────────────────────────────────────────────────────────────

function NumpadModal({
  visible,
  onClose,
  onApply,
}: {
  visible: boolean;
  onClose: () => void;
  onApply: (playerId: number, delta: number) => void;
}) {
  const { colors, spacing, radius, typography } = useTheme();
  const [value, setValue] = useState('');
  const [targetPlayer, setTargetPlayer] = useState(0);

  const apply = (sign: 1 | -1) => {
    const n = parseInt(value, 10);
    if (!n || n <= 0) return;
    onApply(targetPlayer, sign * n);
    setValue('');
    onClose();
  };

  return (
    <Modal visible={visible} transparent statusBarTranslucent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <Pressable style={styles.numpadBackdrop} onPress={onClose} />
        <View style={[styles.numpadSheet, { backgroundColor: colors.surface, borderTopColor: colors.border }]}>
          <ThemedText style={{ marginBottom: spacing['4'], fontWeight: typography.weight.semibold }}>
            Inserisci valore
          </ThemedText>

          <View style={{ flexDirection: 'row', gap: spacing['2'], marginBottom: spacing['4'] }}>
            {[0, 1].map(i => (
              <Pressable
                key={i}
                onPress={() => setTargetPlayer(i)}
                style={[
                  styles.playerToggle,
                  {
                    borderRadius: radius.md,
                    borderColor: targetPlayer === i ? colors.accent : colors.border,
                    backgroundColor: targetPlayer === i ? colors.accent + '20' : 'transparent',
                  },
                ]}
              >
                <ThemedText style={{ color: targetPlayer === i ? colors.accent : colors.textMuted }}>
                  Giocatore {i + 1}
                </ThemedText>
              </Pressable>
            ))}
          </View>

          <TextInput
            value={value}
            onChangeText={v => setValue(v.replace(/[^0-9]/g, ''))}
            keyboardType="number-pad"
            placeholder="0"
            placeholderTextColor={colors.textMuted}
            autoFocus
            style={{
              borderWidth: 1,
              borderColor: colors.border,
              borderRadius: radius.md,
              paddingHorizontal: spacing['4'],
              paddingVertical: spacing['3'],
              color: colors.text,
              fontSize: typography.size['3xl'],
              fontWeight: typography.weight.bold,
              textAlign: 'center',
              marginBottom: spacing['4'],
            }}
          />

          <View style={{ flexDirection: 'row', gap: spacing['3'] }}>
            <Pressable
              onPress={() => apply(-1)}
              style={[styles.applyBtn, { backgroundColor: '#E74C3C', borderRadius: radius.lg }]}
            >
              <ThemedText style={{ color: '#fff', fontWeight: typography.weight.bold, fontSize: typography.size.lg }}>
                − Togli
              </ThemedText>
            </Pressable>
            <Pressable
              onPress={() => apply(1)}
              style={[styles.applyBtn, { backgroundColor: '#2ECC71', borderRadius: radius.lg }]}
            >
              <ThemedText style={{ color: '#0A0A0F', fontWeight: typography.weight.bold, fontSize: typography.size.lg }}>
                + Aggiungi
              </ThemedText>
            </Pressable>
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
  const router = useRouter();
  const { colors } = useTheme();

  const session = useLifeTrackerStore(s => s.session);
  const startSession = useLifeTrackerStore(s => s.startSession);
  const startSessionWithPlayers = useLifeTrackerStore(s => s.startSessionWithPlayers);
  const resetSession = useLifeTrackerStore(s => s.resetSession);
  const applyDelta = useLifeTrackerStore(s => s.applyDelta);
  const undo = useLifeTrackerStore(s => s.undo);
  const setBackground = useLifeTrackerStore(s => s.setBackground);
  const setName = useLifeTrackerStore(s => s.setName);
  const tick = useLifeTrackerStore(s => s.tick);

  const [showConfig, setShowConfig] = useState(false);
  const [showNumpad, setShowNumpad] = useState(false);
  const [editPlayer, setEditPlayer] = useState<number | null>(null);
  const [confirmConfig, setConfirmConfig] = useState<{
    title: string; body: string; confirmLabel: string; onConfirm: () => void;
  } | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Avvio timer
  useEffect(() => {
    timerRef.current = setInterval(() => tick(1000), 1000);
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, []);

  // Prima apertura: se arrivano params da MatchCard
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
      if (reset || !session) startSessionWithPlayers(DEFAULT_GAME_CONFIG, playerData);
    };

    if (session && session.active) {
      setConfirmConfig({
        title: 'Partita in corso',
        body: 'Resettare la sessione attuale e iniziarne una nuova?',
        confirmLabel: 'Nuova partita',
        onConfirm: () => launch(true),
      });
    } else {
      launch(false);
    }
  }, []);

  // Se non c'è sessione e non arrivano params, mostra config
  useEffect(() => {
    if (!session && !params.p1) setShowConfig(true);
  }, [session]);

  const handleConfigStart = (config: GameConfig) => {
    startSession(config);
    setShowConfig(false);
  };

  const handleReset = () => {
    setConfirmConfig({
      title: 'Ricomincia',
      body: 'Resettare la partita con la stessa configurazione?',
      confirmLabel: 'Ricomincia',
      onConfirm: resetSession,
    });
  };

  const timerLabel = formatTimer(session?.elapsedMs ?? 0);
  const canUndo = (session?.undoStack.length ?? 0) > 0;

  useShakeUndo(undo, !!session);

  if (!session && !showConfig) return <View style={{ flex: 1, backgroundColor: '#0A0A0F' }} />;

  return (
    <View style={{ flex: 1, backgroundColor: '#0A0A0F' }}>
      {/* Confirm modal — fuori da session block, funziona anche all'apertura */}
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
          {/* Pannello giocatore 2 — ruotato 180° */}
          <View style={[styles.panel, { transform: [{ rotate: '180deg' }] }]}>
            <LifePanel
              player={session.players[1]}
              onDelta={d => applyDelta(1, d, 'life')}
              onCounterDelta={(field, d) => applyDelta(1, d, field)}
              onBackgroundLongPress={() => setEditPlayer(1)}
              isCritical={session.players[1].life <= CRITICAL_THRESHOLD && session.players[1].life > 0}
              isDead={session.players[1].life <= 0 || session.players[1].poison >= 10}
            />
          </View>

          {/* Pannello giocatore 1 */}
          <View style={styles.panel}>
            <LifePanel
              player={session.players[0]}
              onDelta={d => applyDelta(0, d, 'life')}
              onCounterDelta={(field, d) => applyDelta(0, d, field)}
              onBackgroundLongPress={() => setEditPlayer(0)}
              isCritical={session.players[0].life <= CRITICAL_THRESHOLD && session.players[0].life > 0}
              isDead={session.players[0].life <= 0 || session.players[0].poison >= 10}
            />
          </View>

          {/* Toolbar centrale */}
          <LifeTrackerToolbar
            onPlayerEdit={() => setEditPlayer(0)}
            onUndo={undo}
            onNumpad={() => setShowNumpad(true)}
            onReset={handleReset}
            canUndo={canUndo}
            timerLabel={timerLabel}
          />

          {/* Numpad */}
          <NumpadModal
            visible={showNumpad}
            onClose={() => setShowNumpad(false)}
            onApply={(pid, delta) => applyDelta(pid, delta, 'life')}
          />

          {/* Player edit modal (nome + sfondo Scryfall) */}
          {editPlayer !== null && (
            <PlayerEditModal
              players={session.players}
              initialPlayer={editPlayer}
              onSave={(idx, name) => setName(idx, name)}
              onSetBackground={(idx, bg) => setBackground(idx, bg)}
              onClose={() => setEditPlayer(null)}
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
