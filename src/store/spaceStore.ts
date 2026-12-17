import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

/** The app's two independent areas: draft management and the Commander league. */
export type Space = 'draft' | 'league';

interface SpaceState {
  space: Space;
  setSpace: (s: Space) => void;
}

/** Last area used: the app reopens there. */
export const useSpaceStore = create<SpaceState>()(
  persist(
    (set) => ({
      space: 'draft',
      setSpace: (space) => set({ space }),
    }),
    { name: 'app-space', storage: createJSONStorage(() => AsyncStorage) },
  ),
);
