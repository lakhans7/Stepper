import React from 'react';
import { ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Card, ComparisonRow, EmptyState, InsightCard, LoadingState } from '../components';
import { useTheme } from '../theme/ThemeProvider';
import { useInsights, useMonthOverMonthComparison } from '../hooks/useInsights';
import { formatSteps } from '../utils/formatters';

/**
 * Insights and Stats both surface "no data" and "loading" conditions inline
 * with EmptyState/LoadingState rather than as separate routed screens — see
 * the same decision noted on HomeScreen.
 */
export const InsightsScreen: React.FC = () => {
  const { colors, spacing, typography } = useTheme();
  const { insights, loading } = useInsights();
  const { comparison, loading: comparisonLoading } = useMonthOverMonthComparison();

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }} edges={['top']}>
      <ScrollView contentContainerStyle={{ padding: spacing.lg, paddingBottom: spacing.xxl }}>
        <Text style={{ color: colors.textPrimary, fontSize: typography.h1.fontSize, fontWeight: typography.h1.fontWeight, marginBottom: spacing.lg }}>
          Insights
        </Text>

        {loading ? (
          <LoadingState rows={3} height={70} />
        ) : insights.length === 0 ? (
          <Card>
            <EmptyState
              icon="✨"
              title="Not enough history yet"
              message="Keep syncing your activity — insights appear once Stepper has a few weeks of data to compare."
            />
          </Card>
        ) : (
          <View style={{ gap: spacing.sm }}>
            {insights.map((insight) => (
              <InsightCard key={insight.id} insight={insight} />
            ))}
          </View>
        )}

        <Text
          style={{
            color: colors.textPrimary,
            fontSize: typography.h3.fontSize,
            fontWeight: typography.h3.fontWeight,
            marginTop: spacing.xl,
            marginBottom: spacing.sm,
          }}
        >
          This Month vs Last Month
        </Text>
        <Card>
          {comparisonLoading && !comparison ? (
            <LoadingState rows={4} />
          ) : comparison ? (
            <View>
              <ComparisonRow
                label="Steps"
                changePct={comparison.stepsChangePct}
                valueLabel={`${formatSteps(comparison.currentSteps)} vs ${formatSteps(comparison.previousSteps)}`}
              />
              <ComparisonRow label="Distance" changePct={comparison.distanceChangePct} />
              <ComparisonRow label="Calories" changePct={comparison.caloriesChangePct} />
              <ComparisonRow label="Goal Completion" changePct={comparison.goalCompletionChangePct} />
            </View>
          ) : (
            <EmptyState icon="📆" title="Nothing to compare yet" />
          )}
        </Card>
      </ScrollView>
    </SafeAreaView>
  );
};

export default InsightsScreen;
