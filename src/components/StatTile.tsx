import React from 'react';
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { useTheme } from '../theme/ThemeProvider';
import { Card } from './Card';

export interface StatTileProps {
  label: string;
  value: string;
  icon?: React.ReactNode;
  /** Optional secondary line, e.g. "+4% vs last week". */
  caption?: string;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
}

/** Small stat card used for Distance/Calories/Active Time rows. */
export const StatTile: React.FC<StatTileProps> = ({ label, value, icon, caption, onPress, style }) => {
  const { colors, spacing, typography } = useTheme();
  return (
    <Card onPress={onPress} style={[styles.card, style]} accessibilityLabel={`${label}: ${value}`}>
      <View style={styles.headerRow}>
        {icon ? <View style={{ marginRight: spacing.xxs }}>{icon}</View> : null}
        <Text
          style={{ color: colors.textSecondary, fontSize: typography.caption.fontSize, fontWeight: typography.caption.fontWeight }}
          numberOfLines={1}
        >
          {label}
        </Text>
      </View>
      <Text
        style={{
          color: colors.textPrimary,
          fontSize: typography.h2.fontSize,
          fontWeight: typography.h2.fontWeight,
          marginTop: spacing.xxs,
        }}
        numberOfLines={1}
        adjustsFontSizeToFit
      >
        {value}
      </Text>
      {caption ? (
        <Text
          style={{ color: colors.textTertiary, fontSize: typography.micro.fontSize, marginTop: spacing.xxs }}
          numberOfLines={1}
        >
          {caption}
        </Text>
      ) : null}
    </Card>
  );
};

const styles = StyleSheet.create({
  card: {
    flex: 1,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
});
