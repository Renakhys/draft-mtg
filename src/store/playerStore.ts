import { create } from 'zustand';
import { supabase } from '../lib/supabase';
import { toast } from '../lib/toast';
import type { Player, ProfileCustomization } from '../types/types';

interface PlayerState {
  players: Player[];
  isLoading: boolean;
  error: string | null;

  fetchPlayers: () => Promise<void>;
  addPlayer: (name: string) => Promise<Player>;
  removePlayer: (id: number) => Promise<void>;
  updatePlayerName: (id: number, name: string) => Promise<void>;
  updatePlayerProfile: (id: number, customization: ProfileCustomization) => Promise<void>;
}

export const usePlayerStore = create<PlayerState>((set) => ({
  players: [],
  isLoading: false,
  error: null,

  fetchPlayers: async () => {
    set({ isLoading: true, error: null });
    const { data, error } = await supabase.from('players').select('*').order('name');
    if (error) {
      toast.error(error.message);
      set({ error: error.message, isLoading: false });
      return;
    }
    set({ players: data ?? [], isLoading: false });
  },

  addPlayer: async (name: string) => {
    set({ isLoading: true, error: null });
    const { data, error } = await supabase.from('players').insert({ name }).select().single();
    if (error) {
      toast.error(error.message);
      set({ error: error.message, isLoading: false });
      throw new Error(error.message);
    }
    const newPlayer = data as Player;
    set((state) => ({ players: [...state.players, newPlayer], isLoading: false }));
    return newPlayer;
  },

  updatePlayerName: async (id, name) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    const { data, error } = await supabase
      .from('players').update({ name: trimmed }).eq('id', id).select().single();
    if (error) {
      toast.error(error.message);
      throw new Error(error.message);
    }
    set((state) => ({
      players: state.players.map((p) => (p.id === id ? data as Player : p)),
    }));
  },

  updatePlayerProfile: async (id, customization) => {
    const { data, error } = await supabase
      .from('players').update({ profile_customization: customization }).eq('id', id).select().single();
    if (error) {
      toast.error(error.message);
      throw new Error(error.message);
    }
    set((state) => ({
      players: state.players.map((p) => (p.id === id ? data as Player : p)),
    }));
  },

  removePlayer: async (id: number) => {
    set({ isLoading: true, error: null });
    const { error } = await supabase.from('players').delete().eq('id', id);
    if (error) {
      toast.error(error.message);
      set({ error: error.message, isLoading: false });
      return;
    }
    set((state) => ({ players: state.players.filter((p) => p.id !== id), isLoading: false }));
  },
}));
