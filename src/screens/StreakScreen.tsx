import React from 'react';
import { ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Card, EmptyState, ErrorState, Header, LoadingState } from '../components';
import { useTheme } from '../theme/ThemeProvider';
import { useStreak } from '../hooks/useActivityData';
import { formatDayLabel } from '../utils/formatters';
import type { ProfileStackParamList } from '../navigation/types';

type Nav = NativeStackNavigationProp<ProfileStackParamList, 'Streak'>;

export const StreakScreen: React.FC = () => {
  const navigation = useNavigation<Nav>();
  const { colors, spacing, typography } = useTheme();
  const { data, loading, error } = useStreak();

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }} edges={['top']}>
      <Header title="Streak" onBack={() => navigation.goBack()} />
      <ScrollView contentContainerStyle={{ padding: spacing.lg, paddingBottom: spacing.xxl }}>
        {loading && !data ? (
          <LoadingState rows={3} height={60} />
        ) : error ? (
          <ErrorState message={error} />
        ) : data ? (
          <>
            <Card style={{ alignItems: 'center', paddingVertical: spacing.xl }}>
              <Text style={{ fontSize: 64 }} accessibilityElementsHidden>
                {'\u{1F525}'}
              </Text>
              <Text
                style={{ color: colors.textPrimary, fontSize: typography.display.fontSize, fontWeight: typography.display.fontWeight, marginTop: spacing.sm }}
              >
                {data.currentStreak}
              </Text>
              <Text style={{ color: colors.textSecondary, fontSize: typography.bodyLarge.fontSize }}>
                day{data.currentStreak === 1 ? '' : 's'} current streak
              </Text>
            </Card>

            <View style={[{ flexDirection: 'row', marginTop: spacing.lg, gap: spacing.sm }]}>
              <Card style={{ flex: 1, alignItems: 'center' }}>
                <Text style={{ color: colors.textSecondary, fontSize: typography.caption.fontSize }}>Longest Streak</Text>
                <Text style={{ color: colors.textPrimary, fontSize: typography.h2.fontSize, fontWeight: typography.h2.fontWeight, marginTop: spacing.xxs }}>
                  {data.longestStreak}
                </Text>
              </Card>
              <Card style={{ flex: 1, alignItems: 'center' }}>
                <Text style={{ color: colors.textSecondary, fontSize: typography.caption.fontSize }}>Last Achieved</Text>
                <Text style={{ color: colors.textPrimary, fontSize: typography.h3.fontSize, fontWeight: typography.h3.fontWeight, marginTop: spacing.xxs }}>
                  {data.lastAchievedDate ? formatDayLabel(data.lastAchievedDate, 'short') : '--'}
                </Text>
              </Card>
            </View>

            <Text style={{ color: colors.textTertiary, fontSize: typography.caption.fontSize, marginTop: spacing.lg, lineHeight: 19 }}>
              A streak counts consecutive days your daily step goal was reached. Days with no health data recorded
              don't break your streak — they're simply skipped, since the source may not have synced yet.
            </Text>
          </>
        ) : (
          <EmptyState icon="🔥" title="No streak yet" message="Hit your daily goal to start one." />
        )}
      </ScrollView>
    </SafeAreaView>
  );
};

export default StreakScreen;
