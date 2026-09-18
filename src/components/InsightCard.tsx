import React from 'react';
import { Text, View } from 'react-native';
import { useTheme } from '../theme/ThemeProvider';
import type { Insight } from '../types/models';
import { Card } from './Card';

const ICON_BY_KIND: Record<Insight['kind'], string> = {
  week_over_week: '\u{1F4C8}', // chart increasing
  best_weekday: '⭐', // star
  goal_streak: '\u{1F525}', // fire
  monthly_trend: '\u{1F4C5}', // calendar
  goal_progress_nudge: '\u{1F3AF}', // target
  personal_best: '\u{1F3C6}', // trophy
};

export interface InsightCardProps {
  insight: Insight;
}

export const InsightCard: React.FC<InsightCardProps> = ({ insight }) => {
  const { colors, spacing, typography } = useTheme();
  return (
    <Card style={{ flexDirection: 'row', alignItems: 'flex-start' }} accessibilityLabel={insight.message}>
      <Text style={{ fontSize: 22, marginRight: spacing.sm }}>{ICON_BY_KIND[insight.kind] ?? '✨'}</Text>
      <View style={{ flex: 1 }}>
        <Text style={{ color: colors.textPrimary, fontSize: typography.body.fontSize, lineHeight: 21 }}>
          {insight.message}
        </Text>
      </View>
    </Card>
  );
};
