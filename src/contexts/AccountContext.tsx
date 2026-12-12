import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import type { User } from '@supabase/supabase-js';
import { getSupabaseClient, isSupabaseConfigured } from '@/lib/supabase';
import { readCachedStorage, writeCachedStorage, removeCachedStorage } from '@/lib/cache';
import type { PlanTier } from '@/types/database';

export interface WebAccount {
  id: string;
  name: string;
  email: string;
  plan: PlanTier;
  createdAt: string;
  provider: 'supabase' | 'local';
}

export type AuthModalTab = 'signup' | 'signin' | 'upgrade' | 'forgot';

export interface AuthActionResult {
  error?: string;
  message?: string;
}

interface AccountContextType {
  account: WebAccount | null;
  loading: boolean;
  isSupabaseReady: boolean;
  authModalOpen: boolean;
  openAuthModal: (initialTab?: AuthModalTab) => void;
  closeAuthModal: () => void;
  authModalTab: AuthModalTab;
  setAuthModalTab: (tab: AuthModalTab) => void;
  signUp: (name: string, email: string, password: string) => Promise<AuthActionResult>;
  signIn: (email: string, password: string) => Promise<AuthActionResult>;
  signInWithOAuth: (provider: 'google' | 'github') => Promise<AuthActionResult>;
  resetPassword: (email: string) => Promise<AuthActionResult>;
  signOut: () => Promise<void>;
}

const ACCOUNT_CACHE_KEY = 'statecraft-account-v2';
const ACCOUNT_CACHE_TTL_MS = 1000 * 60 * 60 * 24 * 7; // 7 days

const AccountContext = createContext<AccountContextType | undefined>(undefined);

function userToFallbackAccount(user: User): WebAccount {
  const email = (user.email ?? '').toLowerCase();
  const metaName =
    (user.user_metadata?.full_name as string | undefined) ||
    (user.user_metadata?.name as string | undefined) ||
    email.split('@')[0] ||
    'User';
  return {
    id: user.id,
    name: metaName,
    email,
    plan: 'free',
    createdAt: user.created_at ?? new Date().toISOString(),
    provider: 'supabase',
  };
}

