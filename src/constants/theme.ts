const palette = {
  // Brand (dal colore splash)
  blue: '#208AEF',
  blueDark: '#1570CF',
  blueLight: '#5AADFF',

  // Accento dorato MTG
  gold: '#C9A227',
  goldDark: '#A07D10',
  goldLight: '#F0C84C',

  // Sfondi scuri
  black: '#0A0A0F',
  dark1: '#12121A',
  dark2: '#1C1C28',
  dark3: '#252535',
  dark4: '#2E2E42',

  // Sfondi chiari
  white: '#FAFAFA',
  light1: '#F0F2F5',
  light2: '#E2E6ED',
  light3: '#CDD3DC',
  light4: '#B0BAC8',

  // Status
  success: '#2ECC71',
  danger: '#E74C3C',
  warning: '#F39C12',
} as const;

const colors = {
  light: {
    background: palette.white,
    surface: palette.light1,
    surfaceElevated: palette.light2,
    border: palette.light3,
    borderStrong: palette.light4,
    primary: palette.blue,
    primaryHover: palette.blueDark,
    primaryText: palette.white,
    accent: palette.gold,
    text: '#12121A',
    textMuted: '#5C6470',
    textInverse: palette.white,
    success: palette.success,
    danger: palette.danger,
    warning: palette.warning,
  },
  dark: {
    background: palette.black,
    surface: palette.dark1,
    surfaceElevated: palette.dark2,
    border: palette.dark3,
    borderStrong: palette.dark4,
    primary: palette.blue,
    primaryHover: palette.blueLight,
    primaryText: palette.white,
    accent: palette.gold,
    text: '#F0F2F5',
    textMuted: '#9BA3B0',
    textInverse: '#12121A',
    success: palette.success,
    danger: palette.danger,
    warning: palette.warning,
  },
} as const;

const typography = {
  size: {
    xs: 11,
    sm: 13,
    md: 15,
    lg: 17,
    xl: 20,
    '2xl': 24,
    '3xl': 30,
    '4xl': 36,
  },
  weight: {
    regular: '400' as const,
    medium: '500' as const,
    semibold: '600' as const,
    bold: '700' as const,
    extrabold: '800' as const,
  },
  lineHeight: {
    tight: 1.2,
    normal: 1.5,
    relaxed: 1.75,
  },
} as const;

const spacing = {
  '0': 0,
  '1': 4,
  '2': 8,
  '3': 12,
  '4': 16,
  '5': 20,
  '6': 24,
  '8': 32,
  '10': 40,
  '12': 48,
  '16': 64,
} as const;

const radius = {
  sm: 4,
  md: 8,
  lg: 12,
  xl: 16,
  '2xl': 24,
  full: 9999,
} as const;

const shadow = {
  sm: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  md: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 6,
    elevation: 4,
  },
  lg: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 12,
    elevation: 8,
  },
} as const;

export const theme = {
  palette,
  colors,
  typography,
  spacing,
  radius,
  shadow,
} as const;

export type ColorScheme = keyof typeof colors;
export type ThemeColors = typeof colors.dark;
export type Theme = typeof theme;
