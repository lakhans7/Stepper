import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { BarChart, Card, EmptyState, ErrorState, Heatmap, LoadingState, SegmentedControl } from '../components';
import type { HeatmapCell } from '../components';
import { useTheme } from '../theme/ThemeProvider';
import { useAppStore } from '../store/useAppStore';
import { useMonthlyStats, useWeeklyStats, useYearlyStats } from '../hooks/useActivityData';
import { hasData } from '../domain/calculations';
import { addDaysLocal, addMonthsLocal, isToday, parseLocalDate, todayLocalDate, weekdayLabel } from '../domain/dates';
import { formatDayLabel, formatDistance, formatMonthLabel, formatPercent, formatSteps } from '../utils/formatters';
import type { StatsStackParamList } from '../navigation/types';
import type { DailyActivity, LocalDateString, MonthlyStats } from '../types/models';
import { DailyDetailBody } from './DailyDetailScreen';

type Period = 'day' | 'week' | 'month' | 'year';
type Nav = NativeStackNavigationProp<StatsStackParamList, 'Stats'>;

/** 0 = no data, 4 = goal achieved. Shared by the Month calendar and Year heatmap. */
function activityLevel(activity: DailyActivity): 0 | 1 | 2 | 3 | 4 {
  if (!hasData(activity)) {return 0;}
  if (activity.goalCompleted) {return 4;}
  const pct = activity.goal > 0 ? activity.steps / activity.goal : 0;
  if (pct >= 0.5) {return 3;}
  if (pct >= 0.25) {return 2;}
  return 1;
}

const StepperRow: React.FC<{ label: string; onPrev: () => void; onNext: () => void; nextDisabled?: boolean }> = ({
  label,
  onPrev,
  onNext,
  nextDisabled,
}) => {
  const { colors, spacing, typography, radii } = useTheme();
  return (
    <View style={[styles.stepperRow, { marginBottom: spacing.md }]}>
      <Pressable
        onPress={onPrev}
        accessibilityRole="button"
        accessibilityLabel="Previous"
        style={[styles.stepperButton, { backgroundColor: colors.surfaceAlt, borderRadius: radii.pill }]}
      >
        <Text style={{ color: colors.textPrimary, fontSize: 18 }}>{'‹'}</Text>
      </Pressable>
      <Text style={{ color: colors.textPrimary, fontSize: typography.h3.fontSize, fontWeight: typography.h3.fontWeight }}>
        {label}
      </Text>
      <Pressable
        onPress={onNext}
        disabled={nextDisabled}
        accessibilityRole="button"
        accessibilityLabel="Next"
        style={[styles.stepperButton, { backgroundColor: colors.surfaceAlt, borderRadius: radii.pill, opacity: nextDisabled ? 0.35 : 1 }]}
      >
        <Text style={{ color: colors.textPrimary, fontSize: 18 }}>{'›'}</Text>
      </Pressable>
    </View>
  );
};

const StatRow: React.FC<{ label: string; value: string }> = ({ label, value }) => {
  const { colors, spacing, typography } = useTheme();
  return (
    <View style={[styles.statRowLine, { paddingVertical: spacing.xs }]}>
      <Text style={{ color: colors.textSecondary, fontSize: typography.body.fontSize }}>{label}</Text>
      <Text style={{ color: colors.textPrimary, fontSize: typography.body.fontSize, fontWeight: '700' }}>{value}</Text>
    </View>
  );
};

const DayView: React.FC = () => {
  const [date, setDate] = useState<LocalDateString>(todayLocalDate());
  return (
    <View>
      <StepperRow
        label={formatDayLabel(date, 'long')}
        onPrev={() => setDate(addDaysLocal(date, -1))}
        onNext={() => setDate(addDaysLocal(date, 1))}
        nextDisabled={isToday(date)}
      />
      <DailyDetailBody date={date} />
    </View>
  );
};

