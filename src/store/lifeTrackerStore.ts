import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import {
  CounterField,
  LifeTrackerSession,
  DEFAULT_GAME_CONFIG,
  GameConfig,
  LifeEvent,
  MANA_COLOR_HEX,
  PanelBackground,
  PRESET_GRADIENTS,
  PlayerState,
  SecondaryCounterField,
} from '../types/lifeTracker';

const UNDO_LIMIT = 20;

/** Casts per commander; tolerates sessions saved before partners existed (number or missing). */
export function castsOf(p: PlayerState): number[] {
  const raw = p.commanderCasts as unknown;
  const n = p.commanders ?? 1;
  if (Array.isArray(raw)) return Array.from({ length: n }, (_, i) => raw[i] ?? 0);
  return Array.from({ length: n }, (_, i) => (i === 0 && typeof raw === 'number' ? raw : 0));
}

function makePlayer(name: string, background: PanelBackground, life: number, commanders = 1): PlayerState {
  return {
    name, life,
    poison: 0, energy: 0, experience: 0, rad: 0,
    commanders, commanderCasts: Array.from({ length: commanders }, () => 0),
    manaW: 0, manaU: 0, manaB: 0, manaR: 0, manaG: 0, manaC: 0,
    ringLevel: 0,
    commanderDamage: {}, background,
  };
}

function defaultBackground(i: number): PanelBackground {
  return { type: 'gradient', colors: PRESET_GRADIENTS[i % PRESET_GRADIENTS.length] };
}

function defaultPlayers(config: GameConfig): PlayerState[] {
  return Array.from({ length: config.playerCount }, (_, i) =>
    makePlayer(`Player ${i + 1}`, defaultBackground(i), config.startingLife));
}

/** Key of one commander as a damage source. */
export const commanderKey = (playerIndex: number, commanderIndex: number) => `${playerIndex}:${commanderIndex}`;

export interface NewGameSetup {
  config: GameConfig;
}

