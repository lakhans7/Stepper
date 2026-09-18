import React from 'react';
import { ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Card, Header } from '../components';
import { useTheme } from '../theme/ThemeProvider';
import { useAppStore } from '../store/useAppStore';
import { requestNotificationPermission } from '../services/notifications/notificationService';
import type { ProfileStackParamList } from '../navigation/types';
import type { AppSettings } from '../types/models';

type Nav = NativeStackNavigationProp<ProfileStackParamList, 'NotificationsSettings'>;

const ToggleRow: React.FC<{ label: string; caption: string; value: boolean; onChange: (v: boolean) => void; disabled?: boolean }> = ({
  label,
  caption,
  value,
  onChange,
  disabled,
}) => {
  const { colors, spacing, typography } = useTheme();
  return (
    <View style={[styles.row, { paddingVertical: spacing.md, opacity: disabled ? 0.5 : 1 }]}>
      <View style={{ flex: 1, marginRight: spacing.md }}>
        <Text style={{ color: colors.textPrimary, fontSize: typography.bodyLarge.fontSize }}>{label}</Text>
        <Text style={{ color: colors.textTertiary, fontSize: typography.caption.fontSize, marginTop: 2 }}>{caption}</Text>
      </View>
      <Switch
        value={value}
        onValueChange={onChange}
        disabled={disabled}
        trackColor={{ false: colors.border, true: colors.accent }}
        thumbColor="#FFFFFF"
        accessibilityLabel={label}
        accessibilityRole="switch"
      />
    </View>
  );
};

/**
 * The actual scheduling logic lives in src/services/notifications/ — this
 * screen only wires the settings toggles, requesting OS notification
 * permission the moment the user turns the master toggle on.
 */
export const NotificationsSettingsScreen: React.FC = () => {
  const navigation = useNavigation<Nav>();
  const { colors, spacing } = useTheme();
  const settings = useAppStore((s) => s.settings);
  const updateSetting = useAppStore((s) => s.updateSetting);

  const set = <K extends keyof AppSettings>(key: K, value: AppSettings[K]) => updateSetting(key, value);

  const onToggleMaster = async (value: boolean) => {
    if (value) {
      await requestNotificationPermission();
    }
    await set('notificationsEnabled', value);
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }} edges={['top']}>
      <Header title="Notifications" onBack={() => navigation.goBack()} />
      <ScrollView contentContainerStyle={{ padding: spacing.lg, paddingBottom: spacing.xxl }}>
        <Card style={{ paddingVertical: 0 }}>
          <ToggleRow
            label="Notifications"
            caption="Allow Stepper to send you activity notifications"
            value={settings.notificationsEnabled}
            onChange={onToggleMaster}
          />
        </Card>

        <View style={{ marginTop: spacing.lg }}>
          <Card style={{ paddingVertical: 0 }}>
            <ToggleRow
              label="Goal Reminders"
              caption="A reminder if you haven't hit your goal yet"
              value={settings.goalReminderEnabled}
              onChange={(v) => set('goalReminderEnabled', v)}
              disabled={!settings.notificationsEnabled}
            />
            <View style={[styles.divider, { backgroundColor: colors.border }]} />
            <ToggleRow
              label="Goal Achieved"
              caption="Celebrate when you hit your daily goal"
              value={settings.goalAchievedNotificationEnabled}
              onChange={(v) => set('goalAchievedNotificationEnabled', v)}
              disabled={!settings.notificationsEnabled}
            />
            <View style={[styles.divider, { backgroundColor: colors.border }]} />
            <ToggleRow
              label="Inactivity Nudge"
              caption="A gentle nudge on a quiet day"
              value={settings.inactivityNudgeEnabled}
              onChange={(v) => set('inactivityNudgeEnabled', v)}
              disabled={!settings.notificationsEnabled}
            />
          </Card>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  divider: {
    height: StyleSheet.hairlineWidth,
  },
});

export default NotificationsSettingsScreen;
