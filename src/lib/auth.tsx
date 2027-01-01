import type { Session } from '@supabase/supabase-js';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { createContext, use, useEffect, useState, type ReactNode } from 'react';

import { CONSENT_VERSION } from '@/config';
import { usernameToEmail, type AgeBand } from '@/lib/account';
import { forgetAnswers } from '@/lib/answers';
import { forgetCheckIn } from '@/lib/checkIn';
import { forgetHelpTools } from '@/lib/helpTools';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';

export type Profile = {
  id: string;
  username: string;
  avatar_id: number;
  age_band: string;
  role: 'user' | 'moderator';
  consent_version: string | null;
  banned_until: string | null;
};

/** Which part of the app the person should be in right now. */
export type Stage = 'loading' | 'onboarding' | 'consent' | 'app';

type SignUpInput = {
  username: string;
  password: string;
  avatarId: number;
  ageBand: Exclude<AgeBand, 'under_16'>;
};

type AuthValue = {
  stage: Stage;
  profile: Profile | null;
  signUp: (input: SignUpInput) => Promise<void>;
  signIn: (username: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  acceptConsent: () => Promise<void>;
  setAvatar: (avatarId: number) => Promise<void>;
  /** Checks the current password first, then replaces it. */
  changePassword: (current: string, next: string) => Promise<'ok' | 'wrong_current'>;
  /** Makes a fresh recovery code. The old one stops working. */
  newRecoveryCode: () => Promise<string>;
  /** Permanently deletes the account and everything it owns. */
  deleteAccount: () => Promise<void>;
};

const AuthContext = createContext<AuthValue | null>(null);

export function useAuth() {
  const value = use(AuthContext);
  if (!value) throw new Error('useAuth must be used inside AuthProvider');
  return value;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [session, setSession] = useState<Session | null>(null);
  const [sessionLoaded, setSessionLoaded] = useState(!isSupabaseConfigured);
  // While an account is being created, stay on the sign-up screen until it is done.
  const [signingUp, setSigningUp] = useState(false);

  useEffect(() => {
    if (!isSupabaseConfigured) return;
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setSessionLoaded(true);
    });
    const { data } = supabase.auth.onAuthStateChange((_event, next) => setSession(next));
    return () => data.subscription.unsubscribe();
  }, []);

  const userId = session?.user.id;
  const profileQuery = useQuery({
    queryKey: ['profile', userId],
    enabled: Boolean(userId),
    queryFn: async () => {
      const { data, error } = await supabase
        .from('profiles')
        .select('id, username, avatar_id, age_band, role, consent_version, banned_until')
        .eq('id', userId!)
        .maybeSingle();
      if (error) throw error;
      return data as Profile | null;
    },
  });
  const profile = profileQuery.data ?? null;

  // A session whose account no longer exists (deleted elsewhere) is signed out.
  const accountGone = Boolean(userId) && profileQuery.isSuccess && profile === null;
  useEffect(() => {
    if (accountGone) supabase.auth.signOut();
  }, [accountGone]);

  let stage: Stage;
  if (!sessionLoaded) stage = 'loading';
  else if (!session || signingUp || accountGone) stage = 'onboarding';
  else if (profileQuery.isPending) stage = 'loading';
  else if (profile?.consent_version !== CONSENT_VERSION) stage = 'consent';
  else stage = 'app';

  const value: AuthValue = {
    stage,
    profile,

    async signUp({ username, password, avatarId, ageBand }) {
      setSigningUp(true);
      try {
        const { error } = await supabase.auth.signUp({
          email: usernameToEmail(username),
          password,
          options: { data: { username, avatar_id: avatarId, age_band: ageBand } },
        });
        if (error) throw error;
      } finally {
        setSigningUp(false);
      }
    },

    async signIn(username, password) {
      const { error } = await supabase.auth.signInWithPassword({
        email: usernameToEmail(username),
        password,
      });
      if (error) throw error;
    },

    async signOut() {
      await supabase.auth.signOut();
      await forgetAnswers();
      await forgetCheckIn();
      await forgetHelpTools();
      queryClient.clear();
    },

    async acceptConsent() {
      const { error } = await supabase
        .from('profiles')
        .update({ consent_version: CONSENT_VERSION })
        .eq('id', userId!);
      if (error) throw error;
      await queryClient.invalidateQueries({ queryKey: ['profile', userId] });
    },

    async setAvatar(avatarId) {
      const { error } = await supabase.from('profiles').update({ avatar_id: avatarId }).eq('id', userId!);
      if (error) throw error;
      await queryClient.invalidateQueries({ queryKey: ['profile', userId] });
    },

    async changePassword(current, next) {
      const check = await supabase.auth.signInWithPassword({
        email: usernameToEmail(profile!.username),
        password: current,
      });
      if (check.error) {
        if (check.error.status === 400) return 'wrong_current';
        throw check.error;
      }
      const { error } = await supabase.auth.updateUser({ password: next });
      if (error) throw error;
      return 'ok';
    },

    async newRecoveryCode() {
      const { data, error } = await supabase.rpc('create_recovery_code');
      if (error) throw error;
      return data as string;
    },

    async deleteAccount() {
      const { error } = await supabase.rpc('delete_my_account');
      if (error) throw error;
      // The account is gone; clear what this phone remembers of it.
      await supabase.auth.signOut({ scope: 'local' });
      await forgetAnswers();
      await forgetCheckIn();
      await forgetHelpTools();
      queryClient.clear();
    },
  };

  return <AuthContext value={value}>{children}</AuthContext>;
}
