import type { LocalDateString } from '../types/models';

/** Shared param shape for the DailyDetail screen, which is pushed from both the Home and Stats stacks. */
export type DailyDetailParams = { date?: LocalDateString };

export type RootStackParamList = {
  Splash: undefined;
  Onboarding: undefined;
  Main: undefined;
};

export type OnboardingStackParamList = {
  Welcome: undefined;
  TrackAutomatically: undefined;
  SeeProgress: undefined;
  SetGoal: undefined;
  ConnectHealth: undefined;
};

export type MainTabParamList = {
  HomeTab: undefined;
  StatsTab: undefined;
  InsightsTab: undefined;
  ProfileTab: undefined;
};

export type HomeStackParamList = {
  Home: undefined;
  DailyDetail: DailyDetailParams;
  HealthPermission: undefined;
};

export type StatsStackParamList = {
  Stats: undefined;
  DailyDetail: DailyDetailParams;
};

export type InsightsStackParamList = {
  Insights: undefined;
};

export type ProfileStackParamList = {
  Profile: undefined;
  Goals: undefined;
  Streak: undefined;
  ConnectedHealth: undefined;
  HealthPermission: undefined;
  Settings: undefined;
  NotificationsSettings: undefined;
  Privacy: undefined;
  ExportData: undefined;
};
