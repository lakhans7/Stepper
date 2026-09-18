import React from 'react';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Button } from '../../components';
import type { OnboardingStackParamList } from '../../navigation/types';
import { OnboardingLayout } from './OnboardingLayout';

type Nav = NativeStackNavigationProp<OnboardingStackParamList, 'TrackAutomatically'>;

export const TrackAutomaticallyScreen: React.FC = () => {
  const navigation = useNavigation<Nav>();
  return (
    <OnboardingLayout
      icon="📲"
      title="Track Automatically"
      description="Stepper reads your health data so you don't have to manually enter anything."
      stepIndex={1}
      stepCount={5}
      footer={<Button title="Next" onPress={() => navigation.navigate('SeeProgress')} fullWidth />}
    />
  );
};

export default TrackAutomaticallyScreen;
