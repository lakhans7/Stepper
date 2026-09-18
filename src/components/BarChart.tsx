import React, { useEffect, useRef, useState } from 'react';
import { Animated, LayoutChangeEvent, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Line, Rect } from 'react-native-svg';
import { useTheme } from '../theme/ThemeProvider';

const AnimatedRect = Animated.createAnimatedComponent(Rect);

export interface BarChartDatum {
  label: string;
  value: number;
  /** Visual emphasis for this bar. 'today' and 'best' get distinct colors from a plain bar. */
  highlight?: 'today' | 'best' | 'none';
  achieved?: boolean;
}

export interface BarChartProps {
  data: BarChartDatum[];
  height?: number;
  /** Optional reference goal line drawn across the chart. */
  goal?: number;
  onBarPress?: (index: number) => void;
  accessibilityLabel?: string;
}

const GAP = 6;
const BAR_RADIUS = 4;

/** A single animated bar rendered as its own small SVG so bar width can be a plain flex column. */
const Bar: React.FC<{
  targetFraction: number;
  width: number;
  height: number;
  color: string;
  trackColor: string;
}> = ({ targetFraction, width, height, color, trackColor }) => {
  const anim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(anim, { toValue: targetFraction, duration: 500, useNativeDriver: false }).start();
  }, [targetFraction, anim]);

  const barHeight = anim.interpolate({
    inputRange: [0, 1],
    outputRange: [2, Math.max(2, height)],
  });
  const barY = anim.interpolate({
    inputRange: [0, 1],
    outputRange: [height - 2, 0],
  });

  if (width <= 0) {return null;}

  return (
    <Svg width={width} height={height}>
      <Rect x={0} y={0} width={width} height={height} rx={BAR_RADIUS} fill={trackColor} />
      <AnimatedRect x={0} y={barY} width={width} height={barHeight} rx={BAR_RADIUS} fill={color} />
    </Svg>
  );
};

/**
 * SVG bar chart used for weekly and hourly step visualizations. Bars for
 * 'today' and goal-achieved days render in distinct colors rather than
 * relying on subtle shading alone.
 */
export const BarChart: React.FC<BarChartProps> = ({ data, height = 140, goal, onBarPress, accessibilityLabel }) => {
  const { colors, spacing } = useTheme();
  const [chartWidth, setChartWidth] = useState(0);
  const showLabels = data.length <= 12;

  const maxValue = Math.max(1, goal ?? 0, ...data.map((d) => d.value));
  const barCount = Math.max(1, data.length);
  const barWidth = chartWidth > 0 ? (chartWidth - GAP * (barCount - 1)) / barCount : 0;

  const onLayout = (e: LayoutChangeEvent) => setChartWidth(e.nativeEvent.layout.width);

  const colorFor = (d: BarChartDatum) => {
    if (d.highlight === 'today') {return colors.accent;}
    if (d.highlight === 'best') {return colors.accentAlt;}
    if (d.achieved) {return colors.success;}
    return colors.chartBar;
  };

  const goalY = goal ? height - (Math.min(goal, maxValue) / maxValue) * height : null;

  return (
    <View accessibilityLabel={accessibilityLabel} accessibilityRole="none">
      <View onLayout={onLayout} style={{ height, position: 'relative' }}>
        <View style={[StyleSheet.absoluteFill, styles.row]}>
          {data.map((d, i) => {
            const bar = (
              <Bar
                targetFraction={d.value / maxValue}
                width={barWidth}
                height={height}
                color={colorFor(d)}
                trackColor={colors.chartBarMuted}
              />
            );
            if (!onBarPress) {
              return (
                <View key={`${d.label}-${i}`} style={{ width: barWidth, marginRight: i === data.length - 1 ? 0 : GAP }}>
                  {bar}
                </View>
              );
            }
            return (
              <Pressable
                key={`${d.label}-${i}`}
                onPress={() => onBarPress(i)}
                accessibilityRole="button"
                accessibilityLabel={`${d.label}: ${Math.round(d.value)}`}
                style={{ width: barWidth, marginRight: i === data.length - 1 ? 0 : GAP }}
              >
                {bar}
              </Pressable>
            );
          })}
        </View>
        {goalY !== null && chartWidth > 0 && (
          <Svg width={chartWidth} height={height} style={StyleSheet.absoluteFill} pointerEvents="none">
            <Line
              x1={0}
              y1={goalY}
              x2={chartWidth}
              y2={goalY}
              stroke={colors.textTertiary}
              strokeWidth={1}
              strokeDasharray="4,4"
            />
          </Svg>
        )}
      </View>
      {showLabels && (
        <View style={[styles.row, { marginTop: spacing.xxs }]}>
          {data.map((d, i) => (
            <View key={`${d.label}-label-${i}`} style={{ width: barWidth, marginRight: i === data.length - 1 ? 0 : GAP }}>
              <Text
                numberOfLines={1}
                style={{
                  textAlign: 'center',
                  fontSize: 11,
                  fontWeight: d.highlight === 'today' ? '700' : '500',
                  color: d.highlight === 'today' ? colors.accent : colors.textTertiary,
                }}
              >
                {d.label}
              </Text>
            </View>
          ))}
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'flex-end',
  },
});
