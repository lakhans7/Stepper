import React from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import { useTheme } from '../theme/ThemeProvider';

/** Shown while useAppStore().hydrated is false. */
export const SplashScreen: React.FC = () => {
  const { colors, spacing, typography } = useTheme();
  return (
    <View style={{ flex: 1, backgroundColor: colors.background, alignItems: 'center', justifyContent: 'center' }}>
      <Text style={{ fontSize: 64, marginBottom: spacing.md }} accessibilityElementsHidden>
        {'\u{1F45F}'}
      </Text>
      <Text style={{ color: colors.textPrimary, fontSize: typography.h1.fontSize, fontWeight: typography.h1.fontWeight }}>
        Stepper
      </Text>
      <ActivityIndicator color={colors.accent} style={{ marginTop: spacing.lg }} />
    </View>
  );
};

export default SplashScreen;
