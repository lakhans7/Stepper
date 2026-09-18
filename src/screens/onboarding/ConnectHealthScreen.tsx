import React from 'react';
import { SafeAreaView, StyleSheet } from 'react-native';
import { useTheme } from '../../theme/ThemeProvider';
import { useAppStore } from '../../store/useAppStore';
import { HealthPermissionBody } from '../HealthPermissionScreen';

/**
 * Final onboarding step. Renders the shared HealthPermissionBody directly
 * (rather than navigating to the routed HealthPermissionScreen) because this
 * step owns onboarding completion — connecting OR skipping both mark
 * onboarding done, and RootNavigator then swaps from the Onboarding stack to
 * Main automatically once `user.onboardingCompletedAt` is set, so no
 * explicit navigate('Main') call is needed here.
 */
export const ConnectHealthScreen: React.FC = () => {
  const { colors } = useTheme();
  const user = useAppStore((s) => s.user);
  const setUser = useAppStore((s) => s.setUser);

  const finishOnboarding = async () => {
    await setUser({
      name: user?.name ?? '',
      age: user?.age,
      heightCm: user?.heightCm,
      weightKg: user?.weightKg,
      sex: user?.sex,
      createdAt: user?.createdAt ?? new Date().toISOString(),
      onboardingCompletedAt: new Date().toISOString(),
    });
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <HealthPermissionBody onFinished={() => finishOnboarding()} onSkip={() => finishOnboarding()} />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});

export default ConnectHealthScreen;
