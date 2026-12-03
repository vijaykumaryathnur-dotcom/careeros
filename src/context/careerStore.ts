import { createContext, useContext } from 'react';
import type { Session } from '@supabase/supabase-js';
import type { User as FirebaseUser } from 'firebase/auth';
import type { AdvisorCoachMode, AdvisorEngineType } from '../services/aiAdvisor';
import type {
  AdvisorInsight,
  AdvisorMessage,
  CareerTrack,
  DataSourceMode,
  MilestoneStatus,
  NotificationItem,
  OpportunityItem,
  OpportunityStage,
  RoadmapMilestone,
  SkillItem,
  ThemeMode,
  UserProfile,
  WeeklyActivityPoint,
} from '../types/career';

export interface CareerContextValue {
  theme: ThemeMode;
  toggleTheme: () => void;
  setTheme: (theme: ThemeMode) => void;
  dataSource: DataSourceMode;
  isSupabaseReady: boolean;
  isFirebaseReady: boolean;
  session: Session | null;
  firebaseUser: FirebaseUser | null;
  isAuthenticated: boolean;
  isDemoUser: boolean;
  profile: UserProfile;
  tracks: CareerTrack[];
  activeTrack: CareerTrack;
  rankedTracks: Array<{ track: CareerTrack; skillFit: number }>;
  bestFitTrack: { track: CareerTrack; skillFit: number };
  skills: SkillItem[];
  milestones: RoadmapMilestone[];
  weeklyActivity: WeeklyActivityPoint[];
  activityMatrix: number[];
  opportunities: OpportunityItem[];
  opportunityStages: Record<string, OpportunityStage>;
  advisorMessages: AdvisorMessage[];
  advisorInsights: AdvisorInsight[];
  advisorEngine: AdvisorEngineType;
  isGeminiConnected: boolean;
  refreshGeminiStatus: () => Promise<void>;
  clearAdvisorChat: () => void;
  isAdvisorThinking: boolean;
  voiceReplyEnabled: boolean;
  setVoiceReplyEnabled: (enabled: boolean) => void;
  notifications: NotificationItem[];
  unreadNotificationsCount: number;
  readinessScore: number;
  skillFitScore: number;
  readinessDeltaPct: number;
  completedMilestonesCount: number;
  weeklyHoursTotal: number;
  averageOpportunityMatch: number;
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  enterDemoMode: (customName?: string) => void;
  signInWithFirebase: (email: string, password: string) => Promise<{ error?: string }>;
  signUpWithFirebase: (email: string, password: string, fullName: string) => Promise<{ error?: string }>;
  signInWithGoogleFirebase: () => Promise<{ error?: string }>;
  signInWithSupabase: (email: string, password: string) => Promise<{ error?: string }>;
  signUpWithSupabase: (email: string, password: string, fullName: string) => Promise<{ error?: string }>;
  signOut: () => Promise<void>;
  updateProfile: (patch: Partial<UserProfile>) => void;
  selectTargetTrack: (trackId: string) => void;
  updateSkillLevel: (skillId: string, level: number) => void;
  toggleMilestoneStatus: (milestoneId: string, nextStatus?: MilestoneStatus) => void;
  addMilestone: (milestone: Omit<RoadmapMilestone, 'id'>) => void;
  setOpportunityStage: (opportunityId: string, stage: OpportunityStage) => void;
  logWeeklyHours: (day: string, hoursDelta: number) => void;
  sendAdvisorPrompt: (
    prompt: string,
    currentRoute?: string,
    coachMode?: AdvisorCoachMode
  ) => Promise<{ reply: string; engine: AdvisorEngineType } | null>;
  markAllNotificationsRead: () => void;
  resetDemoWorkspace: () => void;
}

export const CareerContext = createContext<CareerContextValue | null>(null);

export function useCareer(): CareerContextValue {
  const ctx = useContext(CareerContext);
  if (!ctx) throw new Error('useCareer must be used inside CareerProvider');
  return ctx;
}
