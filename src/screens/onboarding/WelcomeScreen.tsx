import React from 'react';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Button } from '../../components';
import type { OnboardingStackParamList } from '../../navigation/types';
import { OnboardingLayout } from './OnboardingLayout';

type Nav = NativeStackNavigationProp<OnboardingStackParamList, 'Welcome'>;

export const WelcomeScreen: React.FC = () => {
  const navigation = useNavigation<Nav>();
  return (
    <OnboardingLayout
      icon="👟"
      title="Meet Stepper"
      description="Your simple way to understand your daily movement."
      stepIndex={0}
      stepCount={5}
      footer={<Button title="Get Started" onPress={() => navigation.navigate('TrackAutomatically')} fullWidth />}
    />
  );
};

export default WelcomeScreen;
