import React, { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Button, Card, ErrorState, Header } from '../components';
import { useTheme } from '../theme/ThemeProvider';
import { exportActivityCsv } from '../services/export/csvExport';
import type { ProfileStackParamList } from '../navigation/types';

type Nav = NativeStackNavigationProp<ProfileStackParamList, 'ExportData'>;

const CSV_COLUMNS = ['Date', 'Steps', 'Distance', 'Calories', 'Active Minutes', 'Goal', 'Goal Completed'];

export const ExportDataScreen: React.FC = () => {
  const navigation = useNavigation<Nav>();
  const { colors, spacing, typography } = useTheme();
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const onExport = async () => {
    setExporting(true);
    setError(null);
    setDone(false);
    try {
      await exportActivityCsv();
      setDone(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Export failed. Please try again.');
    } finally {
      setExporting(false);
    }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }} edges={['top']}>
      <Header title="Export Data" onBack={() => navigation.goBack()} />
      <ScrollView contentContainerStyle={{ padding: spacing.lg, paddingBottom: spacing.xxl }}>
        <Card>
          <Text style={{ color: colors.textPrimary, fontSize: typography.bodyLarge.fontSize, fontWeight: '700', marginBottom: spacing.xs }}>
            What gets exported
          </Text>
          <Text style={{ color: colors.textSecondary, fontSize: typography.body.fontSize, lineHeight: 21, marginBottom: spacing.sm }}>
            A CSV file with one row per day of recorded activity, containing:
          </Text>
          {CSV_COLUMNS.map((col) => (
            <Text key={col} style={{ color: colors.textSecondary, fontSize: typography.body.fontSize, marginBottom: 2 }}>
              {'• '}
              {col}
            </Text>
          ))}
        </Card>

        <View style={{ marginTop: spacing.lg }}>
          <Button title={done ? 'Exported' : 'Export'} onPress={onExport} loading={exporting} fullWidth />
        </View>

        {error ? (
          <View style={{ marginTop: spacing.md }}>
            <ErrorState title="Export failed" message={error} onRetry={onExport} />
          </View>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
};

export default ExportDataScreen;
