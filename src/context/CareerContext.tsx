import React, { useEffect, useMemo, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import { onAuthStateChanged, type User as FirebaseUser } from 'firebase/auth';
import {
  CAREER_TRACKS,
  DEMO_30DAY_MATRIX,
  DEMO_OPPORTUNITIES,
} from '../data/demoData';
import {
  buildInitialBriefingContent,
  computeOpportunityMatch,
  computeReadinessScore,
  computeTrackSkillFit,
  rankTracksBySkillFit,
} from '../lib/careerMetrics';
import { firebaseAuth, isFirebaseConfigured } from '../lib/firebase';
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
import {
  signInFirebaseEmail,
  signInFirebaseGoogle,
  signInSupabaseEmail,
  signOutActiveSessions,
  signUpFirebaseEmail,
  signUpSupabaseEmail,
} from '../services/authService';
import type {
  AdvisorMessage,
  DataSourceMode,
  MilestoneStatus,
  OpportunityStage,
  RoadmapMilestone,
  ThemeMode,
  UserProfile,
} from '../types/career';
import { CareerContext } from './careerStore';
import {
  createFreshDemoState,
  loadPersistedState,
  loadThemePreference,
  savePersistedState,
  saveThemePreference,
  type PersistedState,
} from './persistence';

/**
 * Central state provider coordinating theme, Firebase/Supabase auth,
 * reactive skill/roadmap telemetry, and the modular AI advisor.
 */
export function CareerProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<ThemeMode>(loadThemePreference);
  const [state, setState] = useState<PersistedState>(loadPersistedState);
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
    setAdvisorEngine(serverStatus.configured ? 'gemini-live' : 'local-heuristic');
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
    document.documentElement.classList.toggle('dark', theme === 'dark');
    saveThemePreference(theme);
  }, [theme]);

  useEffect(() => {
    savePersistedState(state);
  }, [state]);

  useEffect(() => {
    if (!firebaseAuth) return;
    return onAuthStateChanged(firebaseAuth, (user) => {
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
  }, []);

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => setSession(data.session ?? null));
    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
    });
    return () => listener.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!supabase || !session?.user) return;
    supabase
      .from('profiles')
      .select('*')
      .eq('id', session.user.id)
      .maybeSingle()
      .then(({ data }) => {
        if (!data) return;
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

  const readinessDeltaPct = useMemo(
    () => Number((12.4 + completedMilestonesCount * 2.1).toFixed(1)),
    [completedMilestonesCount]
  );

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

  const signOut = async () => {
    await signOutActiveSessions(firebaseUser, session);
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
      milestones: [...prev.milestones, { ...milestone, id: `custom-${Date.now()}` }],
    }));
  };

  const setOpportunityStage = (opportunityId: string, stage: OpportunityStage) => {
    setState((prev) => ({
      ...prev,
      opportunityStages: { ...prev.opportunityStages, [opportunityId]: stage },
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
      return { ...prev, weeklyActivity: updated.map((d) => ({ ...d, isPeak: d.hours === maxHours })) };
    });
  };

  const sendAdvisorPrompt = async (
    prompt: string,
    currentRoute?: string,
    coachMode?: AdvisorCoachMode
  ) => {
    const trimmed = prompt.trim();
    if (!trimmed) return null;

    setState((prev) => ({
      ...prev,
      advisorMessages: [
        ...prev.advisorMessages,
        { id: `u-${Date.now()}`, role: 'user', content: trimmed, timestamp: 'Just now' },
      ],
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
    setState((prev) => ({
      ...prev,
      advisorMessages: [
        ...prev.advisorMessages,
        {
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
        },
      ],
    }));
    setIsAdvisorThinking(false);
    return result;
  };

  return (
    <CareerContext.Provider
      value={{
        theme,
        toggleTheme: () => setThemeState((prev) => (prev === 'light' ? 'dark' : 'light')),
        setTheme: (next) => setThemeState(next),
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
        clearAdvisorChat: () => {
          resetGeminiThread();
          setState((prev) => ({ ...prev, advisorMessages: [] }));
        },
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
        signInWithFirebase: signInFirebaseEmail,
        signUpWithFirebase: signUpFirebaseEmail,
        signInWithGoogleFirebase: signInFirebaseGoogle,
        signInWithSupabase: signInSupabaseEmail,
        signUpWithSupabase: (email, password, fullName) =>
          signUpSupabaseEmail(
            email,
            password,
            fullName,
            state.profile.targetRoleId,
            state.profile.weeklyHoursTarget
          ),
        signOut,
        updateProfile,
        selectTargetTrack,
        updateSkillLevel,
        toggleMilestoneStatus,
        addMilestone,
        setOpportunityStage,
        logWeeklyHours,
        sendAdvisorPrompt,
        markAllNotificationsRead: () =>
          setState((prev) => ({
            ...prev,
            notifications: prev.notifications.map((n) => ({ ...n, read: true })),
          })),
        resetDemoWorkspace: () => setState(createFreshDemoState()),
      }}
    >
      {children}
    </CareerContext.Provider>
  );
}