function freshSession(config: GameConfig, players: PlayerState[]): LifeTrackerSession {
  return {
    config, players, log: [], undoStack: [],
    startedAt: Date.now(), elapsedMs: 0, active: true, monarchId: null,
  };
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
  // Indexed by seat (0–3); missing entries mean "nothing enabled"
  enabledCounters: SecondaryCounterField[][];
  ringEnabled: boolean[];
  monarchEnabled: boolean;

  startSession: (config: GameConfig) => void;
  startSessionWithPlayers: (
    config: GameConfig,
    playerData: Array<{ name: string; background: PanelBackground }>
  ) => void;
  resetSession: () => void;
  /** New game from the setup sheet: keeps names/backgrounds of seats that still exist. */
  newGame: (setup: NewGameSetup) => void;
  /** Commander damage taken by `playerId` from the commander `sourceKey`; also changes life. */
  applyCommanderDamage: (playerId: number, sourceKey: string, delta: number) => void;
  applyCommanderCast: (playerId: number, commanderIndex: number, delta: number) => void;
  applyDelta: (playerId: number, delta: number, field: CounterField) => void;
  undo: () => void;
  setBackground: (playerId: number, background: PanelBackground) => void;
  setName: (playerId: number, name: string) => void;
  /** Second commander art; null removes the partner (and the damage it dealt). */
  setPartnerBackground: (playerId: number, background: PanelBackground | null) => void;
  /** Swap two seats: players move with all their counters, damage and preferences. */
  swapSeats: (a: number, b: number) => void;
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
      enabledCounters: [],
      ringEnabled: [],
      monarchEnabled: false,

      startSession(config) {
        set({ session: freshSession(config, defaultPlayers(config)) });
      },

      startSessionWithPlayers(config, playerData) {
        const players = playerData.map(({ name, background }) => makePlayer(name, background, config.startingLife));
        set({ session: freshSession(config, players) });
      },

      newGame({ config }) {
        const prev = get().session?.players ?? [];
        // One commander each; a second background (set in Edit) makes it partners
        const players = Array.from({ length: config.playerCount }, (_, i) => ({
          ...makePlayer(
            prev[i]?.name ?? `Player ${i + 1}`,
            prev[i]?.background ?? defaultBackground(i),
            config.startingLife,
            prev[i]?.background2 ? 2 : 1,
          ),
          background2: prev[i]?.background2,
        }));
        set({ session: freshSession(config, players) });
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
              poison: 0, energy: 0, experience: 0, rad: 0,
              commanderCasts: Array.from({ length: p.commanders ?? 1 }, () => 0),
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
        const players = session.players.map((pl, i) => (i === playerId ? next : pl));

        const undoStack = [...session.undoStack, event].slice(-UNDO_LIMIT);
        set({ session: { ...session, players, log: [...session.log, event], undoStack } });
      },

      applyCommanderDamage(playerId, sourceKey, delta) {
        const { session } = get();
        const p = session?.players[playerId];
        if (!session || !p) return;
        const current = p.commanderDamage?.[sourceKey] ?? 0;
        const applied = Math.max(0, current + delta) - current;
        if (applied === 0) return;
        // Commander damage is also life loss: keep the two in step (undo reverts both)
        const lifeDelta = Math.max(0, p.life - applied) - p.life;
        const next: PlayerState = {
          ...p,
          life: p.life + lifeDelta,
          commanderDamage: { ...p.commanderDamage, [sourceKey]: current + applied },
        };
        const event: LifeEvent = { playerId, delta: applied, field: 'cmdDamage', key: sourceKey, lifeDelta, timestamp: Date.now() };
        const players = session.players.map((pl, i) => (i === playerId ? next : pl));
        set({ session: { ...session, players, log: [...session.log, event], undoStack: [...session.undoStack, event].slice(-UNDO_LIMIT) } });
      },

      applyCommanderCast(playerId, commanderIndex, delta) {
        const { session } = get();
        const p = session?.players[playerId];
        if (!session || !p) return;
        const casts = [...castsOf(p)];
        const current = casts[commanderIndex] ?? 0;
        const applied = Math.max(0, current + delta) - current;
        if (applied === 0) return;
        casts[commanderIndex] = current + applied;
        const event: LifeEvent = { playerId, delta: applied, field: 'commanderCasts', key: String(commanderIndex), timestamp: Date.now() };
        const players = session.players.map((pl, i) => (i === playerId ? { ...pl, commanderCasts: casts } : pl));
        set({ session: { ...session, players, log: [...session.log, event], undoStack: [...session.undoStack, event].slice(-UNDO_LIMIT) } });
      },

      undo() {
        const { session } = get();
        if (!session || session.undoStack.length === 0) return;

        const undoStack = [...session.undoStack];
        const last = undoStack.pop()!;
        const players = session.players.map((p, i) => {
          if (i !== last.playerId) return p;
          if (last.field === 'cmdDamage') {
            if (!last.key) return p;
            const cur = p.commanderDamage?.[last.key] ?? 0;
            return {
              ...p,
              life: Math.max(0, p.life - (last.lifeDelta ?? 0)),
              commanderDamage: { ...p.commanderDamage, [last.key]: Math.max(0, cur - last.delta) },
            };
          }
          if (last.field === 'commanderCasts') {
            const casts = [...castsOf(p)];
            const idx = Number(last.key ?? 0);
            casts[idx] = Math.max(0, (casts[idx] ?? 0) - last.delta);
            return { ...p, commanderCasts: casts };
          }
          const current = ((p[last.field] as number | undefined) ?? 0);
          return { ...p, [last.field]: Math.max(0, current - last.delta) };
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

      setPartnerBackground(playerId, background) {
        const { session } = get();
        if (!session?.players[playerId]) return;
        const removedKey = commanderKey(playerId, 1);
        const players = session.players.map((p, i) => {
          if (i === playerId) {
            const commanders = background ? 2 : 1;
            const casts = castsOf(p);
            return {
              ...p,
              background2: background ?? undefined,
              commanders,
              commanderCasts: Array.from({ length: commanders }, (_, c) => casts[c] ?? 0),
            };
          }
          if (background || !(removedKey in (p.commanderDamage ?? {}))) return p;
          // the partner is gone: forget the damage it dealt (its life loss stays, like real damage)
          const { [removedKey]: _gone, ...rest } = p.commanderDamage;
          return { ...p, commanderDamage: rest };
        });
        set({ session: { ...session, players } });
      },

      swapSeats(a, b) {
        const { session, enabledCounters, ringEnabled } = get();
        if (!session || a === b || !session.players[a] || !session.players[b]) return;
        const mapIdx = (i: number) => (i === a ? b : i === b ? a : i);
        const mapKey = (k: string) => {
          const [p, c] = k.split(':');
          return commanderKey(mapIdx(Number(p)), Number(c));
        };
        const players = session.players.map((_, i) => {
          const p = session.players[mapIdx(i)];
          const commanderDamage = Object.fromEntries(Object.entries(p.commanderDamage ?? {}).map(([k, v]) => [mapKey(k), v]));
          return { ...p, commanderDamage };
        });
        const mapEvent = (e: LifeEvent): LifeEvent => ({
          ...e,
          playerId: mapIdx(e.playerId),
          key: e.field === 'cmdDamage' && e.key ? mapKey(e.key) : e.key,
        });
        const swapArr = <T,>(arr: T[], fill: T) => {
          const next = [...arr];
          const va = next[a] ?? fill;
          next[a] = next[b] ?? fill;
          next[b] = va;
          for (let i = 0; i < next.length; i++) next[i] ??= fill;
          return next;
        };
        set({
          session: {
            ...session,
            players,
            log: session.log.map(mapEvent),
            undoStack: session.undoStack.map(mapEvent),
            monarchId: session.monarchId == null ? null : mapIdx(session.monarchId),
          },
          enabledCounters: swapArr<SecondaryCounterField[]>(enabledCounters, []),
          ringEnabled: swapArr(ringEnabled, false),
        });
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
        const next = [...get().enabledCounters];
        const mine = next[playerIdx] ?? [];
        next[playerIdx] = mine.includes(field) ? mine.filter((f) => f !== field) : [...mine, field];
        // fill holes so the persisted JSON stays an array of arrays
        for (let i = 0; i < next.length; i++) next[i] ??= [];
        set({ enabledCounters: next });
      },

      setRingEnabled(playerIdx, enabled) {
        const next = [...get().ringEnabled];
        next[playerIdx] = enabled;
        for (let i = 0; i < next.length; i++) next[i] ??= false;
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
