import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import {
  CounterField,
  DEFAULT_GAME_CONFIG,
  GameConfig,
  LifeEvent,
  LifeTrackerSession,
  MANA_COLOR_HEX,
  PanelBackground,
  PRESET_GRADIENTS,
  PlayerState,
  SecondaryCounterField,
} from '../types/lifeTracker';

const UNDO_LIMIT = 20;

function makePlayer(name: string, background: PanelBackground, life: number): PlayerState {
  return {
    name, life,
    poison: 0, energy: 0, experience: 0, rad: 0, cmdDamage: 0, commanderCasts: 0,
    manaW: 0, manaU: 0, manaB: 0, manaR: 0, manaG: 0, manaC: 0,
    ringLevel: 0,
    commanderDamage: {}, background,
  };
}

function defaultPlayers(config: GameConfig): PlayerState[] {
  return Array.from({ length: config.playerCount }, (_, i) => {
    const bg: PanelBackground = { type: 'gradient', colors: PRESET_GRADIENTS[i % PRESET_GRADIENTS.length] };
    return makePlayer(`Player ${i + 1}`, bg, config.startingLife);
  });
}

export function resolveBackground(
  avatarUrl: string | undefined,
  colorsString: string | undefined,
  playerIndex: number
): PanelBackground {
  if (avatarUrl) return { type: 'scryfall', uri: avatarUrl };

  if (colorsString) {
    const flags = colorsString.split(',').filter(Boolean);
    const hexes = flags.map(f => MANA_COLOR_HEX[f]).filter(Boolean);
    if (hexes.length === 1) return { type: 'color', value: hexes[0] };
    if (hexes.length >= 2) return { type: 'gradient', colors: [hexes[0], hexes[1]] };
  }

  return { type: 'gradient', colors: PRESET_GRADIENTS[playerIndex % PRESET_GRADIENTS.length] };
}

interface LifeTrackerState {
  session: LifeTrackerSession | null;
  // UI preferences — persisted, not reset on new game
  enabledCounters: [SecondaryCounterField[], SecondaryCounterField[]];
  ringEnabled: [boolean, boolean];
  monarchEnabled: boolean;

  startSession: (config: GameConfig) => void;
  startSessionWithPlayers: (
    config: GameConfig,
    playerData: Array<{ name: string; background: PanelBackground }>
  ) => void;
  resetSession: () => void;
  applyDelta: (playerId: number, delta: number, field: CounterField) => void;
  undo: () => void;
  setBackground: (playerId: number, background: PanelBackground) => void;
  setName: (playerId: number, name: string) => void;
  setRingLevel: (playerId: number, level: number) => void;
  claimMonarch: (playerId: number) => void;
  releaseMonarch: () => void;
  tick: (ms: number) => void;
  toggleEnabledCounter: (playerIdx: number, field: SecondaryCounterField) => void;
  setRingEnabled: (playerIdx: number, enabled: boolean) => void;
  setMonarchEnabled: (enabled: boolean) => void;
}

