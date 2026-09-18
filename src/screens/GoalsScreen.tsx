import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Button, Card, Header, TextField } from '../components';
import { useTheme } from '../theme/ThemeProvider';
import { DEFAULT_DAILY_GOAL_STEPS, useAppStore } from '../store/useAppStore';
import { formatSteps } from '../utils/formatters';
import type { ProfileStackParamList } from '../navigation/types';

type Nav = NativeStackNavigationProp<ProfileStackParamList, 'Goals'>;

const QUICK_PICKS = [5000, 7500, 10000, 12500, 15000];

/**
 * Only the daily steps goal is implemented end-to-end for v1. The Goal type
 * already models `metric`/`period` for weekly/monthly/distance goals as
 * future extensions, but there is no UI for them here since it would not
 * persist or do anything — see src/types/models.ts Goal.
 */
export const GoalsScreen: React.FC = () => {
  const navigation = useNavigation<Nav>();
  const { colors, spacing, radii, typography } = useTheme();
  const dailyGoal = useAppStore((s) => s.dailyGoal);
  const setDailyGoalSteps = useAppStore((s) => s.setDailyGoalSteps);
  const currentGoal = dailyGoal?.target ?? DEFAULT_DAILY_GOAL_STEPS;

  const [selected, setSelected] = useState<number | null>(QUICK_PICKS.includes(currentGoal) ? currentGoal : null);
  const [custom, setCustom] = useState(selected ? '' : String(currentGoal));
  const [saved, setSaved] = useState(false);

  const effective = selected ?? (parseInt(custom, 10) || 0);
  const canSave = effective > 0 && effective !== currentGoal;

  const onSave = async () => {
    await setDailyGoalSteps(effective);
    setSaved(true);
    setTimeout(() => setSaved(false), 1800);
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]} edges={['top']}>
      <Header title="Daily Goal" onBack={() => navigation.goBack()} />
      <ScrollView contentContainerStyle={{ padding: spacing.lg, paddingBottom: spacing.xxl }}>
        <Card style={{ alignItems: 'center' }}>
          <Text style={{ color: colors.textSecondary, fontSize: typography.caption.fontSize }}>Current daily goal</Text>
          <Text style={{ color: colors.textPrimary, fontSize: typography.display.fontSize, fontWeight: typography.display.fontWeight, marginTop: spacing.xxs }}>
            {formatSteps(currentGoal)}
          </Text>
          <Text style={{ color: colors.textTertiary, fontSize: typography.caption.fontSize }}>steps / day</Text>
        </Card>

        <Text style={{ color: colors.textSecondary, fontSize: typography.caption.fontSize, marginTop: spacing.xl, marginBottom: spacing.sm }}>
          Quick pick
        </Text>
        <View style={styles.chipRow}>
          {QUICK_PICKS.map((value) => {
            const isSelected = selected === value;
            return (
              <Pressable
                key={value}
                onPress={() => {
                  setSelected(value);
                  setCustom('');
                }}
                accessibilityRole="button"
                accessibilityState={{ selected: isSelected }}
                accessibilityLabel={`${value.toLocaleString()} steps`}
                style={[
                  styles.chip,
                  {
                    borderRadius: radii.pill,
                    backgroundColor: isSelected ? colors.accent : colors.surfaceAlt,
                    borderColor: isSelected ? colors.accent : colors.border,
                  },
                ]}
              >
                <Text style={{ color: isSelected ? '#FFFFFF' : colors.textPrimary, fontWeight: '600', fontSize: 13 }}>
                  {value.toLocaleString()}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <View style={{ marginTop: spacing.lg }}>
          <TextField
            label="Custom goal"
            value={custom}
            onChangeText={(text) => {
              setCustom(text);
              setSelected(null);
            }}
            placeholder="e.g. 8000"
            keyboardType="number-pad"
            maxLength={6}
          />
        </View>

        <Button title={saved ? 'Saved' : 'Save Goal'} onPress={onSave} disabled={!canSave} fullWidth />
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderWidth: StyleSheet.hairlineWidth * 2,
  },
});

export default GoalsScreen;
