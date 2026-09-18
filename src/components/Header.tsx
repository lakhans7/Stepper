import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../theme/ThemeProvider';

export interface HeaderProps {
  title: string;
  subtitle?: string;
  onBack?: () => void;
  right?: React.ReactNode;
}

/** Screen header with title and optional back/action buttons. */
export const Header: React.FC<HeaderProps> = ({ title, subtitle, onBack, right }) => {
  const { colors, spacing, typography } = useTheme();
  return (
    <View style={[styles.row, { paddingHorizontal: spacing.lg, paddingBottom: spacing.sm }]}>
      <View style={styles.left}>
        {onBack ? (
          <Pressable
            onPress={onBack}
            accessibilityRole="button"
            accessibilityLabel="Go back"
            hitSlop={12}
            style={{ marginRight: spacing.sm }}
          >
            <Text style={{ fontSize: 24, color: colors.textPrimary }}>{'‹'}</Text>
          </Pressable>
        ) : null}
        <View style={styles.titleWrap}>
          <Text
            style={{ color: colors.textPrimary, fontSize: typography.h1.fontSize, fontWeight: typography.h1.fontWeight }}
            numberOfLines={1}
          >
            {title}
          </Text>
          {subtitle ? (
            <Text style={{ color: colors.textSecondary, fontSize: typography.body.fontSize, marginTop: 2 }} numberOfLines={1}>
              {subtitle}
            </Text>
          ) : null}
        </View>
      </View>
      {right ? <View>{right}</View> : null}
    </View>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  left: {
    flexDirection: 'row',
    alignItems: 'center',
    flexShrink: 1,
  },
  titleWrap: {
    flexShrink: 1,
  },
});
