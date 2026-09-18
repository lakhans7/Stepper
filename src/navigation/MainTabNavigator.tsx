import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useTheme } from '../theme/ThemeProvider';
import type { HomeStackParamList, InsightsStackParamList, MainTabParamList, ProfileStackParamList, StatsStackParamList } from './types';
import { TabIcon } from './TabIcon';

import HomeScreen from '../screens/HomeScreen';
import DailyDetailScreen from '../screens/DailyDetailScreen';
import HealthPermissionScreen from '../screens/HealthPermissionScreen';
import StatsScreen from '../screens/StatsScreen';
import InsightsScreen from '../screens/InsightsScreen';
import ProfileScreen from '../screens/ProfileScreen';
import GoalsScreen from '../screens/GoalsScreen';
import StreakScreen from '../screens/StreakScreen';
import ConnectedHealthScreen from '../screens/ConnectedHealthScreen';
import SettingsScreen from '../screens/SettingsScreen';
import NotificationsSettingsScreen from '../screens/NotificationsSettingsScreen';
import PrivacyScreen from '../screens/PrivacyScreen';
import ExportDataScreen from '../screens/ExportDataScreen';

const HomeStack = createNativeStackNavigator<HomeStackParamList>();
const StatsStack = createNativeStackNavigator<StatsStackParamList>();
const InsightsStack = createNativeStackNavigator<InsightsStackParamList>();
const ProfileStack = createNativeStackNavigator<ProfileStackParamList>();
const Tab = createBottomTabNavigator<MainTabParamList>();

// Every screen in this app draws its own Header/title, so every nested
// stack hides the native header rather than showing one on top of another.
const stackScreenOptions = { headerShown: false } as const;

// Defined at module scope (not inline in tabBarIcon) so React Navigation
// doesn't see a new component type on every MainTabNavigator render.
const renderHomeIcon = ({ color, focused }: { color: string; focused: boolean }) => (
  <TabIcon name="home" color={color} focused={focused} />
);
const renderStatsIcon = ({ color, focused }: { color: string; focused: boolean }) => (
  <TabIcon name="stats" color={color} focused={focused} />
);
const renderInsightsIcon = ({ color, focused }: { color: string; focused: boolean }) => (
  <TabIcon name="insights" color={color} focused={focused} />
);
const renderProfileIcon = ({ color, focused }: { color: string; focused: boolean }) => (
  <TabIcon name="profile" color={color} focused={focused} />
);

const HomeStackNavigator: React.FC = () => (
  <HomeStack.Navigator screenOptions={stackScreenOptions}>
    <HomeStack.Screen name="Home" component={HomeScreen} />
    <HomeStack.Screen name="DailyDetail" component={DailyDetailScreen} />
    <HomeStack.Screen name="HealthPermission" component={HealthPermissionScreen} />
  </HomeStack.Navigator>
);

const StatsStackNavigator: React.FC = () => (
  <StatsStack.Navigator screenOptions={stackScreenOptions}>
    <StatsStack.Screen name="Stats" component={StatsScreen} />
    <StatsStack.Screen name="DailyDetail" component={DailyDetailScreen} />
  </StatsStack.Navigator>
);

const InsightsStackNavigator: React.FC = () => (
  <InsightsStack.Navigator screenOptions={stackScreenOptions}>
    <InsightsStack.Screen name="Insights" component={InsightsScreen} />
  </InsightsStack.Navigator>
);

const ProfileStackNavigator: React.FC = () => (
  <ProfileStack.Navigator screenOptions={stackScreenOptions}>
    <ProfileStack.Screen name="Profile" component={ProfileScreen} />
    <ProfileStack.Screen name="Goals" component={GoalsScreen} />
    <ProfileStack.Screen name="Streak" component={StreakScreen} />
    <ProfileStack.Screen name="ConnectedHealth" component={ConnectedHealthScreen} />
    <ProfileStack.Screen name="HealthPermission" component={HealthPermissionScreen} />
    <ProfileStack.Screen name="Settings" component={SettingsScreen} />
    <ProfileStack.Screen name="NotificationsSettings" component={NotificationsSettingsScreen} />
    <ProfileStack.Screen name="Privacy" component={PrivacyScreen} />
    <ProfileStack.Screen name="ExportData" component={ExportDataScreen} />
  </ProfileStack.Navigator>
);

export const MainTabNavigator: React.FC = () => {
  const { colors } = useTheme();
  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.accent,
        tabBarInactiveTintColor: colors.textTertiary,
        tabBarStyle: { backgroundColor: colors.surface, borderTopColor: colors.border },
      }}
    >
      <Tab.Screen
        name="HomeTab"
        component={HomeStackNavigator}
        options={{
          title: 'Home',
          tabBarIcon: renderHomeIcon,
        }}
      />
      <Tab.Screen
        name="StatsTab"
        component={StatsStackNavigator}
        options={{
          title: 'Stats',
          tabBarIcon: renderStatsIcon,
        }}
      />
      <Tab.Screen
        name="InsightsTab"
        component={InsightsStackNavigator}
        options={{
          title: 'Insights',
          tabBarIcon: renderInsightsIcon,
        }}
      />
      <Tab.Screen
        name="ProfileTab"
        component={ProfileStackNavigator}
        options={{
          title: 'Profile',
          tabBarIcon: renderProfileIcon,
        }}
      />
    </Tab.Navigator>
  );
};

export default MainTabNavigator;
