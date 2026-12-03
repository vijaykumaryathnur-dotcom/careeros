export type ThemeMode = 'light' | 'dark';

export type DataSourceMode = 'demo' | 'supabase';

export type MilestoneStatus = 'pending' | 'in_progress' | 'completed';

export type OpportunityStage = 'none' | 'saved' | 'applied' | 'interviewing';

export interface UserProfile {
  id: string;
  fullName: string;
  email: string;
  stage: string;
  targetRoleId: string;
  weeklyHoursTarget: number;
  careerStatement: string;
  onboardingCompleted: boolean;
  archetype: string;
  workModes: {
    deepBuildPct: number;
    appliedResearchPct: number;
  };
}

export interface CareerTrack {
  id: string;
  title: string;
  category: string;
  summary: string;
  compensationRange: string;
  marketDemandDelta: string;
  readinessTarget: number;
  corePillars: string[];
  dnaWeights: {
    systems: number;
    research: number;
    product: number;
    craft: number;
    leadership: number;
  };
  requiredSkills: Record<string, number>;
}

export interface SkillItem {
  id: string;
  name: string;
  domain: 'Systems & Infra' | 'AI & Evaluation' | 'Product Engineering' | 'Architecture & Craft';
  currentLevel: number;
  targetLevel: number;
  weeklyDelta: number;
  lastPracticed: string;
}

export interface RoadmapMilestone {
  id: string;
  phase: 1 | 2 | 3;
  phaseTitle: string;
  title: string;
  description: string;
  skillId: string;
  skillDomain: string;
  estimatedHours: number;
  dueLabel: string;
  status: MilestoneStatus;
}

export interface WeeklyActivityPoint {
  day: string;
  hours: number;
  sessions: number;
  isPeak?: boolean;
}

export interface OpportunityItem {
  id: string;
  company: string;
  monogram: string;
  role: string;
  trackId: string;
  type: 'Full-time' | 'Internship' | 'Fellowship';
  compensation: string;
  location: string;
  commitment: string;
  timezone: string;
  postedLabel: string;
  requiredSkillIds: string[];
  summary: string;
}

export interface AdvisorMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  contextTag?: string;
  suggestedChips?: string[];
  notice?: string;
}

export interface AdvisorInsight {
  id: string;
  kind: 'gap' | 'action' | 'opportunity' | 'trajectory';
  label: string;
  title: string;
  rationale: string;
  actionLabel: string;
  actionRoute: string;
}

export interface NotificationItem {
  id: string;
  title: string;
  detail: string;
  time: string;
  read: boolean;
}
