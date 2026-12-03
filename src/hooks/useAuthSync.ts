import { useEffect, useState, type Dispatch } from 'react';
import type { Session } from '@supabase/supabase-js';
import { onAuthStateChanged, type User as FirebaseUser } from 'firebase/auth';
import { firebaseAuth } from '../lib/firebase';
import { supabase } from '../lib/supabase';
import type { CareerAction } from '../context/careerReducer';

/**
 * Synchronizes Firebase Auth and Supabase session state into the CareerOS reducer.
 */
export function useAuthSync(dispatch: Dispatch<CareerAction>) {
  const [session, setSession] = useState<Session | null>(null);
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);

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
  }, [dispatch]);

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
  }, [session, dispatch]);

  return { session, setSession, firebaseUser, setFirebaseUser };
}
