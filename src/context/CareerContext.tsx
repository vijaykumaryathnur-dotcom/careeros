import React, { useEffect, useMemo, useReducer, useState } from 'react';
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
import type { AdvisorMessage, DataSourceMode, ThemeMode, UserProfile } from '../types/career';
import { careerReducer } from './careerReducer';
import { CareerContext } from './careerStore';
import {
  loadPersistedState,
  loadThemePreference,
  savePersistedState,
  saveThemePreference,
} from './persistence';

/**
 * Central state provider coordinating theme, Firebase/Supabase auth,
 * reactive skill/roadmap telemetry, and the modular AI advisor.
 */
export function CareerProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<ThemeMode>(loadThemePreference);
  const [state, dispatch] = useReducer(careerReducer, undefined, loadPersistedState);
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
    if (getStoredGeminiKey() || import.meta.env.VITE_GEMINI_API_KEY) return;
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
        dispatch({
          type: 'SYNC_AUTH_PROFILE',
          id: user.uid,
          fullName: user.displayName || undefined,
          email: user.email || undefined,
        });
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
        dispatch({
          type: 'SYNC_REMOTE_PROFILE',
          patch: {
            id: data.id,
            fullName: data.full_name || undefined,
            email: data.email || session.user.email || undefined,
            stage: data.current_stage || undefined,
            targetRoleId: data.target_role_id || undefined,
            weeklyHoursTarget: data.weekly_hours_target ?? undefined,
            careerStatement: data.career_statement || undefined,
            onboardingCompleted: Boolean(data.onboarding_completed),
          },
        });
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

  const rankedTracks = useMemo(() => rankTracksBySkillFit(state.skills, CAREER_TRACKS), [state.skills]);
  const bestFitTrack = rankedTracks[0] ?? { track: activeTrack, skillFit: 0 };
  const skillFitScore = useMemo(() => computeTrackSkillFit(state.skills, activeTrack), [state.skills, activeTrack]);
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

  const updateProfile = (patch: Partial<UserProfile>) => {
    dispatch({ type: 'UPDATE_PROFILE', patch });
    if (supabase && session?.user) {
      const next = { ...state.profile, ...patch };
      supabase
        .from('profiles')
        .upsert({
          id: session.user.id,
          full_name: next.fullName,
          current_stage: next.stage,
          target_role_id: next.targetRoleId,
          weekly_hours_target: next.weeklyHoursTarget,
          career_statement: next.careerStatement,
          onboarding_completed: next.onboardingCompleted,
        })
        .then(() => undefined);
    }
  };

  const sendAdvisorPrompt = async (
    prompt: string,
    currentRoute?: string,
    coachMode?: AdvisorCoachMode
  ) => {
    const trimmed = prompt.trim();
    if (!trimmed) return null;

    dispatch({
      type: 'PUSH_ADVISOR_MSG',
      message: { id: `u-${Date.now()}`, role: 'user', content: trimmed, timestamp: 'Just now' },
    });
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
    dispatch({
      type: 'PUSH_ADVISOR_MSG',
      message: {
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
    });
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
          dispatch({ type: 'CLEAR_CHAT' });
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
        enterDemoMode: (customName) => dispatch({ type: 'ENTER_DEMO', customName }),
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
        signOut: async () => {
          await signOutActiveSessions(firebaseUser, session);
          setFirebaseUser(null);
          setSession(null);
          dispatch({ type: 'ENTER_DEMO' });
        },
        updateProfile,
        selectTargetTrack: (trackId) => dispatch({ type: 'SELECT_TRACK', trackId }),
        updateSkillLevel: (skillId, level) => dispatch({ type: 'UPDATE_SKILL', skillId, level }),
        toggleMilestoneStatus: (milestoneId, explicitStatus) =>
          dispatch({ type: 'TOGGLE_MILESTONE', milestoneId, explicitStatus }),
        addMilestone: (milestone) => dispatch({ type: 'ADD_MILESTONE', milestone }),
        setOpportunityStage: (opportunityId, stage) =>
          dispatch({ type: 'SET_OPP_STAGE', opportunityId, stage }),
        logWeeklyHours: (day, hoursDelta) => dispatch({ type: 'LOG_WEEKLY_HOURS', day, hoursDelta }),
        sendAdvisorPrompt,
        markAllNotificationsRead: () => dispatch({ type: 'MARK_NOTIFS_READ' }),
        resetDemoWorkspace: () => dispatch({ type: 'RESET_DEMO' }),
      }}
    >
      {children}
    </CareerContext.Provider>
  );
}
