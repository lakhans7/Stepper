import React from 'react';
import { ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Platform } from 'react-native';
import { Card, Header } from '../components';
import { useTheme } from '../theme/ThemeProvider';
import type { ProfileStackParamList } from '../navigation/types';

type Nav = NativeStackNavigationProp<ProfileStackParamList, 'Privacy'>;

const Section: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => {
  const { colors, spacing, typography } = useTheme();
  return (
    <Card style={{ marginBottom: spacing.md }}>
      <Text style={{ color: colors.textPrimary, fontSize: typography.bodyLarge.fontSize, fontWeight: '700', marginBottom: spacing.xs }}>
        {title}
      </Text>
      <Text style={{ color: colors.textSecondary, fontSize: typography.body.fontSize, lineHeight: 21 }}>{children}</Text>
    </Card>
  );
};

/** Static but accurate privacy copy — no third-party analytics, everything below reflects the real on-device architecture. */
export const PrivacyScreen: React.FC = () => {
  const navigation = useNavigation<Nav>();
  const { colors, spacing } = useTheme();

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }} edges={['top']}>
      <Header title="Privacy" onBack={() => navigation.goBack()} />
      <ScrollView contentContainerStyle={{ padding: spacing.lg, paddingBottom: spacing.xxl }}>
        <Section title="Your data stays on this device">
          Stepper stores your steps, distance, calories and active minutes in a local SQLite database on your phone.
          Nothing is uploaded to a server — there is no Stepper backend that your health data ever passes through.
        </Section>
        <Section title={Platform.OS === 'ios' ? 'Why Stepper reads Apple Health' : 'Why Stepper reads Health Connect'}>
          {Platform.OS === 'ios'
            ? 'Stepper requests read access to step count, distance and active energy from Apple Health so it can show your real daily activity. It never writes data back to Health, and access can be reviewed or revoked any time in Settings › Privacy & Security › Health.'
            : 'Stepper requests read access to step count, distance and active energy from Health Connect so it can show your real daily activity. It never writes data back, and access can be reviewed or revoked any time in the Health Connect app.'}
        </Section>
        <Section title="No third-party analytics on health data">
          Stepper does not send your steps, distance, calories, or any other health metric to third-party analytics,
          advertising, or tracking services. Your activity history is yours alone.
        </Section>
        <Section title="Exporting your data">
          You can export a CSV of your own activity history at any time from Settings › Export Data. That file is
          generated and shared entirely on-device, through your phone's own share sheet.
        </Section>
        <View style={{ height: spacing.sm }} />
      </ScrollView>
    </SafeAreaView>
  );
};

export default PrivacyScreen;