const WeekView: React.FC<{ nav: Nav }> = ({ nav }) => {
  const { spacing } = useTheme();
  const [anchor, setAnchor] = useState<LocalDateString>(todayLocalDate());
  const { data, loading, error } = useWeeklyStats(anchor);
  const distanceUnit = useAppStore((s) => s.settings.distanceUnit);

  return (
    <View>
      <StepperRow
        label={data ? `${formatDayLabel(data.weekStart, 'short')} – ${formatDayLabel(data.weekEnd, 'short')}` : '—'}
        onPrev={() => setAnchor(addDaysLocal(anchor, -7))}
        onNext={() => setAnchor(addDaysLocal(anchor, 7))}
        nextDisabled={isToday(anchor) || anchor > todayLocalDate()}
      />
      <Card>
        {loading && !data ? (
          <LoadingState rows={2} />
        ) : error ? (
          <ErrorState message={error} />
        ) : data && data.days.some(hasData) ? (
          <BarChart
            data={data.days.map((d) => ({
              label: weekdayLabel(d.date, 'short').slice(0, 1),
              value: d.steps,
              highlight: isToday(d.date) ? 'today' : data.bestDay?.date === d.date ? 'best' : 'none',
              achieved: d.goalCompleted,
            }))}
            goal={data.days[0]?.goal}
            onBarPress={(i) => nav.navigate('DailyDetail', { date: data.days[i].date })}
            accessibilityLabel="Weekly steps"
          />
        ) : (
          <EmptyState icon="📊" title="No data for this week" />
        )}
      </Card>
      {data ? (
        <Card style={{ marginTop: spacing.md }}>
          <StatRow label="Weekly Average" value={`${formatSteps(data.averageSteps)} steps`} />
          <StatRow label="Goal Achievement" value={`${data.goalAchievedDays}/7`} />
          <StatRow label="Best Day" value={data.bestDay ? formatDayLabel(data.bestDay.date, 'short') : '--'} />
          <StatRow label="Total Distance" value={formatDistance(data.totalDistanceMeters, distanceUnit)} />
        </Card>
      ) : null}
    </View>
  );
};

const MonthView: React.FC<{ nav: Nav }> = ({ nav }) => {
  const { colors, spacing, radii, typography } = useTheme();
  const [monthAnchor, setMonthAnchor] = useState<LocalDateString>(`${todayLocalDate().slice(0, 7)}-01`);
  const parsed = parseLocalDate(monthAnchor);
  const year = parsed.getFullYear();
  const month = parsed.getMonth() + 1;
  const { data, loading, error } = useMonthlyStats(year, month);
  const distanceUnit = useAppStore((s) => s.settings.distanceUnit);

  const firstDow = parsed.getDay(); // 0 = Sunday
  const leadingBlanks = firstDow === 0 ? 6 : firstDow - 1;
  const isCurrentMonth = monthAnchor.slice(0, 7) === todayLocalDate().slice(0, 7);

  return (
    <View>
      <StepperRow
        label={formatMonthLabel(year, month)}
        onPrev={() => setMonthAnchor(addMonthsLocal(monthAnchor, -1))}
        onNext={() => setMonthAnchor(addMonthsLocal(monthAnchor, 1))}
        nextDisabled={isCurrentMonth}
      />
      {loading && !data ? (
        <LoadingState rows={4} height={40} />
      ) : error ? (
        <ErrorState message={error} />
      ) : data ? (
        <>
          <View style={styles.weekHeaderRow}>
            {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => (
              <Text key={i} style={[styles.cellText, { color: colors.textTertiary, fontSize: 12 }]}>
                {d}
              </Text>
            ))}
          </View>
          <View style={styles.grid}>
            {Array.from({ length: leadingBlanks }).map((_, i) => (
              <View key={`blank-${i}`} style={styles.cellWrap} />
            ))}
            {data.days.map((day) => {
              const level = activityLevel(day);
              const bg = level === 0 ? colors.surfaceAlt : level === 4 ? colors.success : colors.heatmapScale[level];
              const dayNum = parseLocalDate(day.date).getDate();
              return (
                <View key={day.date} style={styles.cellWrap}>
                  <Pressable
                    onPress={() => nav.navigate('DailyDetail', { date: day.date })}
                    accessibilityRole="button"
                    accessibilityLabel={`${formatDayLabel(day.date, 'long')}${level === 4 ? ', goal achieved' : level === 0 ? ', no data' : ''}`}
                    style={[
                      styles.cell,
                      {
                        backgroundColor: bg,
                        borderRadius: radii.sm,
                        borderWidth: isToday(day.date) ? 2 : 0,
                        borderColor: colors.accent,
                      },
                    ]}
                  >
                    <Text style={{ color: level >= 3 ? '#FFFFFF' : colors.textPrimary, fontSize: 13, fontWeight: '600' }}>
                      {dayNum}
                    </Text>
                  </Pressable>
                </View>
              );
            })}
          </View>
          <Card style={{ marginTop: spacing.lg }}>
            <StatRow label="Monthly Average" value={`${formatSteps(data.averageSteps)} steps`} />
            <StatRow label="Total Steps" value={formatSteps(data.totalSteps)} />
            <StatRow label="Total Distance" value={formatDistance(data.totalDistanceMeters, distanceUnit)} />
            <StatRow label="Best Day" value={data.bestDay ? formatDayLabel(data.bestDay.date, 'short') : '--'} />
            <StatRow label="Goal Completion Rate" value={formatPercent(data.goalCompletionRate * 100)} />
          </Card>
        </>
      ) : (
        <EmptyState icon="📅" title="No data for this month" />
      )}
      <Text style={{ color: colors.textTertiary, fontSize: typography.micro.fontSize, marginTop: spacing.sm }}>
        Colors show goal progress for each day: filled means the goal was reached, lighter tones mean partial activity.
      </Text>
    </View>
  );
};

