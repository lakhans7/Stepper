import React from 'react';
import { Pressable, SafeAreaView, StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../../theme/ThemeProvider';

export interface OnboardingLayoutProps {
  icon: string;
  title: string;
  description: string;
  stepIndex: number;
  stepCount: number;
  onSkip?: () => void;
  footer: React.ReactNode;
  children?: React.ReactNode;
}

/**
 * Shared visual shell for the 5 onboarding screens (not a navigable screen
 * itself) so the "swipeable/paged feel" — dots, consistent spacing, a
 * shared skip affordance — stays identical across the flow instead of being
 * re-implemented per screen.
 */
export const OnboardingLayout: React.FC<OnboardingLayoutProps> = ({
  icon,
  title,
  description,
  stepIndex,
  stepCount,
  onSkip,
  footer,
  children,
}) => {
  const { colors, spacing, typography } = useTheme();
  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.topRow, { paddingHorizontal: spacing.lg }]}>
        <View style={styles.dots}>
          {Array.from({ length: stepCount }).map((_, i) => (
            <View
              key={i}
              style={[
                styles.dot,
                {
                  backgroundColor: i === stepIndex ? colors.accent : colors.border,
                  width: i === stepIndex ? 20 : 8,
                },
              ]}
            />
          ))}
        </View>
        {onSkip ? (
          <Pressable onPress={onSkip} accessibilityRole="button" accessibilityLabel="Skip">
            <Text style={{ color: colors.textSecondary, fontSize: typography.body.fontSize }}>Skip</Text>
          </Pressable>
        ) : (
          <View />
        )}
      </View>

      <View style={[styles.content, { paddingHorizontal: spacing.xl }]}>
        <Text style={styles.icon} accessibilityElementsHidden>
          {icon}
        </Text>
        <Text
          style={{
            color: colors.textPrimary,
            fontSize: typography.h1.fontSize,
            fontWeight: typography.h1.fontWeight,
            textAlign: 'center',
            marginTop: spacing.lg,
          }}
        >
          {title}
        </Text>
        <Text
          style={{
            color: colors.textSecondary,
            fontSize: typography.bodyLarge.fontSize,
            textAlign: 'center',
            marginTop: spacing.sm,
            lineHeight: 24,
          }}
        >
          {description}
        </Text>
        {children ? <View style={{ width: '100%', marginTop: spacing.xl }}>{children}</View> : null}
      </View>

      <View style={[styles.footer, { paddingHorizontal: spacing.xl, paddingBottom: spacing.lg }]}>{footer}</View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    height: 44,
  },
  dots: {
    flexDirection: 'row',
  },
  dot: {
    height: 8,
    borderRadius: 4,
    marginRight: 6,
  },
  icon: {
    fontSize: 72,
    textAlign: 'center',
  },
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  footer: {
    width: '100%',
  },
});
