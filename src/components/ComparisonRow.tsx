import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../theme/ThemeProvider';
import { formatPercent } from '../utils/formatters';

export interface ComparisonRowProps {
  label: string;
  /** Percent change vs the previous period; null means "not enough history to compare". */
  changePct: number | null;
  /** Formatted current-period value, e.g. "84,320 steps". */
  valueLabel?: string;
}

/**
 * Up/down change row. Direction is never conveyed by color alone: an arrow
 * glyph and an explicit +/- sign both accompany the color so the meaning
 * survives for colorblind users and screen readers.
 */
export const ComparisonRow: React.FC<ComparisonRowProps> = ({ label, changePct, valueLabel }) => {
  const { colors, spacing, typography } = useTheme();
  const isNew = changePct === null;
  const isFlat = !isNew && Math.round(changePct * 10) === 0;
  const isPositive = !isNew && !isFlat && changePct > 0;
  const arrow = isNew ? '' : isFlat ? '•' : isPositive ? '▲' : '▼';
  const color = isNew || isFlat ? colors.textSecondary : isPositive ? colors.success : colors.danger;
  const displayText = isNew ? 'New' : formatPercent(changePct, { showSign: true });

  return (
    <View style={[styles.row, { paddingVertical: spacing.xs }]}>
      <View style={{ flex: 1 }}>
        <Text style={{ color: colors.textPrimary, fontSize: typography.body.fontSize }}>{label}</Text>
        {valueLabel ? (
          <Text style={{ color: colors.textTertiary, fontSize: typography.caption.fontSize, marginTop: 2 }}>
            {valueLabel}
          </Text>
        ) : null}
      </View>
      <View
        style={styles.changeWrap}
        accessibilityLabel={isNew ? `${label}: not enough history yet` : `${label}: ${isPositive ? 'up' : 'down'} ${displayText}`}
      >
        {arrow ? <Text style={{ color, fontSize: 12, marginRight: 4 }}>{arrow}</Text> : null}
        <Text style={{ color, fontSize: typography.bodyLarge.fontSize, fontWeight: '700' }}>{displayText}</Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  changeWrap: {
    flexDirection: 'row',
    alignItems: 'center',
  },
});
