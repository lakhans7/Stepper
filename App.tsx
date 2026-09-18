/**
 * Stepper — Your Easy Daily Steps Tracker
 * @format
 */

import React from 'react';
import { StatusBar } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { NavigationContainer, DefaultTheme, DarkTheme } from '@react-navigation/native';

import { ThemeProvider, useTheme } from './src/theme/ThemeProvider';
import { useAppStore } from './src/store/useAppStore';
import RootNavigator from './src/navigation/RootNavigator';

function NavigationChrome(): React.JSX.Element {
  const theme = useTheme();
  const navTheme = theme.resolvedScheme === 'dark' ? DarkTheme : DefaultTheme;

  return (
    <NavigationContainer
      theme={{
        ...navTheme,
        colors: {
          ...navTheme.colors,
          background: theme.colors.background,
          card: theme.colors.surface,
          text: theme.colors.textPrimary,
          border: theme.colors.border,
          primary: theme.colors.accent,
        },
      }}>
      <StatusBar barStyle={theme.resolvedScheme === 'dark' ? 'light-content' : 'dark-content'} />
      <RootNavigator />
    </NavigationContainer>
  );
}

function App(): React.JSX.Element {
  // Hydration itself is triggered by RootNavigator (it's the component that
  // gates Splash/Onboarding/Main on `hydrated`); this component only needs
  // to read `settings` reactively, which zustand keeps in sync regardless
  // of which component initiated the hydrate() call.
  const settings = useAppStore((s) => s.settings);
  const updateSetting = useAppStore((s) => s.updateSetting);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <ThemeProvider
          initialMode={settings.themeMode}
          onModeChange={(mode) => updateSetting('themeMode', mode)}>
          <NavigationChrome />
        </ThemeProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

export default App;
