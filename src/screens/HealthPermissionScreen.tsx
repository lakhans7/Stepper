import React, { useState } from 'react';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Platform, SafeAreaView, StyleSheet, Text, View } from 'react-native';
import { Button, Header } from '../components';
import { useTheme } from '../theme/ThemeProvider';
import { getDailyGoalSteps, useAppStore } from '../store/useAppStore';
import { connectHealthSource } from '../services/health/healthSyncService';
import type { PermissionState } from '../types/models';
import type { HomeStackParamList } from '../navigation/types';

const PLATFORM_EXPLAINER =
  Platform.OS === 'ios'
    ? 'Apple Health securely stores your steps, distance and calories on this device, and Stepper reads from it with your permission.'
    : 'Health Connect is Android’s on-device hub for health data, and Stepper reads your steps from it with your permission.';

export interface HealthPermissionBodyProps {
  /** Called once a connect attempt has resolved, whatever the resulting PermissionState. */
  onFinished: (state: PermissionState) => void;
  /** When provided, a secondary "Skip for now" action is shown. */
  onSkip?: () => void;
}

/**
 * The reusable guts of the health-connect prompt. Both onboarding's
 * ConnectHealthScreen and the routed HealthPermissionScreen below render
 * this same body, so the explanation and connect flow only exist once.
 */
export const HealthPermissionBody: React.FC<HealthPermissionBodyProps> = ({ onFinished, onSkip }) => {
  const { colors, spacing, typography } = useTheme();
  const [connecting, setConnecting] = useState(false);
  const [deniedMessage, setDeniedMessage] = useState<string | null>(null);
  const refreshHealthSource = useAppStore((s) => s.refreshHealthSource);

  const onConnect = async () => {
    setConnecting(true);
    setDeniedMessage(null);
    try {
      const goalSteps = getDailyGoalSteps();
      const state = await connectHealthSource(goalSteps);
      await refreshHealthSource();
      if (state !== 'authorized') {
        setDeniedMessage(
          state === 'denied'
            ? 'Permission was denied. You can grant it later from Settings.'
            : 'Health data is not available on this device.',
        );
      }
      onFinished(state);
    } finally {
      setConnecting(false);
    }
  };

  return (
    <View style={styles.content}>
      <Text style={styles.icon} accessibilityElementsHidden>
        {'❤️'}
      </Text>
      <Text
        style={{
          color: colors.textPrimary,
          fontSize: typography.h2.fontSize,
          fontWeight: typography.h2.fontWeight,
          textAlign: 'center',
          marginTop: spacing.lg,
        }}
      >
        Connect Health Data
      </Text>
      <Text
        style={{
          color: colors.textSecondary,
          fontSize: typography.bodyLarge.fontSize,
          textAlign: 'center',
          marginTop: spacing.sm,
          lineHeight: 24,
        }}
      >
        {PLATFORM_EXPLAINER}
      </Text>
      {deniedMessage ? (
        <Text style={{ color: colors.warning, fontSize: typography.caption.fontSize, textAlign: 'center', marginTop: spacing.md }}>
          {deniedMessage}
        </Text>
      ) : null}
      <View style={{ width: '100%', marginTop: spacing.xl }}>
        <Button title="Connect Health Data" onPress={onConnect} loading={connecting} fullWidth />
        {onSkip ? (
          <View style={{ marginTop: spacing.sm }}>
            <Button title="Skip for now" onPress={onSkip} variant="ghost" fullWidth />
          </View>
        ) : null}
      </View>
    </View>
  );
};

type Nav = NativeStackNavigationProp<HomeStackParamList, 'HealthPermission'>;

/**
 * Routed destination pushed from the Home "connect health" banner and from
 * ConnectedHealthScreen's "Connect" button (e.g. after a user skipped
 * onboarding, or revoked OS permission and wants to try again). Deliberately
 * NOT duplicated as a separate onboarding screen — onboarding's
 * ConnectHealthScreen renders HealthPermissionBody directly instead of
 * navigating here, since it needs its own "finish onboarding" footer.
 */
const HealthPermissionScreen: React.FC = () => {
  const { colors } = useTheme();
  const navigation = useNavigation<Nav>();

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <Header title="Health Data" onBack={() => navigation.goBack()} />
      <HealthPermissionBody onFinished={() => navigation.goBack()} />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
  },
  icon: {
    fontSize: 56,
  },
});

export default HealthPermissionScreen;
