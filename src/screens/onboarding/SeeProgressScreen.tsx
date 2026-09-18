import React from 'react';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Button } from '../../components';
import type { OnboardingStackParamList } from '../../navigation/types';
import { OnboardingLayout } from './OnboardingLayout';

type Nav = NativeStackNavigationProp<OnboardingStackParamList, 'SeeProgress'>;

export const SeeProgressScreen: React.FC = () => {
  const navigation = useNavigation<Nav>();
  return (
    <OnboardingLayout
      icon="📈"
      title="See Your Progress"
      description="Understand your habits day by day."
      stepIndex={2}
      stepCount={5}
      footer={<Button title="Next" onPress={() => navigation.navigate('SetGoal')} fullWidth />}
    />
  );
};

export default SeeProgressScreen;
