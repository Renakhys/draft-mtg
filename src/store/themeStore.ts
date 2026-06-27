import AsyncStorage from '@react-native-async-storage/async-storage';
import { Appearance } from 'react-native';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { THEMES, type ThemeId } from '../constants/theme';

export type { ThemeId };

interface ThemeState {
  themeId: ThemeId;
  setTheme: (id: ThemeId) => void;
}

export const useThemeStore = create<ThemeState>()(
  persist(
    (set) => ({
      themeId: 'dark',
      setTheme(id) {
        Appearance.setColorScheme(THEMES[id].isDark ? 'dark' : 'light');
        set({ themeId: id });
      },
    }),
    {
      name: 'app-theme',
      storage: createJSONStorage(() => AsyncStorage),
    },
  ),
);
