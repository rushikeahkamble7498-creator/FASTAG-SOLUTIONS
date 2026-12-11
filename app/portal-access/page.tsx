'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { signInWithEmailAndPassword, signInWithPopup } from 'firebase/auth';
import { AlertCircle, ArrowRight, Lock, Mail, ShieldCheck } from 'lucide-react';
import { auth, googleProvider } from '@/lib/firebase';
import { useFirebase } from '@/components/FirebaseProvider';
import { BUSINESS_INFO } from '@/lib/constants';

export default function InternalPortalAccessPage() {
  const router = useRouter();
  const { firebaseUser, profile, authReady, refreshProfile, logout } = useFirebase();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const deactivatedError =
    authReady && firebaseUser && profile && !profile.isActive
      ? 'This personnel account has been deactivated by an administrator.'
      : '';

  useEffect(() => {
    if (!authReady || !firebaseUser || !profile || !profile.isActive) return;
    if (profile.role === 'ceo') {
      router.replace('/ceo');
    } else if (profile.role === 'admin' || profile.role === 'staff') {
      router.replace('/admin');
    }
  }, [authReady, firebaseUser, profile, router]);

  async function handleGoogleSignIn() {
    setErrorMsg('');
    setLoading(true);
    try {
      await signInWithPopup(auth, googleProvider);
      await refreshProfile();
    } catch {
      setErrorMsg('Google authentication was cancelled or failed.');
    } finally {
      setLoading(false);
    }
  }

  async function handleEmailSignIn(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg('');
    setLoading(true);
    try {
      await signInWithEmailAndPassword(auth, email.trim(), password);
      await refreshProfile();
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code || '';
      if (code === 'auth/operation-not-allowed') {
        setErrorMsg(
          'Email/Password sign-in is disabled in Firebase Console. Use Google Sign-In above.'
        );
      } else {
        setErrorMsg('Invalid credentials for personnel sign-in.');
      }
    } finally {
      setLoading(false);
    }
  }

  const isCitizenSignedIn = firebaseUser && profile?.role === 'citizen';

  return (
    <div className="min-h-screen bg-[#0B1F3A] text-white flex items-center justify-center p-6">
      <div className="max-w-md w-full bg-white text-slate-900 rounded-2xl p-8 border border-slate-200 space-y-6">
        <div className="space-y-2">
          <div className="w-11 h-11 rounded-xl bg-[#0B1F3A] text-white flex items-center justify-center mb-3">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <p className="text-xs font-semibold text-[#1E40AF]">
            {BUSINESS_INFO.name} · Internal Operations
          </p>
          <h1 className="font-display text-2xl font-bold text-slate-900">
            Authorized Personnel Access
          </h1>
          <p className="text-sm text-slate-600">
            Confidential sign-in for Staff, Admin, and CEO accounts.
          </p>
        </div>

        {(errorMsg || deactivatedError) && (
          <div className="bg-rose-50 border border-rose-200 rounded-xl p-3.5 flex items-start gap-2.5 text-sm text-rose-800">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{errorMsg || deactivatedError}</span>
          </div>
        )}

        {isCitizenSignedIn ? (
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 space-y-3 text-sm text-amber-900">
            <p className="font-semibold">Signed in as Citizen ({profile?.email})</p>
            <p className="text-xs">
              This account does not hold Staff, Admin, or CEO permissions. Sign out to switch to an
              authorized personnel account.
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={logout}
                className="px-3.5 py-2 bg-[#0B1F3A] text-white text-xs font-semibold rounded-lg"
              >
                Sign Out
              </button>
              <Link
                href="/dashboard"
                className="px-3.5 py-2 bg-white border border-amber-300 text-amber-900 text-xs font-semibold rounded-lg"
              >
                Go to Citizen Dashboard
              </Link>
            </div>
          </div>
        ) : (
          <>
            <button
              type="button"
              disabled={loading}
              onClick={handleGoogleSignIn}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 bg-[#0B1F3A] text-white text-sm font-semibold rounded-lg hover:bg-[#132E53] disabled:opacity-60 transition-colors min-h-[44px]"
            >
              <span>Sign In with Authorized Google Account</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            <div className="relative flex items-center py-1">
              <div className="flex-grow border-t border-slate-200" />
              <span className="shrink-0 px-3 text-xs text-slate-400">Or staff email</span>
              <div className="flex-grow border-t border-slate-200" />
            </div>

            <form onSubmit={handleEmailSignIn} className="space-y-4">
              <div>
                <label htmlFor="staff-email" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Personnel Email
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="staff-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full pl-10 pr-3.5 py-2.5 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
              </div>
              <div>
                <label htmlFor="staff-pass" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="staff-pass"
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full pl-10 pr-3.5 py-2.5 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full px-4 py-2.5 border border-slate-300 text-slate-900 text-sm font-semibold rounded-lg hover:bg-slate-50 min-h-[44px]"
              >
                {loading ? 'Verifying...' : 'Sign In'}
              </button>
            </form>
          </>
        )}

        <div className="pt-4 border-t border-slate-200 text-center">
          <Link href="/" className="text-xs font-medium text-slate-500 hover:text-[#0B1F3A]">
            Return to Public Website
          </Link>
        </div>
      </div>
    </div>
  );
}