export const useLifeTrackerStore = create<LifeTrackerState>()(
  persist(
    (set, get) => ({
      session: null,
      enabledCounters: [[], []] as [SecondaryCounterField[], SecondaryCounterField[]],
      ringEnabled: [false, false] as [boolean, boolean],
      monarchEnabled: false,

      startSession(config) {
        set({
          session: {
            config,
            players: defaultPlayers(config),
            log: [],
            undoStack: [],
            startedAt: Date.now(),
            elapsedMs: 0,
            active: true,
            monarchId: null,
          },
        });
      },

      startSessionWithPlayers(config, playerData) {
        const players = playerData.map(({ name, background }) =>
          makePlayer(name, background, config.startingLife)
        );
        set({
          session: {
            config,
            players,
            log: [],
            undoStack: [],
            startedAt: Date.now(),
            elapsedMs: 0,
            active: true,
            monarchId: null,
          },
        });
      },

      resetSession() {
        const { session } = get();
        if (!session) return;
        set({
          session: {
            ...session,
            players: session.players.map(p => ({
              ...p,
              life: session.config.startingLife,
              poison: 0, energy: 0, experience: 0, rad: 0, cmdDamage: 0, commanderCasts: 0,
              manaW: 0, manaU: 0, manaB: 0, manaR: 0, manaG: 0, manaC: 0,
              ringLevel: 0,
              commanderDamage: {},
            })),
            log: [],
            undoStack: [],
            startedAt: Date.now(),
            elapsedMs: 0,
            active: true,
            monarchId: null,
          },
        });
      },

      applyDelta(playerId, delta, field) {
        const { session } = get();
        if (!session) return;

        const p = session.players[playerId];
        if (!p) return;
        // ?? 0: old persisted sessions may be missing new fields
        const current = (p[field] as number | undefined) ?? 0;
        const applied = Math.max(0, current + delta) - current; // what really changed after clamping
        if (applied === 0) return;

        const next: PlayerState = { ...p, [field]: current + applied };
        const event: LifeEvent = { playerId, delta: applied, field, timestamp: Date.now() };
        // Commander damage is also life loss: keep the two in step (and undo them together)
        if (field === 'cmdDamage') {
          const lifeDelta = Math.max(0, p.life - applied) - p.life;
          next.life = p.life + lifeDelta;
          event.lifeDelta = lifeDelta;
        }
        const players = session.players.map((pl, i) => (i === playerId ? next : pl));

        const undoStack = [...session.undoStack, event].slice(-UNDO_LIMIT);
        set({ session: { ...session, players, log: [...session.log, event], undoStack } });
      },

      undo() {
        const { session } = get();
        if (!session || session.undoStack.length === 0) return;

        const undoStack = [...session.undoStack];
        const last = undoStack.pop()!;
        const players = session.players.map((p, i) => {
          if (i !== last.playerId) return p;
          const current = ((p[last.field] as number | undefined) ?? 0);
          const reverted = { ...p, [last.field]: Math.max(0, current - last.delta) };
          if (last.lifeDelta) reverted.life = Math.max(0, reverted.life - last.lifeDelta);
          return reverted;
        });

        set({ session: { ...session, players, undoStack } });
      },

      setBackground(playerId, background) {
        const { session } = get();
        if (!session) return;
        const players = session.players.map((p, i) => (i === playerId ? { ...p, background } : p));
        set({ session: { ...session, players } });
      },

      setName(playerId, name) {
        const { session } = get();
        if (!session) return;
        const players = session.players.map((p, i) => (i === playerId ? { ...p, name } : p));
        set({ session: { ...session, players } });
      },

      setRingLevel(playerId, level) {
        const { session } = get();
        if (!session) return;
        const clamped = Math.max(0, Math.min(4, level));
        const players = session.players.map((p, i) => (i === playerId ? { ...p, ringLevel: clamped } : p));
        set({ session: { ...session, players } });
      },

      claimMonarch(playerId) {
        const { session } = get();
        if (!session) return;
        set({ session: { ...session, monarchId: playerId } });
      },

      releaseMonarch() {
        const { session } = get();
        if (!session) return;
        set({ session: { ...session, monarchId: null } });
      },

      tick(ms) {
        const { session } = get();
        if (!session || !session.active) return;
        set({ session: { ...session, elapsedMs: session.elapsedMs + ms } });
      },

      toggleEnabledCounter(playerIdx, field) {
        const prev = get().enabledCounters;
        const next: [SecondaryCounterField[], SecondaryCounterField[]] = [
          [...prev[0]], [...prev[1]],
        ];
        const idx = next[playerIdx].indexOf(field);
        if (idx >= 0) next[playerIdx].splice(idx, 1);
        else next[playerIdx].push(field);
        set({ enabledCounters: next });
      },

      setRingEnabled(playerIdx, enabled) {
        const prev = get().ringEnabled;
        const next: [boolean, boolean] = [prev[0], prev[1]];
        next[playerIdx] = enabled;
        set({ ringEnabled: next });
      },

      setMonarchEnabled(enabled) {
        set({ monarchEnabled: enabled });
      },
    }),
    {
      name: 'life-tracker-store',
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
);
