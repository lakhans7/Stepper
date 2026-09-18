import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../theme/ThemeProvider';

export interface StreakBadgeProps {
  currentStreak: number;
  compact?: boolean;
}

/** Flame-motif badge shown on Home when the current streak is meaningful (>= 2 days). */
export const StreakBadge: React.FC<StreakBadgeProps> = ({ currentStreak, compact = false }) => {
  const { colors, spacing, radii, typography } = useTheme();
  return (
    <View
      style={[
        styles.badge,
        {
          backgroundColor: colors.surfaceAlt,
          borderRadius: radii.pill,
          paddingVertical: compact ? spacing.xxs : spacing.xs,
          paddingHorizontal: compact ? spacing.sm : spacing.md,
        },
      ]}
      accessibilityLabel={`${currentStreak} day streak`}
    >
      <Text style={{ fontSize: compact ? 14 : 18, marginRight: spacing.xxs }}>{'\u{1F525}'}</Text>
      <Text
        style={{
          color: colors.textPrimary,
          fontSize: compact ? typography.caption.fontSize : typography.bodyLarge.fontSize,
          fontWeight: '700',
        }}
      >
        {currentStreak} day{currentStreak === 1 ? '' : 's'}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
  },
});
