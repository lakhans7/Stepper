import React, { useState } from 'react';
import { Platform, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Button, Card, Header } from '../components';
import { useTheme } from '../theme/ThemeProvider';
import { getDailyGoalSteps, useAppStore } from '../store/useAppStore';
import { syncRecentActivity } from '../services/health/healthSyncService';
import type { ProfileStackParamList } from '../navigation/types';

type Nav = NativeStackNavigationProp<ProfileStackParamList, 'ConnectedHealth'>;

function formatTimestamp(iso: string | null | undefined): string {
  if (!iso) {return 'Never';}
  return new Date(iso).toLocaleString();
}

export const ConnectedHealthScreen: React.FC = () => {
  const navigation = useNavigation<Nav>();
  const { colors, spacing, typography } = useTheme();
  const healthSource = useAppStore((s) => s.healthSource);
  const syncStatus = useAppStore((s) => s.syncStatus);
  const refreshSyncStatus = useAppStore((s) => s.refreshSyncStatus);
  const [syncing, setSyncing] = useState(false);

  const statusLabel = !healthSource
    ? 'Checking…'
    : !healthSource.isAvailable
      ? 'Unavailable'
      : healthSource.isAuthorized
        ? syncStatus?.state === 'syncing'
          ? 'Syncing'
          : 'Connected'
        : 'Permission required';

  const statusColor =
    statusLabel === 'Connected' || statusLabel === 'Syncing'
      ? colors.success
      : statusLabel === 'Permission required'
        ? colors.warning
        : colors.textTertiary;

  const onSyncNow = async () => {
    setSyncing(true);
    try {
      await syncRecentActivity(getDailyGoalSteps(), 7);
      await refreshSyncStatus();
    } finally {
      setSyncing(false);
    }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }} edges={['top']}>
      <Header title="Connected Health" onBack={() => navigation.goBack()} />
      <ScrollView contentContainerStyle={{ padding: spacing.lg, paddingBottom: spacing.xxl }}>
        <Card>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <Text style={{ color: colors.textPrimary, fontSize: typography.h3.fontSize, fontWeight: typography.h3.fontWeight }}>
              {healthSource?.displayName ?? (Platform.OS === 'ios' ? 'Apple Health' : 'Health Connect')}
            </Text>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: statusColor, marginRight: 6 }} />
              <Text style={{ color: statusColor, fontSize: typography.caption.fontSize, fontWeight: '700' }}>{statusLabel}</Text>
            </View>
          </View>
          <Text style={{ color: colors.textTertiary, fontSize: typography.caption.fontSize, marginTop: spacing.sm }}>
            Last synced: {formatTimestamp(syncStatus?.lastSyncedAt)}
          </Text>
          {syncStatus?.state === 'error' && syncStatus.lastErrorMessage ? (
            <Text style={{ color: colors.danger, fontSize: typography.caption.fontSize, marginTop: spacing.xs }}>
              {syncStatus.lastErrorMessage}
            </Text>
          ) : null}
        </Card>

        <View style={{ marginTop: spacing.lg, gap: spacing.sm }}>
          {!healthSource?.isAuthorized ? (
            <Button title="Connect" onPress={() => navigation.navigate('HealthPermission')} fullWidth />
          ) : (
            <Button title="Sync Now" onPress={onSyncNow} loading={syncing} variant="secondary" fullWidth />
          )}
        </View>

        <Card style={{ marginTop: spacing.xl }}>
          <Text style={{ color: colors.textPrimary, fontSize: typography.bodyLarge.fontSize, fontWeight: '700', marginBottom: spacing.xs }}>
            About disconnecting
          </Text>
          <Text style={{ color: colors.textSecondary, fontSize: typography.body.fontSize, lineHeight: 21 }}>
            Stepper cannot programmatically revoke {Platform.OS === 'ios' ? 'Apple Health' : 'Health Connect'} permissions
            it was granted — that's a platform restriction, not a Stepper limitation. To stop sharing data, open{' '}
            {Platform.OS === 'ios' ? 'Settings › Privacy & Security › Health › Stepper' : "your device's Health Connect app settings"}{' '}
            and revoke access there directly.
          </Text>
        </Card>
      </ScrollView>
    </SafeAreaView>
  );
};

export default ConnectedHealthScreen;
