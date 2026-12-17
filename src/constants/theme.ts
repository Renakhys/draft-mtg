// ─── ThemeColors (explicit so it can be used before colors is defined) ───────

export type ThemeColors = {
  background: string;
  surface: string;
  surfaceElevated: string;
  border: string;
  borderStrong: string;
  primary: string;
  primaryHover: string;
  primaryText: string;
  accent: string;
  text: string;
  textMuted: string;
  textInverse: string;
  success: string;
  danger: string;
  warning: string;
};

// ─── Theme IDs ───────────────────────────────────────────────────────────────

export type ThemeId =
  | 'dark' | 'light'
  | 'phyrexia' | 'eldrazi'
  | 'azorius' | 'dimir' | 'rakdos' | 'gruul' | 'selesnya'
  | 'orzhov' | 'izzet' | 'golgari' | 'boros' | 'simic';

// ─── Shared status colors ─────────────────────────────────────────────────────

const STATUS = {
  success: '#2ECC71',
  danger:  '#E74C3C',
  warning: '#F39C12',
} as const;

// ─── Theme catalog ────────────────────────────────────────────────────────────
// Each entry: label shown in picker, isDark (drives Appearance.setColorScheme),
// previewColors [bg, primary, accent] for the picker swatch, and full colors.

export type ThemeDef = {
  label: string;
  group: 'base' | 'magic';
  isDark: boolean;
  previewColors: [string, string, string];
  colors: ThemeColors;
};

