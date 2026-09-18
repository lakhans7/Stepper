import React, { useRef } from 'react';
import { ActivityIndicator, Animated, Pressable, StyleSheet, Text, type StyleProp, type ViewStyle } from 'react-native';
import { useTheme } from '../theme/ThemeProvider';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost';

export interface ButtonProps {
  title: string;
  onPress: () => void;
  variant?: ButtonVariant;
  loading?: boolean;
  disabled?: boolean;
  fullWidth?: boolean;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
}

/**
 * Primary/secondary/ghost button. Uses core RN Animated (not Reanimated)
 * for the press-scale feedback — see navigation/README decision note: this
 * repo's babel.config.js does not yet register the Reanimated plugin, so
 * every animation in this component library sticks to the core Animated API
 * to avoid a runtime worklet failure outside our control.
 */
export const Button: React.FC<ButtonProps> = ({
  title,
  onPress,
  variant = 'primary',
  loading = false,
  disabled = false,
  fullWidth = false,
  style,
  accessibilityLabel,
}) => {
  const { colors, radii, spacing, typography } = useTheme();
  const scale = useRef(new Animated.Value(1)).current;
  const isDisabled = disabled || loading;

  const animateTo = (toValue: number) => {
    Animated.timing(scale, { toValue, duration: 90, useNativeDriver: true }).start();
  };

  const variantStyle = (() => {
    switch (variant) {
      case 'primary':
        return { backgroundColor: isDisabled ? colors.chartBarMuted : colors.accent, borderColor: 'transparent' };
      case 'secondary':
        return { backgroundColor: colors.surfaceAlt, borderColor: colors.border };
      case 'ghost':
      default:
        return { backgroundColor: 'transparent', borderColor: 'transparent' };
    }
  })();

  const textColor = (() => {
    if (variant === 'primary') {return '#FFFFFF';}
    if (isDisabled) {return colors.textTertiary;}
    return variant === 'secondary' ? colors.textPrimary : colors.accent;
  })();

  return (
    <Animated.View style={[fullWidth && styles.fullWidth, { transform: [{ scale }] }, style]}>
      <Pressable
        onPress={onPress}
        disabled={isDisabled}
        onPressIn={() => !isDisabled && animateTo(0.97)}
        onPressOut={() => !isDisabled && animateTo(1)}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel ?? title}
        accessibilityState={{ disabled: isDisabled, busy: loading }}
        style={[
          styles.base,
          {
            backgroundColor: variantStyle.backgroundColor,
            borderColor: variantStyle.borderColor,
            borderWidth: variant === 'secondary' ? StyleSheet.hairlineWidth * 2 : 0,
            borderRadius: radii.pill,
            paddingVertical: spacing.sm,
            paddingHorizontal: spacing.lg,
            opacity: isDisabled && variant !== 'primary' ? 0.5 : 1,
          },
        ]}
      >
        {loading ? (
          <ActivityIndicator color={textColor} />
        ) : (
          <Text
            style={[
              styles.label,
              { color: textColor, fontSize: typography.bodyLarge.fontSize, fontWeight: typography.bodyLarge.fontWeight },
            ]}
            numberOfLines={1}
          >
            {title}
          </Text>
        )}
      </Pressable>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  base: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 50,
  },
  fullWidth: {
    width: '100%',
  },
  label: {
    textAlign: 'center',
  },
});
