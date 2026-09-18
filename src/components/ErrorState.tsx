import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../theme/ThemeProvider';
import { Button } from './Button';

export interface ErrorStateProps {
  title?: string;
  message?: string;
  onRetry?: () => void;
}

/** Load-failure placeholder with a retry action — used contextually inside screens. */
export const ErrorState: React.FC<ErrorStateProps> = ({ title = 'Something went wrong', message, onRetry }) => {
  const { colors, spacing, typography } = useTheme();
  return (
    <View style={styles.container} accessibilityRole="alert">
      <Text style={{ fontSize: 40, color: colors.danger, marginBottom: spacing.sm }}>!</Text>
      <Text
        style={{ color: colors.textPrimary, fontSize: typography.h3.fontSize, fontWeight: typography.h3.fontWeight, textAlign: 'center' }}
      >
        {title}
      </Text>
      {message ? (
        <Text
          style={{ color: colors.textSecondary, fontSize: typography.body.fontSize, textAlign: 'center', marginTop: spacing.xxs }}
        >
          {message}
        </Text>
      ) : null}
      {onRetry ? (
        <View style={{ marginTop: spacing.md }}>
          <Button title="Try Again" onPress={onRetry} variant="secondary" />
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
