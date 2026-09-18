import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { BarChart, Card, EmptyState, ErrorState, Header, LoadingState, StatTile } from '../components';
import { useTheme } from '../theme/ThemeProvider';
import { useAppStore } from '../store/useAppStore';
import { useDailyActivity } from '../hooks/useActivityData';
import { goalPercentage } from '../domain/calculations';
import { todayLocalDate } from '../domain/dates';
import { formatActiveMinutes, formatCalories, formatDayLabel, formatDistance, formatSteps } from '../utils/formatters';
import type { DailyDetailParams, HomeStackParamList } from '../navigation/types';
import type { LocalDateString } from '../types/models';

export interface DailyDetailBodyProps {
  date: LocalDateString;
}

/**
 * The full single-day breakdown, extracted from the routed screen so
 * StatsScreen's Day view can embed the same content alongside its own date
 * stepper instead of duplicating the layout.
 */
export const DailyDetailBody: React.FC<DailyDetailBodyProps> = ({ date }) => {
  const { colors, spacing, typography } = useTheme();
  const settings = useAppStore((s) => s.settings);
  const { data, loading, error } = useDailyActivity(date);

  if (loading && !data) {
    return <LoadingState rows={4} height={60} />;
  }
  if (error) {
    return <ErrorState message={error} />;
  }
  if (!data) {
    return <EmptyState icon="📅" title="No data" message="Nothing recorded for this day yet." />;
  }

  const percent = goalPercentage(data.steps, data.goal);
  const hasHourly = data.hourly !== null && data.hourly.length > 0;

  return (
    <View>
      <View style={{ alignItems: 'center', marginBottom: spacing.lg }}>
        <Text style={{ color: colors.textPrimary, fontSize: typography.display.fontSize, fontWeight: typography.display.fontWeight }}>
          {formatSteps(data.steps)}
        </Text>
        <Text style={{ color: colors.textSecondary, fontSize: typography.bodyLarge.fontSize, marginTop: spacing.xxs }}>
          steps · {percent}% of {formatSteps(data.goal)} goal
          {data.goalCompleted ? ' · Achieved' : ''}
        </Text>
      </View>

      <View style={[styles.statRow, { gap: spacing.sm }]}>
        <StatTile label="Distance" value={formatDistance(data.distanceMeters, settings.distanceUnit)} />
        <StatTile label="Calories" value={formatCalories(data.calories)} />
        <StatTile label="Active Time" value={formatActiveMinutes(data.activeMinutes)} />
      </View>

      <Text
        style={{
          color: colors.textPrimary,
          fontSize: typography.h3.fontSize,
          fontWeight: typography.h3.fontWeight,
          marginTop: spacing.xl,
          marginBottom: spacing.sm,
        }}
      >
        Hourly Breakdown
      </Text>
      <Card>
        {hasHourly ? (
          <BarChart
            data={Array.from({ length: 24 }, (_, hour) => {
              const bucket = data.hourly!.find((h) => h.hour === hour);
              return { label: String(hour), value: bucket?.steps ?? 0 };
            })}
            accessibilityLabel="Hourly steps"
          />
        ) : (
          <EmptyState icon="🕐" title="No hourly data" message="Hourly steps aren't available for this day." />
        )}
      </Card>
    </View>
  );
};

type Nav = NativeStackNavigationProp<HomeStackParamList, 'DailyDetail'>;
type Route = RouteProp<{ DailyDetail: DailyDetailParams }, 'DailyDetail'>;

const DailyDetailScreen: React.FC = () => {
  const { colors, spacing } = useTheme();
  const navigation = useNavigation<Nav>();
  const route = useRoute<Route>();
  const date = route.params?.date ?? todayLocalDate();

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]} edges={['top']}>
      <Header title={formatDayLabel(date, 'long')} onBack={() => navigation.goBack()} />
      <ScrollView contentContainerStyle={{ padding: spacing.lg, paddingBottom: spacing.xxl }}>
        <DailyDetailBody date={date} />
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  statRow: {
    flexDirection: 'row',
  },
});

export default DailyDetailScreen;
