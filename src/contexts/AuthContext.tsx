import { createContext, useCallback, useEffect, useState, type ReactNode } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { isSupabaseConfigured } from '@/lib/env';
import { supabase } from '@/lib/supabase';
import { fetchProfile, type ProfileRow } from '@/services/account.service';
import {
  requestPasswordReset,
  signInWithEmail,
  signOutUser,
  signUpWithEmail,
  updateUserPassword,
  type RegisterInput,
  type RegisterResult,
} from '@/services/auth.service';

export interface AuthContextValue {
  user: User | null;
  session: Session | null;
  profile: ProfileRow | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  isConfigured: boolean;
  isRecoveryMode: boolean;
  signUp: (input: RegisterInput) => Promise<RegisterResult>;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  updatePassword: (newPassword: string) => Promise<void>;
  refreshProfile: () => Promise<void>;
  clearRecoveryMode: () => void;
}

// eslint-disable-next-line react-refresh/only-export-components
export const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<ProfileRow | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(isSupabaseConfigured && Boolean(supabase));
  const [isRecoveryMode, setIsRecoveryMode] = useState(false);

  const loadProfileSafely = useCallback(async (userId: string) => {
    try {
      const next = await fetchProfile(userId);
      setProfile(next);
    } catch {
      setProfile(null);
    }
  }, []);

  const userId = user?.id;

  const refreshProfile = useCallback(async () => {
    if (!userId) {
      setProfile(null);
      return;
    }
    await loadProfileSafely(userId);
  }, [userId, loadProfileSafely]);

  const signUp = useCallback(async (input: RegisterInput) => {
    return signUpWithEmail(input);
  }, []);

  const signIn = useCallback(async (email: string, password: string) => {
    await signInWithEmail(email, password);
  }, []);

  const signOut = useCallback(async () => {
    await signOutUser();
    setSession(null);
    setUser(null);
    setProfile(null);
    setIsRecoveryMode(false);
  }, []);

  const resetPassword = useCallback(async (email: string) => {
    await requestPasswordReset(email);
  }, []);

  const updatePassword = useCallback(async (newPassword: string) => {
    await updateUserPassword(newPassword);
    setIsRecoveryMode(false);
  }, []);

  const clearRecoveryMode = useCallback(() => {
    setIsRecoveryMode(false);
  }, []);

  useEffect(() => {
    if (!supabase) {
      return;
    }

    let isMounted = true;

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, nextSession) => {
      if (!isMounted) return;

      setSession(nextSession);
      setUser(nextSession?.user ?? null);

      if (event === 'PASSWORD_RECOVERY') {
        setIsRecoveryMode(true);
      } else if (event === 'SIGNED_OUT') {
        setProfile(null);
        setIsRecoveryMode(false);
      }

      if (nextSession?.user?.id) {
        // Defer profile query outside the synchronous auth callback to avoid deadlocks
        const uid = nextSession.user.id;
        window.setTimeout(() => {
          if (isMounted) {
            void loadProfileSafely(uid);
          }
        }, 0);
      } else {
        setProfile(null);
      }

      if (
        event === 'INITIAL_SESSION' ||
        event === 'SIGNED_IN' ||
        event === 'SIGNED_OUT' ||
        event === 'TOKEN_REFRESHED' ||
        event === 'PASSWORD_RECOVERY' ||
        event === 'USER_UPDATED'
      ) {
        setIsLoading(false);
      }
    });

    return () => {
      isMounted = false;
      subscription.unsubscribe();
    };
  }, [loadProfileSafely]);

  return (
    <AuthContext.Provider
      value={{
        user,
        session,
        profile,
        isAuthenticated: Boolean(user && session),
        isLoading,
        isConfigured: isSupabaseConfigured && Boolean(supabase),
        isRecoveryMode,
        signUp,
        signIn,
        signOut,
        resetPassword,
        updatePassword,
        refreshProfile,
        clearRecoveryMode,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
