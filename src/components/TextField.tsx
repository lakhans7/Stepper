import React from 'react';
import { StyleSheet, Text, TextInput, View, type KeyboardTypeOptions } from 'react-native';
import { useTheme } from '../theme/ThemeProvider';

export interface TextFieldProps {
  label: string;
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
  keyboardType?: KeyboardTypeOptions;
  maxLength?: number;
}

/**
 * Labeled text input used by onboarding's "Set Your Goal" profile fields and
 * the Profile screen's edit form — added beyond the spec's named component
 * list because both screens needed the same themed input, and duplicating
 * per-screen styles would work against the "real design system" goal.
 */
export const TextField: React.FC<TextFieldProps> = ({ label, value, onChangeText, placeholder, keyboardType, maxLength }) => {
  const { colors, spacing, radii, typography } = useTheme();
  return (
    <View style={{ marginBottom: spacing.md }}>
      <Text style={{ color: colors.textSecondary, fontSize: typography.caption.fontSize, marginBottom: spacing.xxs }}>
        {label}
      </Text>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.textTertiary}
        keyboardType={keyboardType}
        maxLength={maxLength}
        accessibilityLabel={label}
        style={[
          styles.input,
          {
            color: colors.textPrimary,
            backgroundColor: colors.surfaceAlt,
            borderRadius: radii.md,
            fontSize: typography.bodyLarge.fontSize,
            paddingHorizontal: spacing.md,
          },
        ]}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  input: {
    height: 50,
  },
});
