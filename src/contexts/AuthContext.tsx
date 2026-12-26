import { createContext, useCallback, useEffect, useState, type ReactNode } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { useQueryClient } from '@tanstack/react-query';
import { isSupabaseConfigured } from '@/lib/env';
import { supabase } from '@/lib/supabase';
import { fetchProfile, type ProfileRow } from '@/services/account.service';
import {
  changeUserPasswordSecurely,
  logAuthActivity,
  requestEmailChange,
  requestPasswordReset,
  sendEmailOtp,
  signInWithEmail,
  signOutUser,
  signUpWithEmail,
  updateUserPassword,
  verifyEmailOtp,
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
  sendOtp: (email: string, shouldCreateUser?: boolean) => Promise<void>;
  verifyOtp: (email: string, token: string) => Promise<void>;
  signOut: (scope?: 'local' | 'global') => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  updatePassword: (newPassword: string) => Promise<void>;
  changePassword: (currentPassword: string, newPassword: string) => Promise<void>;
  changeEmail: (newEmail: string) => Promise<void>;
  refreshProfile: () => Promise<void>;
  clearRecoveryMode: () => void;
}

// eslint-disable-next-line react-refresh/only-export-components
export const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<ProfileRow | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(isSupabaseConfigured && Boolean(supabase));
  const [isRecoveryMode, setIsRecoveryMode] = useState(false);

  const clearPrivateQueryCache = useCallback(() => {
    queryClient.removeQueries({ queryKey: ['account'] });
    queryClient.removeQueries({ queryKey: ['orders'] });
    queryClient.removeQueries({ queryKey: ['checkout'] });
    queryClient.removeQueries({ queryKey: ['admin'] });
  }, [queryClient]);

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
    void logAuthActivity('login_success', 'password', 'success');
  }, []);

  const sendOtp = useCallback(async (email: string, shouldCreateUser = false) => {
    await sendEmailOtp(email, shouldCreateUser);
  }, []);

  const verifyOtp = useCallback(async (email: string, token: string) => {
    await verifyEmailOtp(email, token);
    void logAuthActivity('login_success', 'email_otp', 'success');
  }, []);

  const signOut = useCallback(
    async (scope: 'local' | 'global' = 'local') => {
      void logAuthActivity(scope === 'global' ? 'logout_global' : 'logout', 'session', 'success');
      await signOutUser(scope);
      clearPrivateQueryCache();
      setSession(null);
      setUser(null);
      setProfile(null);
      setIsRecoveryMode(false);
    },
    [clearPrivateQueryCache]
  );

  const resetPassword = useCallback(async (email: string) => {
    await requestPasswordReset(email);
  }, []);

  const updatePassword = useCallback(async (newPassword: string) => {
    await updateUserPassword(newPassword);
    void logAuthActivity('password_changed', 'recovery_link', 'success');
    setIsRecoveryMode(false);
  }, []);

  const userEmail = user?.email ?? null;

  const changePassword = useCallback(
    async (currentPassword: string, newPassword: string) => {
      if (!userEmail) {
        throw new Error('No email address is associated with this account.');
      }
      await changeUserPasswordSecurely(userEmail, currentPassword, newPassword);
      void logAuthActivity('password_changed', 'password', 'success');
    },
    [userEmail]
  );

  const changeEmail = useCallback(async (newEmail: string) => {
    await requestEmailChange(newEmail);
    void logAuthActivity('email_change_requested', 'session', 'pending');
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
        clearPrivateQueryCache();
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
  }, [loadProfileSafely, clearPrivateQueryCache]);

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
        sendOtp,
        verifyOtp,
        signOut,
        resetPassword,
        updatePassword,
        changePassword,
        changeEmail,
        refreshProfile,
        clearRecoveryMode,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
