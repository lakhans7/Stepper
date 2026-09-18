import React, { useEffect } from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import type { RootStackParamList } from './types';
import { useAppStore } from '../store/useAppStore';
import SplashScreen from '../screens/SplashScreen';
import OnboardingNavigator from './OnboardingNavigator';
import MainTabNavigator from './MainTabNavigator';

const Stack = createNativeStackNavigator<RootStackParamList>();

/**
 * Assumes it already renders inside NavigationContainer + ThemeProvider +
 * SafeAreaProvider (wired by App.tsx). Swaps Splash -> Onboarding -> Main by
 * conditionally registering exactly one top-level screen, which is the
 * standard React Navigation pattern for auth/onboarding-gated flows and
 * gives a clean reset (no back-stack) at each transition.
 */
export const RootNavigator: React.FC = () => {
  const hydrated = useAppStore((s) => s.hydrated);
  const user = useAppStore((s) => s.user);
  const hydrate = useAppStore((s) => s.hydrate);

  useEffect(() => {
    if (!hydrated) {
      hydrate();
    }
  }, [hydrated, hydrate]);

  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      {!hydrated ? (
        <Stack.Screen name="Splash" component={SplashScreen} />
      ) : !user?.onboardingCompletedAt ? (
        <Stack.Screen name="Onboarding" component={OnboardingNavigator} />
      ) : (
        <Stack.Screen name="Main" component={MainTabNavigator} />
      )}
    </Stack.Navigator>
  );
};

export default RootNavigator;
