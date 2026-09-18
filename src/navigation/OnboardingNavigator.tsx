import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import type { OnboardingStackParamList } from './types';
import { WelcomeScreen } from '../screens/onboarding/WelcomeScreen';
import { TrackAutomaticallyScreen } from '../screens/onboarding/TrackAutomaticallyScreen';
import { SeeProgressScreen } from '../screens/onboarding/SeeProgressScreen';
import { SetGoalScreen } from '../screens/onboarding/SetGoalScreen';
import { ConnectHealthScreen } from '../screens/onboarding/ConnectHealthScreen';

const Stack = createNativeStackNavigator<OnboardingStackParamList>();

/**
 * The 5-step onboarding flow. Screens are only reachable forward via each
 * screen's own "Next"/"Get Started" action (no forward-skip), while the
 * native-stack back gesture/header lets the user step back freely.
 */
export const OnboardingNavigator: React.FC = () => {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false, gestureEnabled: true }}>
      <Stack.Screen name="Welcome" component={WelcomeScreen} />
      <Stack.Screen name="TrackAutomatically" component={TrackAutomaticallyScreen} />
      <Stack.Screen name="SeeProgress" component={SeeProgressScreen} />
      <Stack.Screen name="SetGoal" component={SetGoalScreen} />
      <Stack.Screen name="ConnectHealth" component={ConnectHealthScreen} options={{ gestureEnabled: false }} />
    </Stack.Navigator>
  );
};

export default OnboardingNavigator;
