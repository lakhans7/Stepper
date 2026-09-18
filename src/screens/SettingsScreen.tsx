import React, { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Card, Header, SegmentedControl } from '../components';
import { useTheme, useThemeMode } from '../theme/ThemeProvider';
import { useAppStore } from '../store/useAppStore';
import { wipeAllData } from '../services/storage/database';
import { APP_VERSION } from '../config/env';
import type { ProfileStackParamList } from '../navigation/types';
import type { DistanceUnit, ThemeMode } from '../types/models';

type Nav = NativeStackNavigationProp<ProfileStackParamList, 'Settings'>;

const NavRow: React.FC<{ label: string; onPress: () => void; destructive?: boolean; busy?: boolean }> = ({
  label,
  onPress,
  destructive,
  busy,
}) => {
  const { colors, spacing, typography } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      disabled={busy}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [styles.navRow, { paddingVertical: spacing.md, opacity: pressed || busy ? 0.6 : 1 }]}
    >
      <Text style={{ color: destructive ? colors.danger : colors.textPrimary, fontSize: typography.bodyLarge.fontSize }}>{label}</Text>
      {!destructive ? <Text style={{ color: colors.textTertiary, fontSize: 20 }}>{'›'}</Text> : null}
    </Pressable>
  );
};

export const SettingsScreen: React.FC = () => {
  const navigation = useNavigation<Nav>();
  const { colors, spacing, typography } = useTheme();
  const { themeMode, setThemeMode } = useThemeMode();
  const settings = useAppStore((s) => s.settings);
  const updateSetting = useAppStore((s) => s.updateSetting);
  const hydrate = useAppStore((s) => s.hydrate);
  const [deleting, setDeleting] = useState(false);

  const onDeleteData = () => {
    Alert.alert(
      'Delete Activity Data',
      'This permanently deletes all synced activity history, goals and sync status stored on this device. Your profile stays intact. This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            setDeleting(true);
            try {
              await wipeAllData();
              await hydrate();
              Alert.alert('Done', 'Your activity data has been deleted.');
            } catch {
              Alert.alert('Something went wrong', 'Could not delete data. Please try again.');
            } finally {
              setDeleting(false);
            }
          },
        },
      ],
    );
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }} edges={['top']}>
      <Header title="Settings" onBack={() => navigation.goBack()} />
      <ScrollView contentContainerStyle={{ padding: spacing.lg, paddingBottom: spacing.xxl }}>
        <Card style={{ paddingVertical: 0 }}>
          <NavRow label="Profile" onPress={() => navigation.navigate('Profile')} />
          <View style={[styles.divider, { backgroundColor: colors.border }]} />
          <NavRow label="Daily Goal" onPress={() => navigation.navigate('Goals')} />
          <View style={[styles.divider, { backgroundColor: colors.border }]} />
          <NavRow label="Connected Health" onPress={() => navigation.navigate('ConnectedHealth')} />
          <View style={[styles.divider, { backgroundColor: colors.border }]} />
          <NavRow label="Notifications" onPress={() => navigation.navigate('NotificationsSettings')} />
          <View style={[styles.divider, { backgroundColor: colors.border }]} />
          <NavRow label="Privacy" onPress={() => navigation.navigate('Privacy')} />
          <View style={[styles.divider, { backgroundColor: colors.border }]} />
          <NavRow label="Export Data" onPress={() => navigation.navigate('ExportData')} />
        </Card>

        <Text style={{ color: colors.textSecondary, fontSize: typography.caption.fontSize, marginTop: spacing.xl, marginBottom: spacing.sm }}>
          Appearance
        </Text>
        <Card>
          <SegmentedControl<ThemeMode>
            options={[
              { label: 'Light', value: 'light' },
              { label: 'Dark', value: 'dark' },
              { label: 'System', value: 'system' },
            ]}
            value={themeMode}
            onChange={setThemeMode}
            accessibilityLabel="Theme"
          />
        </Card>

        <Text style={{ color: colors.textSecondary, fontSize: typography.caption.fontSize, marginTop: spacing.xl, marginBottom: spacing.sm }}>
          Units
        </Text>
        <Card>
          <SegmentedControl<DistanceUnit>
            options={[
              { label: 'Kilometers', value: 'km' },
              { label: 'Miles', value: 'mi' },
            ]}
            value={settings.distanceUnit}
            onChange={(value) => updateSetting('distanceUnit', value)}
            accessibilityLabel="Distance unit"
          />
        </Card>

        <View style={{ marginTop: spacing.xl }}>
          <Card style={{ paddingVertical: 0 }}>
            <NavRow label={deleting ? 'Deleting…' : 'Delete Data'} onPress={onDeleteData} destructive busy={deleting} />
          </Card>
        </View>

        <View style={{ marginTop: spacing.xl, alignItems: 'center' }}>
          <Text style={{ color: colors.textPrimary, fontSize: typography.body.fontSize, fontWeight: '700' }}>Stepper</Text>
          <Text style={{ color: colors.textTertiary, fontSize: typography.caption.fontSize, marginTop: spacing.xxs }}>
            Your Easy Daily Steps Tracker · Version {APP_VERSION}
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  navRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  divider: {
    height: StyleSheet.hairlineWidth,
  },
});

export default SettingsScreen;
