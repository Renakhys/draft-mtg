import { THEMES } from '../constants/theme';
import { theme } from '../constants/theme';
import { useThemeStore } from '../store/themeStore';

export function useTheme() {
  const themeId = useThemeStore((s) => s.themeId);
  const { colors, isDark } = THEMES[themeId];
  return {
    ...theme,
    colors,
    themeId,
    isDark,
  };
}
