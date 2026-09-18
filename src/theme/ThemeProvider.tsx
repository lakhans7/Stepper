import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { Appearance, ColorSchemeName } from 'react-native';
import type { ThemeMode } from '../types/models';
import { darkColors, lightColors, radii, shadow, spacing, typography, type ColorTokens } from './tokens';

export interface Theme {
  mode: ThemeMode;
  resolvedScheme: 'light' | 'dark';
  colors: ColorTokens;
  spacing: typeof spacing;
  radii: typeof radii;
  typography: typeof typography;
  shadow: typeof shadow.card;
}

interface ThemeContextValue {
  theme: Theme;
  themeMode: ThemeMode;
  setThemeMode: (mode: ThemeMode) => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

function resolveScheme(mode: ThemeMode, system: ColorSchemeName): 'light' | 'dark' {
  if (mode === 'system') {return system === 'dark' ? 'dark' : 'light';}
  return mode;
}

function buildTheme(mode: ThemeMode, system: ColorSchemeName): Theme {
  const resolvedScheme = resolveScheme(mode, system);
  const colors = resolvedScheme === 'dark' ? darkColors : lightColors;
  return {
    mode,
    resolvedScheme,
    colors,
    spacing,
    radii,
    typography,
    shadow: resolvedScheme === 'dark' ? shadow.cardDark : shadow.card,
  };
}

export const ThemeProvider: React.FC<{
  children: React.ReactNode;
  initialMode?: ThemeMode;
  onModeChange?: (mode: ThemeMode) => void;
}> = ({ children, initialMode = 'system', onModeChange }) => {
  const [mode, setMode] = useState<ThemeMode>(initialMode);
  const [system, setSystem] = useState<ColorSchemeName>(Appearance.getColorScheme());

  useEffect(() => {
    const sub = Appearance.addChangeListener(({ colorScheme }) => setSystem(colorScheme));
    return () => sub.remove();
  }, []);

  useEffect(() => {
    setMode(initialMode);
  }, [initialMode]);

  const theme = useMemo(() => buildTheme(mode, system), [mode, system]);

  const setThemeMode = (next: ThemeMode) => {
    setMode(next);
    onModeChange?.(next);
  };

  return (
    <ThemeContext.Provider value={{ theme, themeMode: mode, setThemeMode }}>
      {children}
    </ThemeContext.Provider>
  );
};

export function useTheme(): Theme {
  const ctx = useContext(ThemeContext);
  if (!ctx) {throw new Error('useTheme must be used within a ThemeProvider');}
  return ctx.theme;
}

export function useThemeMode(): { themeMode: ThemeMode; setThemeMode: (mode: ThemeMode) => void } {
  const ctx = useContext(ThemeContext);
  if (!ctx) {throw new Error('useThemeMode must be used within a ThemeProvider');}
  return { themeMode: ctx.themeMode, setThemeMode: ctx.setThemeMode };
}
