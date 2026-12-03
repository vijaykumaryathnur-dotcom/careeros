import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut as firebaseSignOut,
  updateProfile as updateFirebaseProfile,
  type User as FirebaseUser,
} from 'firebase/auth';
import {
  CAREER_TRACKS,
  DEMO_30DAY_MATRIX,
  DEMO_MILESTONES,
  DEMO_NOTIFICATIONS,
  DEMO_OPPORTUNITIES,
  DEMO_PROFILE,
  DEMO_SKILLS,
  DEMO_WEEKLY_ACTIVITY,
} from '../data/demoData';
import {
  buildInitialBriefingContent,
  computeOpportunityMatch,
  computeReadinessScore,
  computeTrackSkillFit,
  rankTracksBySkillFit,
} from '../lib/careerMetrics';
import { firebaseAuth, googleProvider, isFirebaseConfigured } from '../lib/firebase';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import {
  askCareerAdvisor,
  checkServerGeminiStatus,
  generateContextualInsights,
  getStoredGeminiKey,
  resetGeminiThread,
  type AdvisorCoachMode,
  type AdvisorEngineType,
} from '../services/aiAdvisor';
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

interface CareerContextValue {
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

const STORAGE_KEY = 'careeros_state_v3';
const THEME_KEY = 'careeros_theme_v1';

interface PersistedState {
  isDemoUser: boolean;
  profile: UserProfile;
  skills: SkillItem[];
  milestones: RoadmapMilestone[];
  weeklyActivity: WeeklyActivityPoint[];
  opportunityStages: Record<string, OpportunityStage>;
  advisorMessages: AdvisorMessage[];
  notifications: NotificationItem[];
}

function loadInitialState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      return JSON.parse(raw) as PersistedState;
    }
  } catch {
    // ignore storage corruption
  }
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

const CareerContext = createContext<CareerContextValue | null>(null);

