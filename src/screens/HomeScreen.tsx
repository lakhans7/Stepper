import React from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { BarChart, Card, EmptyState, ErrorState, LoadingState, ProgressRing, StatTile, StreakBadge } from '../components';
import { useTheme } from '../theme/ThemeProvider';
import { useAppStore } from '../store/useAppStore';
import { useStreak, useTodayActivity, useWeeklyStats } from '../hooks/useActivityData';
import { useCountUp } from '../hooks/useCountUp';
import { goalPercentage } from '../domain/calculations';
import { isToday, todayLocalDate, weekdayLabel } from '../domain/dates';
import { formatActiveMinutes, formatCalories, formatDistance, formatSteps } from '../utils/formatters';
import type { HomeStackParamList } from '../navigation/types';

type Nav = NativeStackNavigationProp<HomeStackParamList, 'Home'>;

function greeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) {return 'Good Morning';}
  if (hour < 18) {return 'Good Afternoon';}
  return 'Good Evening';
}

export const HomeScreen: React.FC = () => {
  const { colors, spacing, typography } = useTheme();
  const navigation = useNavigation<Nav>();
  const user = useAppStore((s) => s.user);
  const settings = useAppStore((s) => s.settings);
  const healthSource = useAppStore((s) => s.healthSource);
  const today = useTodayActivity();
  const week = useWeeklyStats(todayLocalDate());
  const streak = useStreak();

  const steps = today.data?.steps ?? 0;
  const goal = today.data?.goal ?? 10000;
  const animatedSteps = useCountUp(steps);
  const percent = goalPercentage(steps, goal);

  const showConnectBanner = healthSource && !healthSource.isAuthorized;

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]} edges={['top']}>
      <ScrollView
        contentContainerStyle={{ padding: spacing.lg, paddingBottom: spacing.xxl }}
        refreshControl={<RefreshControl refreshing={today.loading} onRefresh={today.refresh} tintColor={colors.accent} />}
      >
        <Text style={{ color: colors.textSecondary, fontSize: typography.bodyLarge.fontSize }}>
          {greeting()}, {user?.name?.trim() || 'there'}
        </Text>

        {showConnectBanner ? (
          <Card style={{ marginTop: spacing.md }} accessibilityLabel="Connect your health data">
            <EmptyState
              icon="🔗"
              title="Connect your health data"
              message="Authorize Apple Health or Health Connect so Stepper can show your real activity."
              actionLabel="Connect"
              onAction={() => navigation.navigate('HealthPermission')}
            />
          </Card>
        ) : null}

        {today.loading && !today.data ? (
          <View style={{ marginTop: spacing.xl }}>
            <LoadingState rows={1} height={220} />
          </View>
        ) : today.error ? (
          <ErrorState message={today.error} onRetry={today.refresh} />
        ) : (
          <View style={{ alignItems: 'center', marginTop: spacing.xl }}>
            <ProgressRing progress={goal > 0 ? steps / goal : 0} accessibilityLabel={`${steps} of ${goal} steps`}>
              <Text
                style={{ color: colors.textPrimary, fontSize: typography.display.fontSize, fontWeight: typography.display.fontWeight }}
                accessibilityElementsHidden
              >
                {formatSteps(animatedSteps)}
              </Text>
              <Text style={{ color: colors.textSecondary, fontSize: typography.body.fontSize }}>of {formatSteps(goal)} steps</Text>
            </ProgressRing>
            <Text style={{ color: colors.textSecondary, fontSize: typography.bodyLarge.fontSize, marginTop: spacing.sm }}>
              {percent}% of daily goal
            </Text>
            {streak.data && streak.data.currentStreak >= 2 ? (
              <View style={{ marginTop: spacing.md }}>
                <StreakBadge currentStreak={streak.data.currentStreak} />
              </View>
            ) : null}
          </View>
        )}

        <View style={[styles.statRow, { marginTop: spacing.xl, gap: spacing.sm }]}>
          <StatTile label="Distance" value={formatDistance(today.data?.distanceMeters, settings.distanceUnit)} />
          <StatTile label="Calories" value={formatCalories(today.data?.calories)} />
          <StatTile label="Active Time" value={formatActiveMinutes(today.data?.activeMinutes)} />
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
          This Week
        </Text>
        <Card>
          {week.loading && !week.data ? (
            <LoadingState rows={2} />
          ) : week.error ? (
            <ErrorState message={week.error} onRetry={() => undefined} />
          ) : week.data ? (
            <BarChart
              data={week.data.days.map((d) => ({
                label: weekdayLabel(d.date, 'short').slice(0, 1),
                value: d.steps,
                highlight: isToday(d.date) ? 'today' : 'none',
                achieved: d.goalCompleted,
              }))}
              goal={goal}
              onBarPress={(i) => navigation.navigate('DailyDetail', { date: week.data!.days[i].date })}
              accessibilityLabel="This week's steps"
            />
          ) : (
            <EmptyState icon="📊" title="No data yet" message="Your weekly activity will appear here once it syncs." />
          )}
        </Card>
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

export default HomeScreen;
