'use client';

import React, { useState, useEffect } from 'react';
import { X, ShieldCheck, ArrowRight, AlertCircle } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';

export default function GoogleAuthModal() {
  const { isAuthModalOpen, closeAuthModal, loginWithGoogle, defaultAuthRole } = useAuth();
  const [selectedRole, setSelectedRole] = useState<'RENTER' | 'LENDER'>(defaultAuthRole);
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (isAuthModalOpen) {
      setSelectedRole(defaultAuthRole);
      setErrorMsg(null);
    }
  }, [isAuthModalOpen, defaultAuthRole]);

  if (!isAuthModalOpen) return null;

  const handleSignIn = async (targetEmail: string, targetName?: string) => {
    setIsSigningIn(true);
    setErrorMsg(null);
    try {
      await loginWithGoogle(targetEmail, targetName, selectedRole);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to sign in');
    } finally {
      setIsSigningIn(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    await handleSignIn(email.trim(), name.trim() || undefined);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 overflow-y-auto">
      <div className="relative w-full max-w-md bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden my-auto">
        <button
          type="button"
          onClick={closeAuthModal}
          aria-label="Close sign in"
          className="absolute top-4 right-4 p-2 rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="p-6 sm:p-8">
          <div className="flex flex-col items-center text-center">
            <div className="w-12 h-12 rounded-2xl bg-white shadow-sm border border-slate-200 flex items-center justify-center mb-3.5">
              <svg viewBox="0 0 24 24" className="w-6 h-6" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.8-2.4 3.66v3.05h3.88c2.27-2.09 3.66-5.17 3.66-9.15z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.25v3.15C3.26 21.36 7.34 24 12 24z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.25C.45 8.18 0 9.98 0 12s.45 3.82 1.25 5.42l4.03-3.15z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.34 0 3.26 2.64 1.25 6.58l4.03 3.15c.95-2.83 3.6-4.98 6.72-4.98z"
                />
              </svg>
            </div>

            <h3 className="text-xl font-black text-slate-900 tracking-tight">Sign in with Gmail</h3>
            <p className="text-xs text-slate-500 mt-1">
              Manage your bookings, delivery addresses, and deposit refunds
            </p>
          </div>

          {/* Account Type */}
          <div className="grid grid-cols-2 gap-1.5 mt-5 p-1 rounded-xl bg-slate-100 border border-slate-200">
            <button
              type="button"
              onClick={() => setSelectedRole('RENTER')}
              className={`py-2 px-3 rounded-lg text-xs font-bold transition-colors ${
                selectedRole === 'RENTER'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Customer
            </button>
            <button
              type="button"
              onClick={() => setSelectedRole('LENDER')}
              className={`py-2 px-3 rounded-lg text-xs font-bold transition-colors ${
                selectedRole === 'LENDER'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Equipment Owner
            </button>
          </div>

          {errorMsg && (
            <div className="mt-3 p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-4 space-y-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Gmail Address</label>
              <input
                type="email"
                required
                placeholder="name@gmail.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-slate-300 focus:border-[#007791] focus:ring-2 focus:ring-[#007791]/20 outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name</label>
              <input
                type="text"
                placeholder="Your name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-slate-300 focus:border-[#007791] focus:ring-2 focus:ring-[#007791]/20 outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={isSigningIn}
              className="w-full py-3 rounded-xl bg-[#0B192C] hover:bg-[#007791] text-white text-xs font-bold transition-colors flex items-center justify-center gap-2 disabled:opacity-60"
            >
              <span>{isSigningIn ? 'Signing in...' : 'Continue with Gmail'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          <div className="mt-5 pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={() =>
                selectedRole === 'RENTER'
                  ? void handleSignIn('kamla.verma@gmail.com', 'Kamla Verma')
                  : void handleSignIn('own_101@medonrent-partners.in', 'Rajesh Verma')
              }
              disabled={isSigningIn}
              className="w-full py-2.5 px-3 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 flex items-center justify-between transition-colors"
            >
              <span>
                Quick sign-in:{' '}
                <strong className="text-slate-900">
                  {selectedRole === 'RENTER' ? 'kamla.verma@gmail.com' : 'own_101@medonrent-partners.in'}
                </strong>
              </span>
              <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
            </button>
          </div>

          <div className="mt-4 flex items-center justify-center gap-1.5 text-[11px] text-slate-400">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
            <span>Secure sign-in • Your account details stay private</span>
          </div>
        </div>
      </div>
    </div>
  );
}