export function CareerProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<ThemeMode>(() => {
    try {
      const saved = localStorage.getItem(THEME_KEY);
      if (saved === 'dark' || saved === 'light') return saved;
    } catch {
      // ignore
    }
    return 'light';
  });

  const [state, setState] = useState<PersistedState>(loadInitialState);
  const [session, setSession] = useState<Session | null>(null);
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [isAdvisorThinking, setIsAdvisorThinking] = useState(false);
  const [advisorEngine, setAdvisorEngine] = useState<AdvisorEngineType>('local-heuristic');
  const [isGeminiConnected, setIsGeminiConnected] = useState(() =>
    Boolean(getStoredGeminiKey() || import.meta.env.VITE_GEMINI_API_KEY)
  );
  const [voiceReplyEnabled, setVoiceReplyEnabled] = useState(true);

  const refreshGeminiStatus = async () => {
    const hasClient = Boolean(getStoredGeminiKey() || import.meta.env.VITE_GEMINI_API_KEY);
    if (hasClient) {
      setIsGeminiConnected(true);
      setAdvisorEngine('gemini-live');
      return;
    }
    const serverStatus = await checkServerGeminiStatus();
    setIsGeminiConnected(serverStatus.configured);
    if (serverStatus.configured) {
      setAdvisorEngine('gemini-live');
    } else {
      setAdvisorEngine('local-heuristic');
    }
  };

  useEffect(() => {
    const hasClient = Boolean(getStoredGeminiKey() || import.meta.env.VITE_GEMINI_API_KEY);
    if (hasClient) return;
    let active = true;
    checkServerGeminiStatus().then((serverStatus) => {
      if (!active || !serverStatus.configured) return;
      setIsGeminiConnected(true);
      setAdvisorEngine('gemini-live');
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch {
      // ignore
    }
  }, [theme]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore
    }
  }, [state]);

  useEffect(() => {
    if (!firebaseAuth) return;
    const unsubscribe = onAuthStateChanged(firebaseAuth, (user) => {
      setFirebaseUser(user);
      if (user) {
        setState((prev) => ({
          ...prev,
          isDemoUser: false,
          profile: {
            ...prev.profile,
            id: user.uid,
            fullName: user.displayName || prev.profile.fullName,
            email: user.email || prev.profile.email,
          },
        }));
      }
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session ?? null);
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
    });
    return () => {
      listener.subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!supabase || !session?.user) return;
    const userId = session.user.id;
    supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .maybeSingle()
      .then(({ data }) => {
        if (data) {
          setState((prev) => ({
            ...prev,
            isDemoUser: false,
            profile: {
              ...prev.profile,
              id: data.id,
              fullName: data.full_name || prev.profile.fullName,
              email: data.email || session.user.email || prev.profile.email,
              stage: data.current_stage || prev.profile.stage,
              targetRoleId: data.target_role_id || prev.profile.targetRoleId,
              weeklyHoursTarget: data.weekly_hours_target ?? prev.profile.weeklyHoursTarget,
              careerStatement: data.career_statement || prev.profile.careerStatement,
              onboardingCompleted: Boolean(data.onboarding_completed),
            },
          }));
        }
      });
  }, [session]);

  const dataSource: DataSourceMode = isSupabaseConfigured && session ? 'supabase' : 'demo';

  const activeTrack = useMemo(
    () => CAREER_TRACKS.find((t) => t.id === state.profile.targetRoleId) ?? CAREER_TRACKS[0],
    [state.profile.targetRoleId]
  );

  const completedMilestonesCount = useMemo(
    () => state.milestones.filter((m) => m.status === 'completed').length,
    [state.milestones]
  );

  const rankedTracks = useMemo(
    () => rankTracksBySkillFit(state.skills, CAREER_TRACKS),
    [state.skills]
  );

  const bestFitTrack = rankedTracks[0] ?? { track: activeTrack, skillFit: 0 };

  const skillFitScore = useMemo(
    () => computeTrackSkillFit(state.skills, activeTrack),
    [state.skills, activeTrack]
  );

  const readinessScore = useMemo(
    () => computeReadinessScore(state.skills, activeTrack, state.milestones),
    [state.skills, activeTrack, state.milestones]
  );

  const readinessDeltaPct = useMemo(() => {
    const base = 12.4 + completedMilestonesCount * 2.1;
    return Number(base.toFixed(1));
  }, [completedMilestonesCount]);

  const weeklyHoursTotal = useMemo(
    () => Number(state.weeklyActivity.reduce((acc, d) => acc + d.hours, 0).toFixed(1)),
    [state.weeklyActivity]
  );

  const averageOpportunityMatch = useMemo(() => {
    const scores = DEMO_OPPORTUNITIES.map((opp) =>
      computeOpportunityMatch(opp, state.skills, activeTrack.id)
    );
    return Math.round(scores.reduce((a, b) => a + b, 0) / scores.length);
  }, [state.skills, activeTrack.id]);

  // Dynamic initial briefing keeps numbers synchronized with live state
  const liveInitialBriefing: AdvisorMessage = useMemo(
    () => ({
      id: 'msg-initial',
      role: 'assistant',
      timestamp: 'Live',
      contextTag: 'Readiness Briefing',
      content: buildInitialBriefingContent(state.skills, activeTrack, state.milestones),
    }),
    [state.skills, activeTrack, state.milestones]
  );

  const advisorMessages = useMemo(
    () => [liveInitialBriefing, ...state.advisorMessages],
    [liveInitialBriefing, state.advisorMessages]
  );

  const advisorInsights = useMemo(
    () =>
      generateContextualInsights({
        profile: state.profile,
        track: activeTrack,
        tracks: CAREER_TRACKS,
        skills: state.skills,
        milestones: state.milestones,
        opportunities: DEMO_OPPORTUNITIES,
        readinessScore,
        skillFitScore,
      }),
    [state.profile, activeTrack, state.skills, state.milestones, readinessScore, skillFitScore]
  );

  const unreadNotificationsCount = useMemo(
    () => state.notifications.filter((n) => !n.read).length,
    [state.notifications]
  );

  const setTheme = (next: ThemeMode) => setThemeState(next);
  const toggleTheme = () => setThemeState((prev) => (prev === 'light' ? 'dark' : 'light'));

  const enterDemoMode = (customName?: string) => {
    setState((prev) => ({
      ...prev,
      isDemoUser: true,
      profile: {
        ...prev.profile,
        fullName: customName?.trim() || prev.profile.fullName,
      },
    }));
  };

  const signInWithFirebase = async (email: string, password: string) => {
    if (!firebaseAuth) {
      return {
        error: 'Firebase env vars are not configured. Add VITE_FIREBASE_* keys to .env or enter Demo Mode.',
      };
    }
    try {
      await signInWithEmailAndPassword(firebaseAuth, email, password);
      return {};
    } catch (err) {
      return { error: err instanceof Error ? err.message : 'Firebase sign-in failed.' };
    }
  };

  const signUpWithFirebase = async (email: string, password: string, fullName: string) => {
    if (!firebaseAuth) {
      return {
        error: 'Firebase env vars are not configured. Add VITE_FIREBASE_* keys to .env or enter Demo Mode.',
      };
    }
    try {
      const cred = await createUserWithEmailAndPassword(firebaseAuth, email, password);
      if (cred.user && fullName.trim()) {
        await updateFirebaseProfile(cred.user, { displayName: fullName.trim() });
      }
      return {};
    } catch (err) {
      return { error: err instanceof Error ? err.message : 'Firebase sign-up failed.' };
    }
  };

  const signInWithGoogleFirebase = async () => {
    if (!firebaseAuth) {
      return {
        error: 'Firebase env vars are not configured. Add VITE_FIREBASE_* keys to .env or enter Demo Mode.',
      };
    }
    try {
      await signInWithPopup(firebaseAuth, googleProvider);
      return {};
    } catch (err) {
      return { error: err instanceof Error ? err.message : 'Google sign-in failed.' };
    }
  };

  const signInWithSupabase = async (email: string, password: string) => {
    if (!supabase) {
      return { error: 'Supabase env vars are not configured. Use Demo Mode or add .env keys.' };
    }
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) return { error: error.message };
    return {};
  };

  const signUpWithSupabase = async (email: string, password: string, fullName: string) => {
    if (!supabase) {
      return { error: 'Supabase env vars are not configured. Use Demo Mode or add .env keys.' };
    }
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { full_name: fullName } },
    });
    if (error) return { error: error.message };
    if (data.user) {
      await supabase.from('profiles').upsert({
        id: data.user.id,
        full_name: fullName,
        email,
        target_role_id: state.profile.targetRoleId,
        weekly_hours_target: state.profile.weeklyHoursTarget,
      });
    }
    return {};
  };

  const signOut = async () => {
    if (firebaseAuth && firebaseUser) {
      await firebaseSignOut(firebaseAuth);
    }
    if (supabase && session) {
      await supabase.auth.signOut();
    }
    setFirebaseUser(null);
    setSession(null);
    setState((prev) => ({ ...prev, isDemoUser: true }));
  };

  const updateProfile = (patch: Partial<UserProfile>) => {
    setState((prev) => {
      const nextProfile = { ...prev.profile, ...patch };
      if (supabase && session?.user) {
        supabase
          .from('profiles')
          .upsert({
            id: session.user.id,
            full_name: nextProfile.fullName,
            current_stage: nextProfile.stage,
            target_role_id: nextProfile.targetRoleId,
            weekly_hours_target: nextProfile.weeklyHoursTarget,
            career_statement: nextProfile.careerStatement,
            onboarding_completed: nextProfile.onboardingCompleted,
          })
          .then(() => undefined);
      }
      return { ...prev, profile: nextProfile };
    });
  };

  const selectTargetTrack = (trackId: string) => {
    const track = CAREER_TRACKS.find((t) => t.id === trackId);
    if (!track) return;
    setState((prev) => ({
      ...prev,
      profile: { ...prev.profile, targetRoleId: trackId },
      skills: prev.skills.map((skill) => ({
        ...skill,
        targetLevel: track.requiredSkills[skill.id] ?? skill.targetLevel,
      })),
    }));
  };

  const updateSkillLevel = (skillId: string, level: number) => {
    const clamped = Math.max(0, Math.min(100, Math.round(level)));
    setState((prev) => ({
      ...prev,
      skills: prev.skills.map((s) =>
        s.id === skillId ? { ...s, currentLevel: clamped, lastPracticed: 'Just now' } : s
      ),
    }));
  };

  const toggleMilestoneStatus = (milestoneId: string, explicitStatus?: MilestoneStatus) => {
    setState((prev) => {
      let boostedSkillId: string | null = null;
      let delta = 0;

      const nextMilestones = prev.milestones.map((m) => {
        if (m.id !== milestoneId) return m;
        const nextStatus: MilestoneStatus =
          explicitStatus ??
          (m.status === 'completed' ? 'pending' : m.status === 'in_progress' ? 'completed' : 'in_progress');
        if (nextStatus === 'completed' && m.status !== 'completed') {
          boostedSkillId = m.skillId;
          delta = 4;
        } else if (m.status === 'completed' && nextStatus !== 'completed') {
          boostedSkillId = m.skillId;
          delta = -4;
        }
        return { ...m, status: nextStatus };
      });

      const nextSkills = boostedSkillId
        ? prev.skills.map((s) =>
            s.id === boostedSkillId
              ? { ...s, currentLevel: Math.max(10, Math.min(99, s.currentLevel + delta)) }
              : s
          )
        : prev.skills;

      return { ...prev, milestones: nextMilestones, skills: nextSkills };
    });
  };

  const addMilestone = (milestone: Omit<RoadmapMilestone, 'id'>) => {
    setState((prev) => ({
      ...prev,
      milestones: [
        ...prev.milestones,
        {
          ...milestone,
          id: `custom-${Date.now()}`,
        },
      ],
    }));
  };

  const setOpportunityStage = (opportunityId: string, stage: OpportunityStage) => {
    setState((prev) => ({
      ...prev,
      opportunityStages: {
        ...prev.opportunityStages,
        [opportunityId]: stage,
      },
    }));
  };

  const logWeeklyHours = (day: string, hoursDelta: number) => {
    setState((prev) => {
      const updated = prev.weeklyActivity.map((pt) =>
        pt.day === day
          ? {
              ...pt,
              hours: Number(Math.max(0, pt.hours + hoursDelta).toFixed(1)),
              sessions: pt.sessions + (hoursDelta > 0 ? 1 : 0),
            }
          : pt
      );
      const maxHours = Math.max(...updated.map((d) => d.hours));
      return {
        ...prev,
        weeklyActivity: updated.map((d) => ({ ...d, isPeak: d.hours === maxHours })),
      };
    });
  };

  const sendAdvisorPrompt = async (
    prompt: string,
    currentRoute?: string,
    coachMode?: AdvisorCoachMode
  ) => {
    const trimmed = prompt.trim();
    if (!trimmed) return null;

    const userMsg: AdvisorMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      content: trimmed,
      timestamp: 'Just now',
    };

    setState((prev) => ({
      ...prev,
      advisorMessages: [...prev.advisorMessages, userMsg],
    }));
    setIsAdvisorThinking(true);

    const result = await askCareerAdvisor(trimmed, {
      profile: state.profile,
      track: activeTrack,
      tracks: CAREER_TRACKS,
      skills: state.skills,
      milestones: state.milestones,
      opportunities: DEMO_OPPORTUNITIES,
      readinessScore,
      skillFitScore,
      currentRoute,
      coachMode,
    });

    setAdvisorEngine(result.engine);
    const assistantMsg: AdvisorMessage = {
      id: `a-${Date.now() + 1}`,
      role: 'assistant',
      content: result.reply,
      timestamp: 'Just now',
      contextTag:
        result.engine === 'gemini-live'
          ? 'Gemini Live'
          : result.engine === 'remote-llm'
          ? 'Live AI Advisor'
          : 'CareerOS Advisor',
      suggestedChips: result.suggestedChips,
      notice: result.notice,
    };

    setState((prev) => ({
      ...prev,
      advisorMessages: [...prev.advisorMessages, assistantMsg],
    }));
    setIsAdvisorThinking(false);
    return result;
  };

  const clearAdvisorChat = () => {
    resetGeminiThread();
    setState((prev) => ({
      ...prev,
      advisorMessages: [],
    }));
  };

  const markAllNotificationsRead = () => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({ ...n, read: true })),
    }));
  };

  const resetDemoWorkspace = () => {
    const fresh: PersistedState = {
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
    setState(fresh);
  };

  return (
    <CareerContext.Provider
      value={{
        theme,
        toggleTheme,
        setTheme,
        dataSource,
        isSupabaseReady: isSupabaseConfigured,
        isFirebaseReady: isFirebaseConfigured,
        session,
        firebaseUser,
        isAuthenticated: Boolean(session || firebaseUser) || state.isDemoUser,
        isDemoUser: state.isDemoUser && !session && !firebaseUser,
        profile: state.profile,
        tracks: CAREER_TRACKS,
        activeTrack,
        rankedTracks,
        bestFitTrack,
        skills: state.skills,
        milestones: state.milestones,
        weeklyActivity: state.weeklyActivity,
        activityMatrix: DEMO_30DAY_MATRIX,
        opportunities: DEMO_OPPORTUNITIES,
        opportunityStages: state.opportunityStages,
        advisorMessages,
        advisorInsights,
        advisorEngine,
        isGeminiConnected,
        refreshGeminiStatus,
        clearAdvisorChat,
        isAdvisorThinking,
        voiceReplyEnabled,
        setVoiceReplyEnabled,
        notifications: state.notifications,
        unreadNotificationsCount,
        readinessScore,
        skillFitScore,
        readinessDeltaPct,
        completedMilestonesCount,
        weeklyHoursTotal,
        averageOpportunityMatch,
        searchQuery,
        setSearchQuery,
        enterDemoMode,
        signInWithFirebase,
        signUpWithFirebase,
        signInWithGoogleFirebase,
        signInWithSupabase,
        signUpWithSupabase,
        signOut,
        updateProfile,
        selectTargetTrack,
        updateSkillLevel,
        toggleMilestoneStatus,
        addMilestone,
        setOpportunityStage,
        logWeeklyHours,
        sendAdvisorPrompt,
        markAllNotificationsRead,
        resetDemoWorkspace,
      }}
    >
      {children}
    </CareerContext.Provider>
  );
}

export function useCareer() {
  const ctx = useContext(CareerContext);
  if (!ctx) throw new Error('useCareer must be used inside CareerProvider');
  return ctx;
}