export const THEMES: Record<ThemeId, ThemeDef> = {

  // ── Base ──────────────────────────────────────────────────────────────────
  dark: {
    label: 'Dark', group: 'base', isDark: true,
    previewColors: ['#0A0A0F', '#208AEF', '#C9A227'],
    colors: {
      background: '#0A0A0F', surface: '#12121A', surfaceElevated: '#1C1C28',
      border: '#252535', borderStrong: '#2E2E42',
      primary: '#208AEF', primaryHover: '#5AADFF', primaryText: '#FFFFFF',
      accent: '#C9A227',
      text: '#F0F2F5', textMuted: '#9BA3B0', textInverse: '#12121A',
      ...STATUS,
    },
  },

  light: {
    label: 'Light', group: 'base', isDark: false,
    previewColors: ['#FAFAFA', '#1570CF', '#7A5F00'],
    colors: {
      background: '#FAFAFA', surface: '#F0F2F5', surfaceElevated: '#E2E6ED',
      border: '#CDD3DC', borderStrong: '#B0BAC8',
      primary: '#1570CF', primaryHover: '#208AEF', primaryText: '#FFFFFF',
      accent: '#7A5F00',
      text: '#12121A', textMuted: '#46505C', textInverse: '#FFFFFF',
      success: '#1A8040', danger: '#E74C3C', warning: '#C07000',
    },
  },

  // ── Magic factions ────────────────────────────────────────────────────────
  phyrexia: {
    label: 'Phyrexia', group: 'magic', isDark: true,
    previewColors: ['#030806', '#2AD52A', '#00B800'],
    colors: {
      background: '#030806', surface: '#071208', surfaceElevated: '#0C1E0C',
      border: '#143214', borderStrong: '#1F4A1F',
      primary: '#2AD52A', primaryHover: '#3FE83F', primaryText: '#030806',
      accent: '#7FFF00',
      text: '#AEDCAE', textMuted: '#5A8A5A', textInverse: '#030806',
      success: '#2AD52A', danger: '#CC2828', warning: '#AA8800',
    },
  },

  eldrazi: {
    label: 'Eldrazi', group: 'magic', isDark: true,
    previewColors: ['#030203', '#A090D0', '#7050B0'],
    colors: {
      background: '#030203', surface: '#080610', surfaceElevated: '#0E0C18',
      border: '#1C1830', borderStrong: '#2C2848',
      primary: '#A090D0', primaryHover: '#B8A8E8', primaryText: '#030203',
      accent: '#7050B0',
      text: '#D8D0F0', textMuted: '#7870A8', textInverse: '#030203',
      success: '#6080A8', danger: '#A03070', warning: '#806040',
    },
  },

  // ── Ravnica Guilds ────────────────────────────────────────────────────────
  azorius: {
    label: 'Azorius', group: 'magic', isDark: false,
    previewColors: ['#EEF0FF', '#1A44A0', '#B0900A'],
    colors: {
      background: '#EEF0FF', surface: '#E0E5FF', surfaceElevated: '#D0D8FF',
      border: '#B8C0E8', borderStrong: '#98A4D8',
      primary: '#1A44A0', primaryHover: '#0E3090', primaryText: '#FFFFFF',
      accent: '#B0900A',
      text: '#12183A', textMuted: '#485078', textInverse: '#FFFFFF',
      success: '#1A7A30', danger: '#AA2020', warning: '#905800',
    },
  },

  dimir: {
    label: 'Dimir', group: 'magic', isDark: true,
    previewColors: ['#030508', '#2060B0', '#406080'],
    colors: {
      background: '#030508', surface: '#06091C', surfaceElevated: '#0A0F28',
      border: '#101830', borderStrong: '#182848',
      primary: '#2060B0', primaryHover: '#3070C0', primaryText: '#E0F0FF',
      accent: '#5090C0',
      text: '#90B0D8', textMuted: '#4A6890', textInverse: '#030508',
      success: '#2A7A50', danger: '#AA2828', warning: '#807000',
    },
  },

  rakdos: {
    label: 'Rakdos', group: 'magic', isDark: true,
    previewColors: ['#080202', '#CC1515', '#FF4A00'],
    colors: {
      background: '#080202', surface: '#150404', surfaceElevated: '#200606',
      border: '#380808', borderStrong: '#520C0C',
      primary: '#CC1515', primaryHover: '#E02020', primaryText: '#FFE8E8',
      accent: '#FF4A00',
      text: '#FFD0CC', textMuted: '#9A6060', textInverse: '#080202',
      success: '#2A8030', danger: '#FF2020', warning: '#FF7A00',
    },
  },

  gruul: {
    label: 'Gruul', group: 'magic', isDark: true,
    previewColors: ['#050802', '#CC4A00', '#88AA00'],
    colors: {
      background: '#050802', surface: '#0C1204', surfaceElevated: '#121C06',
      border: '#1C2C08', borderStrong: '#2C420C',
      primary: '#CC4A00', primaryHover: '#E05800', primaryText: '#FFF5E0',
      accent: '#88AA00',
      text: '#E8F0C0', textMuted: '#788850', textInverse: '#050802',
      success: '#4A8A0A', danger: '#CC2800', warning: '#CC7000',
    },
  },

  selesnya: {
    label: 'Selesnya', group: 'magic', isDark: true,
    previewColors: ['#030804', '#2A8A2A', '#C0A020'],
    colors: {
      background: '#030804', surface: '#061408', surfaceElevated: '#0B1F0C',
      border: '#183018', borderStrong: '#284A28',
      primary: '#2A8A2A', primaryHover: '#3A9A3A', primaryText: '#F0FFF0',
      accent: '#C0A020',
      text: '#D0F0D0', textMuted: '#629A62', textInverse: '#030804',
      success: '#4A9A2A', danger: '#CC2828', warning: '#AA8800',
    },
  },

  orzhov: {
    label: 'Orzhov', group: 'magic', isDark: true,
    previewColors: ['#080604', '#D0C0A0', '#C09010'],
    colors: {
      background: '#080604', surface: '#100C08', surfaceElevated: '#1A1410',
      border: '#302418', borderStrong: '#483620',
      primary: '#D0C0A0', primaryHover: '#E0D0B0', primaryText: '#100C08',
      accent: '#C09010',
      text: '#F0E8D0', textMuted: '#9A8860', textInverse: '#080604',
      success: '#4A8A4A', danger: '#AA2828', warning: '#AA7800',
    },
  },

  izzet: {
    label: 'Izzet', group: 'magic', isDark: true,
    previewColors: ['#020310', '#1A60DD', '#FF5000'],
    colors: {
      background: '#020310', surface: '#040828', surfaceElevated: '#060C38',
      border: '#0C1848', borderStrong: '#142460',
      primary: '#1A60DD', primaryHover: '#2A70EE', primaryText: '#E8F0FF',
      accent: '#FF5000',
      text: '#C0D8FF', textMuted: '#5870A8', textInverse: '#020310',
      success: '#2A9A60', danger: '#EE3030', warning: '#FF7700',
    },
  },

  golgari: {
    label: 'Golgari', group: 'magic', isDark: true,
    previewColors: ['#040604', '#5A8A30', '#9050C0'],
    colors: {
      background: '#040604', surface: '#080E06', surfaceElevated: '#0D1608',
      border: '#162010', borderStrong: '#203018',
      primary: '#5A8A30', primaryHover: '#6A9A40', primaryText: '#F0FFE8',
      accent: '#9050C0',
      text: '#C0DDA0', textMuted: '#6A8A50', textInverse: '#040604',
      success: '#5A8A30', danger: '#AA2A2A', warning: '#886600',
    },
  },

  boros: {
    label: 'Boros', group: 'magic', isDark: true,
    previewColors: ['#080404', '#CC2000', '#FFD700'],
    colors: {
      background: '#080404', surface: '#140808', surfaceElevated: '#1E0C0C',
      border: '#321010', borderStrong: '#4C1616',
      primary: '#CC2000', primaryHover: '#DD3000', primaryText: '#FFF8F0',
      accent: '#FFD700',
      text: '#FFE8D8', textMuted: '#9A7060', textInverse: '#080404',
      success: '#3A8A3A', danger: '#FF2A00', warning: '#FF9900',
    },
  },

  simic: {
    label: 'Simic', group: 'magic', isDark: true,
    previewColors: ['#020808', '#009A80', '#00E0C0'],
    colors: {
      background: '#020808', surface: '#041010', surfaceElevated: '#061818',
      border: '#0A2828', borderStrong: '#103838',
      primary: '#009A80', primaryHover: '#00B090', primaryText: '#E0FFF8',
      accent: '#00E0C0',
      text: '#C0F0E8', textMuted: '#508A80', textInverse: '#020808',
      success: '#20A840', danger: '#AA2828', warning: '#808000',
    },
  },
};

