import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../theme/ThemeProvider';
import { Button } from './Button';

export interface EmptyStateProps {
  icon?: string;
  title: string;
  message?: string;
  actionLabel?: string;
  onAction?: () => void;
}

/** "No data yet" placeholder — used contextually inside screens, not as a routed screen. */
export const EmptyState: React.FC<EmptyStateProps> = ({ icon = '○', title, message, actionLabel, onAction }) => {
  const { colors, spacing, typography } = useTheme();
  return (
    <View style={styles.container} accessibilityRole="text">
      <Text style={{ fontSize: 40, color: colors.textTertiary, marginBottom: spacing.sm }}>{icon}</Text>
      <Text
        style={{ color: colors.textPrimary, fontSize: typography.h3.fontSize, fontWeight: typography.h3.fontWeight, textAlign: 'center' }}
      >
        {title}
      </Text>
      {message ? (
        <Text
          style={{
            color: colors.textSecondary,
            fontSize: typography.body.fontSize,
            textAlign: 'center',
            marginTop: spacing.xxs,
          }}
        >
          {message}
        </Text>
      ) : null}
      {actionLabel && onAction ? (
        <View style={{ marginTop: spacing.md }}>
          <Button title={actionLabel} onPress={onAction} variant="primary" />
        </View>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 32,
    paddingHorizontal: 24,
  },
});
