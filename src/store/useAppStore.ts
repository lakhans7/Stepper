import { create } from 'zustand';
import type { AppSettings, Goal, HealthSource, SyncStatus, User } from '../types/models';
import { DEFAULT_SETTINGS, getSettings, setSetting } from '../services/storage/repositories/settingsRepository';
import { getUser, saveUser } from '../services/storage/repositories/userRepository';
import { getActiveGoal, upsertGoal } from '../services/storage/repositories/goalRepository';
import { getHealthProvider } from '../services/health';
import { getSyncStatus } from '../services/storage/repositories/syncRepository';

export const DEFAULT_DAILY_GOAL_STEPS = 10000;

interface AppState {
  hydrated: boolean;
  user: User | null;
  settings: AppSettings;
  dailyGoal: Goal | null;
  healthSource: HealthSource | null;
  syncStatus: SyncStatus | null;

  hydrate: () => Promise<void>;
  setUser: (user: Omit<User, 'id'>) => Promise<void>;
  updateSetting: <K extends keyof AppSettings>(key: K, value: AppSettings[K]) => Promise<void>;
  setDailyGoalSteps: (steps: number) => Promise<void>;
  refreshHealthSource: () => Promise<void>;
  refreshSyncStatus: () => Promise<void>;
}

export const useAppStore = create<AppState>((set, get) => ({
  hydrated: false,
  user: null,
  settings: DEFAULT_SETTINGS,
  dailyGoal: null,
  healthSource: null,
  syncStatus: null,

  hydrate: async () => {
    const [user, settings, dailyGoal] = await Promise.all([
      getUser(),
      getSettings(),
      getActiveGoal('steps', 'daily'),
    ]);
    set({ user, settings, dailyGoal, hydrated: true });
    await Promise.all([get().refreshHealthSource(), get().refreshSyncStatus()]);
  },

  setUser: async (user) => {
    const saved = await saveUser(user);
    set({ user: saved });
  },

  updateSetting: async (key, value) => {
    await setSetting(key, value);
    set({ settings: { ...get().settings, [key]: value } });
  },

  setDailyGoalSteps: async (steps) => {
    const goal: Goal = {
      id: 'daily_steps_goal',
      metric: 'steps',
      period: 'daily',
      target: steps,
      isActive: true,
      updatedAt: new Date().toISOString(),
    };
    await upsertGoal(goal);
    set({ dailyGoal: goal });
  },

  refreshHealthSource: async () => {
    const provider = getHealthProvider();
    const source = await provider.getSourceInfo();
    set({ healthSource: source });
  },

  refreshSyncStatus: async () => {
    const provider = getHealthProvider();
    const status = await getSyncStatus(provider.platform);
    set({ syncStatus: status });
  },
}));

export function getDailyGoalSteps(): number {
  return useAppStore.getState().dailyGoal?.target ?? DEFAULT_DAILY_GOAL_STEPS;
}