// ─── Original palette ─────────────────────────────────────────────────────────

const palette = {
  // Brand (dal colore splash)
  blue: '#208AEF',
  blueDark: '#1570CF',
  blueLight: '#5AADFF',

  // Accento dorato MTG
  gold: '#C9A227',
  goldDark: '#A07D10',
  goldDeep: '#7A5F00',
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
    primary: palette.blueDark,
    primaryHover: palette.blue,
    primaryText: palette.white,
    accent: palette.goldDeep,
    text: '#12121A',
    textMuted: '#46505C',
    textInverse: palette.white,
    success: '#1A8040',
    danger: palette.danger,
    warning: '#C07000',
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
    display: 84, // big counters in the life tracker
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

// Podium colours (rank 1-3), identical in every theme
const medal = {
  gold: '#E3B341',
  silver: '#B8C2CC',
  bronze: '#C7814A',
} as const;

// Fixed sizes for recurring UI pieces
const size = {
  touchMin: 48, // smallest comfortable tap target (one half of a +/− tile)
  avatarSm: 28,
  avatarMd: 36,
  avatarLg: 56,
  avatarXl: 72,
  pip: 8,
  hairline: 1,
  progress: 4,
  scoreBox: 36,
} as const;

// Fixed colours for overlays drawn over card art (same in every theme: art is always dark-ish)
const onArt = {
  scrim: '#000000',
  text: '#FFFFFF',
  textOnGold: '#12121A',
  shadow: 'rgba(0, 0, 0, 0.8)',
} as const;

// Life tracker: one accent per counter (fixed, drawn over card art)
const counterColor = {
  poison: '#7BD35A',
  energy: '#F2C94C',
  experience: '#B59CFF',
  rad: '#C6F04A',
  cmdDamage: '#FF6B5B',
  commanderCasts: '#E3B341',
  danger: '#E74C3C',
} as const;

// Mana symbols (background + glyph colour)
const mana = {
  W: { bg: '#F0EBD4', fg: '#1A1200' },
  U: { bg: '#0E68AB', fg: '#FFFFFF' },
  B: { bg: '#2C2236', fg: '#FFFFFF' },
  R: { bg: '#C0392B', fg: '#FFFFFF' },
  G: { bg: '#00733E', fg: '#FFFFFF' },
  C: { bg: '#7B7A78', fg: '#FFFFFF' },
} as const;

// Animation durations (ms)
const motion = {
  fast: 150, // press / toggle feedback
  base: 220, // element enter / exit
} as const;

export const theme = {
  palette,
  medal,
  size,
  motion,
  onArt,
  counterColor,
  mana,
  colors,
  typography,
  spacing,
  radius,
  shadow,
} as const;

export type ColorScheme = keyof typeof colors;
export type Theme = typeof theme;
