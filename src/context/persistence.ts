import {
  DEMO_MILESTONES,
  DEMO_NOTIFICATIONS,
  DEMO_PROFILE,
  DEMO_SKILLS,
  DEMO_WEEKLY_ACTIVITY,
} from '../data/demoData';
import type {
  AdvisorMessage,
  NotificationItem,
  OpportunityStage,
  RoadmapMilestone,
  SkillItem,
  ThemeMode,
  UserProfile,
  WeeklyActivityPoint,
} from '../types/career';

export const STORAGE_KEY = 'careeros_state_v3';
export const THEME_KEY = 'careeros_theme_v1';

export interface PersistedState {
  isDemoUser: boolean;
  profile: UserProfile;
  skills: SkillItem[];
  milestones: RoadmapMilestone[];
  weeklyActivity: WeeklyActivityPoint[];
  opportunityStages: Record<string, OpportunityStage>;
  advisorMessages: AdvisorMessage[];
  notifications: NotificationItem[];
}

/** Builds a clean default demo workspace state. */
export function createFreshDemoState(): PersistedState {
  return {
    isDemoUser: true,
    profile: DEMO_PROFILE,
    skills: DEMO_SKILLS,
    milestones: DEMO_MILESTONES,
    weeklyActivity: DEMO_WEEKLY_ACTIVITY,
    opportunityStages: {
      'opp-linear': 'saved',
      'opp-anthropic': 'applied',
    },
    advisorMessages: [],
    notifications: DEMO_NOTIFICATIONS,
  };
}

/** Loads workspace state from browser storage, falling back safely to demo defaults. */
export function loadPersistedState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      return JSON.parse(raw) as PersistedState;
    }
  } catch {
    // ignore corrupted storage and fall back cleanly
  }
  return createFreshDemoState();
}

/** Persists workspace state to browser localStorage. */
export function savePersistedState(state: PersistedState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage quota errors
  }
}

/** Loads theme preference with light mode as default. */
export function loadThemePreference(): ThemeMode {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === 'dark' || saved === 'light') return saved;
  } catch {
    // ignore
  }
  return 'light';
}

/** Saves theme preference to localStorage. */
export function saveThemePreference(theme: ThemeMode): void {
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {
    // ignore
  }
}
