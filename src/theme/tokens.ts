/**
 * Design tokens for Stepper's light and dark themes. Dark mode is a
 * deliberately designed palette (deep neutrals + a lifted accent), not an
 * inversion of light mode.
 */

export interface ColorTokens {
  background: string;
  backgroundElevated: string;
  surface: string;
  surfaceAlt: string;
  border: string;
  textPrimary: string;
  textSecondary: string;
  textTertiary: string;
  accent: string;
  accentAlt: string;
  ringTrack: string;
  success: string;
  warning: string;
  danger: string;
  overlay: string;
  chartBar: string;
  chartBarMuted: string;
  heatmapScale: string[]; // 5 steps, lowest -> highest activity
}

export const lightColors: ColorTokens = {
  background: '#F5F6F8',
  backgroundElevated: '#FFFFFF',
  surface: '#FFFFFF',
  surfaceAlt: '#EEF0F4',
  border: '#E2E5EA',
  textPrimary: '#12141A',
  textSecondary: '#5B6270',
  textTertiary: '#9AA1AD',
  accent: '#2E7DFF',
  accentAlt: '#00C2A8',
  ringTrack: '#E7EAF0',
  success: '#1FB574',
  warning: '#F0A020',
  danger: '#E5484D',
  overlay: 'rgba(18,20,26,0.45)',
  chartBar: '#2E7DFF',
  chartBarMuted: '#D4DEF5',
  heatmapScale: ['#EDEFF3', '#C9E3FF', '#8DBFFF', '#4A93FF', '#2E7DFF'],
};

export const darkColors: ColorTokens = {
  background: '#0B0D12',
  backgroundElevated: '#14171F',
  surface: '#161A23',
  surfaceAlt: '#1D212C',
  border: '#262B37',
  textPrimary: '#F5F7FA',
  textSecondary: '#A6ACBA',
  textTertiary: '#6C7280',
  accent: '#5B9CFF',
  accentAlt: '#26E0C2',
  ringTrack: '#232838',
  success: '#33D083',
  warning: '#F5B84B',
  danger: '#FF6B6F',
  overlay: 'rgba(0,0,0,0.6)',
  chartBar: '#5B9CFF',
  chartBarMuted: '#2A3350',
  heatmapScale: ['#1B1F29', '#173156', '#1E4A8C', '#2C6FD6', '#5B9CFF'],
};

export const spacing = {
  xxs: 4,
  xs: 8,
  sm: 12,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
};

export const radii = {
  sm: 10,
  md: 16,
  lg: 22,
  xl: 28,
  pill: 999,
};

export const typography = {
  display: { fontSize: 56, fontWeight: '800' as const, letterSpacing: -1.5 },
  h1: { fontSize: 32, fontWeight: '800' as const, letterSpacing: -0.5 },
  h2: { fontSize: 24, fontWeight: '700' as const, letterSpacing: -0.3 },
  h3: { fontSize: 19, fontWeight: '700' as const, letterSpacing: -0.2 },
  bodyLarge: { fontSize: 17, fontWeight: '500' as const },
  body: { fontSize: 15, fontWeight: '400' as const },
  caption: { fontSize: 13, fontWeight: '500' as const },
  micro: { fontSize: 11, fontWeight: '600' as const, letterSpacing: 0.4 },
};

export const shadow = {
  card: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.06,
    shadowRadius: 14,
    elevation: 3,
  },
  cardDark: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 14,
    elevation: 3,
  },
};
