import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { useTheme } from '../theme/ThemeProvider';

export interface LoadingStateProps {
  /** Number of skeleton rows to show; 0 renders just a centered spinner-like pulse. */
  rows?: number;
  height?: number;
  style?: StyleProp<ViewStyle>;
}

/** Skeleton placeholder shown while a hook is loading. */
export const LoadingState: React.FC<LoadingStateProps> = ({ rows = 3, height = 16, style }) => {
  const { colors, radii, spacing } = useTheme();
  const pulse = useRef(new Animated.Value(0.4)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: 700, useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 0.4, duration: 700, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [pulse]);

  return (
    <View style={[styles.container, style]} accessibilityLabel="Loading" accessibilityRole="progressbar">
      {Array.from({ length: rows }).map((_, i) => (
        <Animated.View
          key={i}
          style={{
            height,
            borderRadius: radii.sm,
            backgroundColor: colors.surfaceAlt,
            opacity: pulse,
            marginBottom: i === rows - 1 ? 0 : spacing.sm,
            width: i % 2 === 1 ? '70%' : '100%',
          }}
        />
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: '100%',
  },
});
