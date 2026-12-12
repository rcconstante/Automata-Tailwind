import React, { createContext, useContext, useState, useEffect } from 'react';

export interface WebAccount {
  name: string;
  email: string;
  plan: 'free' | 'pro';
  createdAt: string;
}

interface AccountContextType {
  account: WebAccount | null;
  authModalOpen: boolean;
  openAuthModal: (initialTab?: 'signup' | 'signin' | 'upgrade') => void;
  closeAuthModal: () => void;
  authModalTab: 'signup' | 'signin' | 'upgrade';
  setAuthModalTab: (tab: 'signup' | 'signin' | 'upgrade') => void;
  signUp: (name: string, email: string) => void;
  signIn: (email: string) => void;
  signOut: () => void;
}

const ACCOUNT_STORAGE_KEY = 'statecraft-account-v1';

const AccountContext = createContext<AccountContextType | undefined>(undefined);

export function AccountProvider({ children }: { children: React.ReactNode }) {
  const [account, setAccount] = useState<WebAccount | null>(() => {
    try {
      const raw = localStorage.getItem(ACCOUNT_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as WebAccount) : null;
    } catch {
      return null;
    }
  });
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalTab, setAuthModalTab] = useState<'signup' | 'signin' | 'upgrade'>('signup');

  useEffect(() => {
    try {
      if (account) {
        localStorage.setItem(ACCOUNT_STORAGE_KEY, JSON.stringify(account));
      } else {
        localStorage.removeItem(ACCOUNT_STORAGE_KEY);
      }
    } catch {
      // ignore storage errors
    }
  }, [account]);

  const openAuthModal = (tab: 'signup' | 'signin' | 'upgrade' = 'signup') => {
    setAuthModalTab(tab);
    setAuthModalOpen(true);
  };

  const closeAuthModal = () => setAuthModalOpen(false);

  const signUp = (name: string, email: string) => {
    setAccount({
      name: name.trim() || email.split('@')[0],
      email: email.trim().toLowerCase(),
      plan: 'free',
      createdAt: new Date().toISOString(),
    });
  };

  const signIn = (email: string) => {
    const clean = email.trim().toLowerCase();
    setAccount({
      name: clean.split('@')[0],
      email: clean,
      plan: 'free',
      createdAt: new Date().toISOString(),
    });
  };

  const signOut = () => {
    setAccount(null);
  };

  return (
    <AccountContext.Provider
      value={{
        account,
        authModalOpen,
        openAuthModal,
        closeAuthModal,
        authModalTab,
        setAuthModalTab,
        signUp,
        signIn,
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
