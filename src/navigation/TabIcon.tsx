import React from 'react';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

export type TabIconName = 'home' | 'stats' | 'insights' | 'profile';

export interface TabIconProps {
  name: TabIconName;
  color: string;
  size?: number;
  focused?: boolean;
}

/**
 * Minimal hand-drawn line icons for the bottom tab bar. Chosen over a Unicode
 * glyph fallback so the tab bar reads as a designed product surface rather
 * than system emoji; react-native-svg is already a project dependency so
 * this adds no new packages.
 */
export const TabIcon: React.FC<TabIconProps> = ({ name, color, size = 24, focused = false }) => {
  const strokeWidth = focused ? 2.2 : 1.8;
  const common = { stroke: color, strokeWidth, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, fill: 'none' as const };

  switch (name) {
    case 'home':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24">
          <Path d="M4 11.5 12 4l8 7.5" {...common} />
          <Path d="M6 10.2V20h12v-9.8" {...common} />
          {focused ? <Rect x={10} y={14} width={4} height={6} rx={0.5} fill={color} /> : null}
        </Svg>
      );
    case 'stats':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24">
          <Rect x={4} y={12} width={4} height={8} rx={1} fill={focused ? color : 'none'} stroke={color} strokeWidth={strokeWidth} />
          <Rect x={10} y={7} width={4} height={13} rx={1} fill={focused ? color : 'none'} stroke={color} strokeWidth={strokeWidth} />
          <Rect x={16} y={3} width={4} height={17} rx={1} fill={focused ? color : 'none'} stroke={color} strokeWidth={strokeWidth} />
        </Svg>
      );
    case 'insights':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24">
          <Path d="M12 3a6 6 0 0 0-3.5 10.9c.6.4 1 1.1 1 1.9V17h5v-1.2c0-.8.4-1.5 1-1.9A6 6 0 0 0 12 3Z" {...common} fill={focused ? color : 'none'} />
          <Path d="M9.5 20h5" {...common} />
          <Path d="M10.2 22h3.6" {...common} />
        </Svg>
      );
    case 'profile':
    default:
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24">
          <Circle cx={12} cy={8} r={3.6} {...common} fill={focused ? color : 'none'} />
          <Path d="M4.5 20c1-4.2 4.4-6.2 7.5-6.2s6.5 2 7.5 6.2" {...common} />
        </Svg>
      );
  }
};
