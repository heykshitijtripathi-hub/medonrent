'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';

export interface AuthUser {
  id?: string;
  name: string;
  email: string;
  role: 'RENTER' | 'LENDER' | 'ADMIN';
  avatar: string;
  isGoogleVerified: boolean;
  isKycVerified?: boolean;
}

interface AuthContextType {
  user: AuthUser | null;
  loginWithGoogle: (
    email: string,
    name?: string,
    role?: 'RENTER' | 'LENDER'
  ) => Promise<AuthUser | null>;
  logout: () => Promise<void>;
  isAuthModalOpen: boolean;
  defaultAuthRole: 'RENTER' | 'LENDER';
  openAuthModal: (preferredRole?: 'RENTER' | 'LENDER') => void;
  closeAuthModal: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [defaultAuthRole, setDefaultAuthRole] = useState<'RENTER' | 'LENDER'>('RENTER');

  useEffect(() => {
    fetch('/api/auth/session')
      .then((res) => res.json())
      .then((data) => {
        if (data.success && data.user) {
          setUser(data.user);
        }
      })
      .catch(() => {});
  }, []);

  const loginWithGoogle = async (
    email: string,
    name?: string,
    role: 'RENTER' | 'LENDER' = 'RENTER'
  ): Promise<AuthUser | null> => {
    const res = await fetch('/api/auth/google', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, name, role }),
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      throw new Error(data.error || 'Failed to sign in with Gmail');
    }
    setUser(data.user);
    setIsAuthModalOpen(false);
    return data.user;
  };

  const logout = async () => {
    setUser(null);
    try {
      await fetch('/api/auth/session', { method: 'DELETE' });
    } catch {
      // ignore
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loginWithGoogle,
        logout,
        isAuthModalOpen,
        defaultAuthRole,
        openAuthModal: (preferredRole = 'RENTER') => {
          setDefaultAuthRole(preferredRole);
          setIsAuthModalOpen(true);
        },
        closeAuthModal: () => setIsAuthModalOpen(false),
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