export function AccountProvider({ children }: { children: React.ReactNode }) {
  const [account, setAccount] = useState<WebAccount | null>(() =>
    readCachedStorage<WebAccount>(ACCOUNT_CACHE_KEY)
  );
  const [loading, setLoading] = useState<boolean>(isSupabaseConfigured);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalTab, setAuthModalTab] = useState<AuthModalTab>('signup');

  const persistAccount = useCallback((next: WebAccount | null) => {
    setAccount(next);
    if (next) {
      writeCachedStorage(ACCOUNT_CACHE_KEY, next, ACCOUNT_CACHE_TTL_MS);
    } else {
      removeCachedStorage(ACCOUNT_CACHE_KEY);
    }
  }, []);

  const hydrateFromSupabaseUser = useCallback(
    async (user: User | null) => {
      if (!user) {
        persistAccount(null);
        return;
      }
      const fallback = userToFallbackAccount(user);
      // Immediately set fallback so UI updates with zero latency
      persistAccount(fallback);

      const supabase = await getSupabaseClient();
      if (!supabase) return;

      const { data: profile } = await supabase
        .from('profiles')
        .select('id, email, full_name, plan, created_at')
        .eq('id', user.id)
        .maybeSingle();

      if (profile) {
        persistAccount({
          id: profile.id,
          name: profile.full_name?.trim() || fallback.name,
          email: profile.email || fallback.email,
          plan: profile.plan ?? 'free',
          createdAt: profile.created_at ?? fallback.createdAt,
          provider: 'supabase',
        });
      }
    },
    [persistAccount]
  );

  // Sync live Supabase auth session & listen for auth state changes
  useEffect(() => {
    if (!isSupabaseConfigured) {
      setLoading(false);
      return;
    }

    let mounted = true;
    let unsubscribe: (() => void) | undefined;

    getSupabaseClient()
      .then((supabase) => {
        if (!mounted || !supabase) return;
        const {
          data: { subscription },
        } = supabase.auth.onAuthStateChange((_event, session) => {
          void hydrateFromSupabaseUser(session?.user ?? null);
        });
        unsubscribe = () => subscription.unsubscribe();
        return supabase.auth.getSession().then(({ data }) => {
          if (!mounted) return;
          return hydrateFromSupabaseUser(data.session?.user ?? null);
        });
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });

    return () => {
      mounted = false;
      unsubscribe?.();
    };
  }, [hydrateFromSupabaseUser]);

  const openAuthModal = useCallback((tab: AuthModalTab = 'signup') => {
    setAuthModalTab(tab);
    setAuthModalOpen(true);
  }, []);

  const closeAuthModal = useCallback(() => {
    setAuthModalOpen(false);
  }, []);

  const signUp = useCallback(
    async (name: string, email: string, password: string): Promise<AuthActionResult> => {
      const cleanEmail = email.trim().toLowerCase();
      const cleanName = name.trim() || cleanEmail.split('@')[0];

      const supabase = await getSupabaseClient();
      if (supabase) {
        const { data, error } = await supabase.auth.signUp({
          email: cleanEmail,
          password,
          options: {
            data: { full_name: cleanName },
            emailRedirectTo: `${window.location.origin}/simulator`,
          },
        });
        if (error) return { error: error.message };
        if (data.user && !data.session) {
          return {
            message: 'Check your inbox to confirm your email address, then sign in.',
          };
        }
        if (data.user) {
          await hydrateFromSupabaseUser(data.user);
        }
        return {};
      }

      // Local-first preview account before Supabase env vars are attached
      persistAccount({
        id: `local_${Date.now()}`,
        name: cleanName,
        email: cleanEmail,
        plan: 'free',
        createdAt: new Date().toISOString(),
        provider: 'local',
      });
      return {};
    },
    [hydrateFromSupabaseUser, persistAccount]
  );

  const signIn = useCallback(
    async (email: string, password: string): Promise<AuthActionResult> => {
      const cleanEmail = email.trim().toLowerCase();

      const supabase = await getSupabaseClient();
      if (supabase) {
        const { data, error } = await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password,
        });
        if (error) return { error: error.message };
        if (data.user) {
          await hydrateFromSupabaseUser(data.user);
        }
        return {};
      }

      persistAccount({
        id: `local_${Date.now()}`,
        name: cleanEmail.split('@')[0],
        email: cleanEmail,
        plan: 'free',
        createdAt: new Date().toISOString(),
        provider: 'local',
      });
      return {};
    },
    [hydrateFromSupabaseUser, persistAccount]
  );

  const signInWithOAuth = useCallback(
    async (provider: 'google' | 'github'): Promise<AuthActionResult> => {
      const supabase = await getSupabaseClient();
      if (supabase) {
        const { error } = await supabase.auth.signInWithOAuth({
          provider,
          options: {
            redirectTo: `${window.location.origin}/simulator`,
          },
        });
        if (error) return { error: error.message };
        return {};
      }

      // Local fallback when Supabase credentials are not yet set
      const demoEmail = provider === 'google' ? 'user@gmail.com' : 'dev@github.com';
      persistAccount({
        id: `local_${provider}_${Date.now()}`,
        name: provider === 'google' ? 'Google User' : 'GitHub User',
        email: demoEmail,
        plan: 'free',
        createdAt: new Date().toISOString(),
        provider: 'local',
      });
      return {};
    },
    [persistAccount]
  );

  const resetPassword = useCallback(async (email: string): Promise<AuthActionResult> => {
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      return { error: 'Enter a valid email address first.' };
    }
    const supabase = await getSupabaseClient();
    if (supabase) {
      const { error } = await supabase.auth.resetPasswordForEmail(cleanEmail, {
        redirectTo: `${window.location.origin}/?auth=signin`,
      });
      if (error) return { error: error.message };
      return { message: `Password reset link sent to ${cleanEmail}.` };
    }
    return {
      message: `Password reset email queued for ${cleanEmail} once Supabase Auth is connected.`,
    };
  }, []);

  const signOut = useCallback(async () => {
    const supabase = await getSupabaseClient();
    if (supabase) {
      await supabase.auth.signOut();
    }
    persistAccount(null);
  }, [persistAccount]);

  return (
    <AccountContext.Provider
      value={{
        account,
        loading,
        isSupabaseReady: isSupabaseConfigured,
        authModalOpen,
        openAuthModal,
        closeAuthModal,
        authModalTab,
        setAuthModalTab,
        signUp,
        signIn,
        signInWithOAuth,
        resetPassword,
        signOut,
      }}
    >
      {children}
    </AccountContext.Provider>
  );
}

export function useAccount() {
  const ctx = useContext(AccountContext);
  if (!ctx) throw new Error('useAccount must be used within AccountProvider');
  return ctx;
}
