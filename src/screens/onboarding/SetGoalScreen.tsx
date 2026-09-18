import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Button, TextField } from '../../components';
import { useTheme } from '../../theme/ThemeProvider';
import { DEFAULT_DAILY_GOAL_STEPS, useAppStore } from '../../store/useAppStore';
import type { OnboardingStackParamList } from '../../navigation/types';
import { OnboardingLayout } from './OnboardingLayout';

type Nav = NativeStackNavigationProp<OnboardingStackParamList, 'SetGoal'>;

const QUICK_PICKS = [5000, 7500, 10000, 12500, 15000];

export const SetGoalScreen: React.FC = () => {
  const navigation = useNavigation<Nav>();
  const { colors, spacing, radii, typography } = useTheme();
  const user = useAppStore((s) => s.user);
  const setUser = useAppStore((s) => s.setUser);
  const setDailyGoalSteps = useAppStore((s) => s.setDailyGoalSteps);

  const [name, setName] = useState(user?.name ?? '');
  const [age, setAge] = useState(user?.age ? String(user.age) : '');
  const [heightCm, setHeightCm] = useState(user?.heightCm ? String(user.heightCm) : '');
  const [weightKg, setWeightKg] = useState(user?.weightKg ? String(user.weightKg) : '');
  const [goal, setGoal] = useState<number>(DEFAULT_DAILY_GOAL_STEPS);
  const [customGoal, setCustomGoal] = useState('');
  const [useCustom, setUseCustom] = useState(false);

  const effectiveGoal = useCustom ? parseInt(customGoal, 10) || 0 : goal;
  const canContinue = name.trim().length > 0 && effectiveGoal > 0;

  const onContinue = async () => {
    if (!canContinue) {return;}
    const parsedAge = age.trim() ? parseInt(age, 10) : undefined;
    const parsedHeight = heightCm.trim() ? parseFloat(heightCm) : undefined;
    const parsedWeight = weightKg.trim() ? parseFloat(weightKg) : undefined;
    await setUser({
      name: name.trim(),
      age: parsedAge && !Number.isNaN(parsedAge) ? parsedAge : undefined,
      heightCm: parsedHeight && !Number.isNaN(parsedHeight) ? parsedHeight : undefined,
      weightKg: parsedWeight && !Number.isNaN(parsedWeight) ? parsedWeight : undefined,
      sex: user?.sex,
      createdAt: user?.createdAt ?? new Date().toISOString(),
      onboardingCompletedAt: user?.onboardingCompletedAt,
    });
    await setDailyGoalSteps(effectiveGoal);
    navigation.navigate('ConnectHealth');
  };

  return (
    <OnboardingLayout
      icon="🎯"
      title="Set Your Goal"
      description="Tell us a bit about you and pick a daily step goal to aim for."
      stepIndex={3}
      stepCount={5}
      footer={<Button title="Next" onPress={onContinue} disabled={!canContinue} fullWidth />}
    >
      <ScrollView style={styles.form} showsVerticalScrollIndicator={false}>
        <TextField label="Name" value={name} onChangeText={setName} placeholder="Your name" />
        <View style={styles.row}>
          <View style={styles.rowItem}>
            <TextField label="Age (optional)" value={age} onChangeText={setAge} placeholder="—" keyboardType="number-pad" maxLength={3} />
          </View>
          <View style={{ width: spacing.sm }} />
          <View style={styles.rowItem}>
            <TextField label="Height cm (optional)" value={heightCm} onChangeText={setHeightCm} placeholder="—" keyboardType="decimal-pad" maxLength={5} />
          </View>
        </View>
        <TextField label="Weight kg (optional)" value={weightKg} onChangeText={setWeightKg} placeholder="—" keyboardType="decimal-pad" maxLength={5} />

        <Text style={{ color: colors.textSecondary, fontSize: typography.caption.fontSize, marginBottom: spacing.xs, marginTop: spacing.xs }}>
          Daily step goal
        </Text>
        <View style={styles.chipRow}>
          {QUICK_PICKS.map((value) => {
            const selected = !useCustom && goal === value;
            return (
              <Pressable
                key={value}
                onPress={() => {
                  setGoal(value);
                  setUseCustom(false);
                }}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                accessibilityLabel={`${value.toLocaleString()} steps`}
                style={[
                  styles.chip,
                  {
                    borderRadius: radii.pill,
                    backgroundColor: selected ? colors.accent : colors.surfaceAlt,
                    borderColor: selected ? colors.accent : colors.border,
                  },
                ]}
              >
                <Text style={{ color: selected ? '#FFFFFF' : colors.textPrimary, fontWeight: '600', fontSize: 13 }}>
                  {value.toLocaleString()}
                </Text>
              </Pressable>
            );
          })}
          <Pressable
            onPress={() => setUseCustom(true)}
            accessibilityRole="button"
            accessibilityState={{ selected: useCustom }}
            accessibilityLabel="Custom goal"
            style={[
              styles.chip,
              {
                borderRadius: radii.pill,
                backgroundColor: useCustom ? colors.accent : colors.surfaceAlt,
                borderColor: useCustom ? colors.accent : colors.border,
              },
            ]}
          >
            <Text style={{ color: useCustom ? '#FFFFFF' : colors.textPrimary, fontWeight: '600', fontSize: 13 }}>Custom</Text>
          </Pressable>
        </View>
        {useCustom ? (
          <TextField
            label="Custom daily step goal"
            value={customGoal}
            onChangeText={setCustomGoal}
            placeholder="e.g. 8000"
            keyboardType="number-pad"
            maxLength={6}
          />
        ) : null}
      </ScrollView>
    </OnboardingLayout>
  );
};

const styles = StyleSheet.create({
  form: {
    width: '100%',
    maxHeight: 420,
  },
  row: {
    flexDirection: 'row',
  },
  rowItem: {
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

export default SetGoalScreen;
