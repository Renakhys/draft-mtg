import { useColorScheme } from 'react-native';
import { theme } from '../constants/theme';
import type { ColorScheme } from '../constants/theme';

export function useTheme() {
  const scheme = (useColorScheme() ?? 'dark') as ColorScheme;
  return {
    ...theme,
    colors: theme.colors[scheme],
    scheme,
  };
}