const YearView: React.FC<{ nav: Nav }> = ({ nav }) => {
  const { spacing } = useTheme();
  const [year, setYear] = useState(new Date().getFullYear());
  const { data, loading, error } = useYearlyStats(year);
  const distanceUnit = useAppStore((s) => s.settings.distanceUnit);

  // Weeks are chunked sequentially from Jan 1 (not aligned to calendar week
  // boundaries) — a deliberate simplification for a full-year overview grid.
  const cells: HeatmapCell[] = data
    ? data.months.flatMap((m: MonthlyStats) => m.days.map((d) => ({ date: d.date, level: activityLevel(d) })))
    : [];

  return (
    <View>
      <StepperRow label={String(year)} onPrev={() => setYear(year - 1)} onNext={() => setYear(year + 1)} nextDisabled={year >= new Date().getFullYear()} />
      {loading && !data ? (
        <LoadingState rows={3} height={60} />
      ) : error ? (
        <ErrorState message={error} />
      ) : data && data.daysWithData > 0 ? (
        <>
          <Card>
            <Heatmap cells={cells} onCellPress={(date) => nav.navigate('DailyDetail', { date })} accessibilityLabel={`${year} activity heatmap`} />
          </Card>
          <Card style={{ marginTop: spacing.md }}>
            <StatRow label="Total Steps" value={formatSteps(data.totalSteps)} />
            <StatRow label="Average Daily" value={`${formatSteps(data.averageSteps)} steps`} />
            <StatRow label="Best Month" value={data.bestMonth ? formatMonthLabel(data.bestMonth.year, data.bestMonth.month) : '--'} />
            <StatRow label="Best Day" value={data.bestDay ? formatDayLabel(data.bestDay.date, 'short') : '--'} />
            <StatRow label="Total Distance" value={formatDistance(data.totalDistanceMeters, distanceUnit)} />
            <StatRow label="Total Calories" value={data.totalCalories ? `${Math.round(data.totalCalories).toLocaleString()} kcal` : '--'} />
            <StatRow label="Goal Achievement" value={formatPercent(data.goalAchievementRate * 100)} />
          </Card>
        </>
      ) : (
        <EmptyState icon="🗓️" title="No data for this year" message="Once activity syncs in, your year will fill in here." />
      )}
    </View>
  );
};

export const StatsScreen: React.FC = () => {
  const { colors, spacing, typography } = useTheme();
  const navigation = useNavigation<Nav>();
  const [period, setPeriod] = useState<Period>('week');

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]} edges={['top']}>
      <View style={{ paddingHorizontal: spacing.lg, paddingBottom: spacing.sm }}>
        <Text style={{ color: colors.textPrimary, fontSize: typography.h1.fontSize, fontWeight: typography.h1.fontWeight, marginBottom: spacing.md }}>
          Stats
        </Text>
        <SegmentedControl
          options={[
            { label: 'Day', value: 'day' },
            { label: 'Week', value: 'week' },
            { label: 'Month', value: 'month' },
            { label: 'Year', value: 'year' },
          ]}
          value={period}
          onChange={setPeriod}
          accessibilityLabel="Statistics period"
        />
      </View>
      <ScrollView contentContainerStyle={{ padding: spacing.lg, paddingBottom: spacing.xxl }}>
        {period === 'day' ? <DayView /> : null}
        {period === 'week' ? <WeekView nav={navigation} /> : null}
        {period === 'month' ? <MonthView nav={navigation} /> : null}
        {period === 'year' ? <YearView nav={navigation} /> : null}
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  stepperRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  stepperButton: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statRowLine: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  weekHeaderRow: {
    flexDirection: 'row',
    marginBottom: 6,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  cellWrap: {
    width: `${100 / 7}%`,
    aspectRatio: 1,
    padding: 3,
  },
  cellText: {
    width: `${100 / 7}%`,
    textAlign: 'center',
  },
  cell: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

export default StatsScreen;
