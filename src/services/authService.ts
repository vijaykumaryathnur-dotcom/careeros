import type { Session } from '@supabase/supabase-js';
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut as firebaseSignOut,
  updateProfile as updateFirebaseProfile,
  type User as FirebaseUser,
} from 'firebase/auth';
import { firebaseAuth, googleProvider } from '../lib/firebase';
import { supabase } from '../lib/supabase';

export interface AuthActionResult {
  error?: string;
}

const FIREBASE_MISSING_MSG =
  'Firebase env vars are not configured. Add VITE_FIREBASE_* keys to .env or enter Demo Mode.';
const SUPABASE_MISSING_MSG =
  'Supabase env vars are not configured. Use Demo Mode or add .env keys.';

/** Authenticates an existing student with Firebase Email & Password. */
export async function signInFirebaseEmail(email: string, password: string): Promise<AuthActionResult> {
  if (!firebaseAuth) return { error: FIREBASE_MISSING_MSG };
  try {
    await signInWithEmailAndPassword(firebaseAuth, email, password);
    return {};
  } catch (err) {
    return { error: err instanceof Error ? err.message : 'Firebase sign-in failed.' };
  }
}

/** Registers a new student account with Firebase Email & Password and sets display name. */
export async function signUpFirebaseEmail(
  email: string,
  password: string,
  fullName: string
): Promise<AuthActionResult> {
  if (!firebaseAuth) return { error: FIREBASE_MISSING_MSG };
  try {
    const cred = await createUserWithEmailAndPassword(firebaseAuth, email, password);
    if (cred.user && fullName.trim()) {
      await updateFirebaseProfile(cred.user, { displayName: fullName.trim() });
    }
    return {};
  } catch (err) {
    return { error: err instanceof Error ? err.message : 'Firebase sign-up failed.' };
  }
}

/** Authenticates with Google OAuth popup via Firebase Auth. */
export async function signInFirebaseGoogle(): Promise<AuthActionResult> {
  if (!firebaseAuth) return { error: FIREBASE_MISSING_MSG };
  try {
    await signInWithPopup(firebaseAuth, googleProvider);
    return {};
  } catch (err) {
    return { error: err instanceof Error ? err.message : 'Google sign-in failed.' };
  }
}

/** Authenticates an existing student with Supabase Auth. */
export async function signInSupabaseEmail(email: string, password: string): Promise<AuthActionResult> {
  if (!supabase) return { error: SUPABASE_MISSING_MSG };
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  return error ? { error: error.message } : {};
}

/** Creates a Supabase Auth account and seeds the student profile row. */
export async function signUpSupabaseEmail(
  email: string,
  password: string,
  fullName: string,
  targetRoleId: string,
  weeklyHoursTarget: number
): Promise<AuthActionResult> {
  if (!supabase) return { error: SUPABASE_MISSING_MSG };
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
      target_role_id: targetRoleId,
      weekly_hours_target: weeklyHoursTarget,
    });
  }
  return {};
}

/** Signs out of active Firebase and/or Supabase sessions cleanly. */
export async function signOutActiveSessions(
  firebaseUser: FirebaseUser | null,
  session: Session | null
): Promise<void> {
  if (firebaseAuth && firebaseUser) {
    await firebaseSignOut(firebaseAuth);
  }
  if (supabase && session) {
    await supabase.auth.signOut();
  }
}
