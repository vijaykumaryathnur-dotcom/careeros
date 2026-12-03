import { CAREER_TRACKS } from '../data/demoData';
import type {
  AdvisorMessage,
  MilestoneStatus,
  OpportunityStage,
  RoadmapMilestone,
  UserProfile,
} from '../types/career';
import { createFreshDemoState, type PersistedState } from './persistence';

export type CareerAction =
  | { type: 'ENTER_DEMO'; customName?: string }
  | { type: 'SYNC_AUTH_PROFILE'; id: string; fullName?: string; email?: string }
  | { type: 'SYNC_REMOTE_PROFILE'; patch: Partial<UserProfile> }
  | { type: 'UPDATE_PROFILE'; patch: Partial<UserProfile> }
  | { type: 'SELECT_TRACK'; trackId: string }
  | { type: 'UPDATE_SKILL'; skillId: string; level: number }
  | { type: 'TOGGLE_MILESTONE'; milestoneId: string; explicitStatus?: MilestoneStatus }
  | { type: 'ADD_MILESTONE'; milestone: Omit<RoadmapMilestone, 'id'> }
  | { type: 'SET_OPP_STAGE'; opportunityId: string; stage: OpportunityStage }
  | { type: 'LOG_WEEKLY_HOURS'; day: string; hoursDelta: number }
  | { type: 'PUSH_ADVISOR_MSG'; message: AdvisorMessage }
  | { type: 'CLEAR_CHAT' }
  | { type: 'MARK_NOTIFS_READ' }
  | { type: 'RESET_DEMO' };

/**
 * Pure state reducer managing student profile, skill calibration,
 * roadmap execution, weekly activity, and advisor thread state.
 */
export function careerReducer(state: PersistedState, action: CareerAction): PersistedState {
  switch (action.type) {
    case 'ENTER_DEMO':
      return {
        ...state,
        isDemoUser: true,
        profile: {
          ...state.profile,
          fullName: action.customName?.trim() || state.profile.fullName,
        },
      };

    case 'SYNC_AUTH_PROFILE':
      return {
        ...state,
        isDemoUser: false,
        profile: {
          ...state.profile,
          id: action.id,
          fullName: action.fullName || state.profile.fullName,
          email: action.email || state.profile.email,
        },
      };

    case 'SYNC_REMOTE_PROFILE':
      return {
        ...state,
        isDemoUser: false,
        profile: { ...state.profile, ...action.patch },
      };

    case 'UPDATE_PROFILE':
      return {
        ...state,
        profile: { ...state.profile, ...action.patch },
      };

    case 'SELECT_TRACK': {
      const track = CAREER_TRACKS.find((t) => t.id === action.trackId);
      if (!track) return state;
      return {
        ...state,
        profile: { ...state.profile, targetRoleId: action.trackId },
        skills: state.skills.map((skill) => ({
          ...skill,
          targetLevel: track.requiredSkills[skill.id] ?? skill.targetLevel,
        })),
      };
    }

    case 'UPDATE_SKILL': {
      const clamped = Math.max(0, Math.min(100, Math.round(action.level)));
      return {
        ...state,
        skills: state.skills.map((s) =>
          s.id === action.skillId ? { ...s, currentLevel: clamped, lastPracticed: 'Just now' } : s
        ),
      };
    }

    case 'TOGGLE_MILESTONE': {
      let boostedSkillId: string | null = null;
      let delta = 0;

      const nextMilestones = state.milestones.map((m) => {
        if (m.id !== action.milestoneId) return m;
        const nextStatus: MilestoneStatus =
          action.explicitStatus ??
          (m.status === 'completed'
            ? 'pending'
            : m.status === 'in_progress'
            ? 'completed'
            : 'in_progress');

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
        ? state.skills.map((s) =>
            s.id === boostedSkillId
              ? { ...s, currentLevel: Math.max(10, Math.min(99, s.currentLevel + delta)) }
              : s
          )
        : state.skills;

      return { ...state, milestones: nextMilestones, skills: nextSkills };
    }

    case 'ADD_MILESTONE':
      return {
        ...state,
        milestones: [
          ...state.milestones,
          { ...action.milestone, id: `custom-${Date.now()}` },
        ],
      };

    case 'SET_OPP_STAGE':
      return {
        ...state,
        opportunityStages: {
          ...state.opportunityStages,
          [action.opportunityId]: action.stage,
        },
      };

    case 'LOG_WEEKLY_HOURS': {
      const updated = state.weeklyActivity.map((pt) =>
        pt.day === action.day
          ? {
              ...pt,
              hours: Number(Math.max(0, pt.hours + action.hoursDelta).toFixed(1)),
              sessions: pt.sessions + (action.hoursDelta > 0 ? 1 : 0),
            }
          : pt
      );
      const maxHours = Math.max(...updated.map((d) => d.hours));
      return {
        ...state,
        weeklyActivity: updated.map((d) => ({ ...d, isPeak: d.hours === maxHours })),
      };
    }

    case 'PUSH_ADVISOR_MSG':
      return {
        ...state,
        advisorMessages: [...state.advisorMessages, action.message],
      };

    case 'CLEAR_CHAT':
      return { ...state, advisorMessages: [] };

    case 'MARK_NOTIFS_READ':
      return {
        ...state,
        notifications: state.notifications.map((n) => ({ ...n, read: true })),
      };

    case 'RESET_DEMO':
      return createFreshDemoState();

    default:
      return state;
  }
}
