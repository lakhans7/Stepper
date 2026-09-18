import React, { useEffect, useRef } from 'react';
import { Animated, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { useTheme } from '../theme/ThemeProvider';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

export interface ProgressRingProps {
  /** 0-1+; values above 1 render a full ring in the "achieved" color. */
  progress: number;
  size?: number;
  strokeWidth?: number;
  children?: React.ReactNode;
  accessibilityLabel?: string;
}

/**
 * Animated circular progress ring built on react-native-svg + core RN
 * Animated (not Reanimated worklets — see Button.tsx for why). Re-animates
 * smoothly whenever `progress` changes, not just on mount.
 */
export const ProgressRing: React.FC<ProgressRingProps> = ({
  progress,
  size = 220,
  strokeWidth = 18,
  children,
  accessibilityLabel,
}) => {
  const { colors } = useTheme();
  const clamped = Math.max(0, Math.min(progress, 1));
  const achieved = progress >= 1;
  const animatedProgress = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    // useNativeDriver must be false here: strokeDashoffset is an SVG prop,
    // not transform/opacity, so it isn't in the native driver's supported
    // property whitelist and would throw at runtime if driven natively.
    Animated.timing(animatedProgress, {
      toValue: clamped,
      duration: 900,
      useNativeDriver: false,
    }).start();
  }, [clamped, animatedProgress]);

  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = animatedProgress.interpolate({
    inputRange: [0, 1],
    outputRange: [circumference, 0],
  });

  return (
    <View
      style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}
      accessibilityRole="progressbar"
      accessibilityLabel={accessibilityLabel ?? 'Progress'}
      accessibilityValue={{ min: 0, max: 100, now: Math.round(clamped * 100) }}
    >
      <Svg width={size} height={size}>
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={colors.ringTrack}
          strokeWidth={strokeWidth}
          fill="none"
        />
        <AnimatedCircle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={achieved ? colors.success : colors.accent}
          strokeWidth={strokeWidth}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={`${circumference}, ${circumference}`}
          strokeDashoffset={strokeDashoffset}
          rotation="-90"
          originX={size / 2}
          originY={size / 2}
        />
      </Svg>
      <View style={{ position: 'absolute', alignItems: 'center', justifyContent: 'center' }}>{children}</View>
    </View>
  );
};
