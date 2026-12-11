'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  sendEmailVerification,
  signInWithEmailAndPassword,
  signInWithPopup,
} from 'firebase/auth';
import { AlertCircle, ArrowRight, CheckCircle2, Lock, Mail, RefreshCw } from 'lucide-react';
import { auth, googleProvider } from '@/lib/firebase';
import { useFirebase } from '@/components/FirebaseProvider';
import { SiteHeader } from '@/components/SiteHeader';
import { SiteFooter } from '@/components/SiteFooter';
import { MaintenanceGate } from '@/components/MaintenanceGate';
import { BUSINESS_INFO } from '@/lib/constants';

export default function CitizenLoginPage() {
  const router = useRouter();
  const { firebaseUser, profile, authReady, refreshProfile } = useFirebase();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [infoMsg, setInfoMsg] = useState('');

  useEffect(() => {
    if (!authReady || !firebaseUser || !profile) return;
    if (profile.role === 'ceo') {
      router.replace('/ceo');
    } else if (profile.role === 'admin' || profile.role === 'staff') {
      router.replace('/admin');
    } else if (firebaseUser.emailVerified) {
      router.replace('/dashboard');
    }
  }, [authReady, firebaseUser, profile, router]);

  async function handleGoogleLogin() {
    setErrorMsg('');
    setInfoMsg('');
    setLoading(true);
    try {
      await signInWithPopup(auth, googleProvider);
      await refreshProfile();
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code || '';
      if (code === 'auth/popup-closed-by-user') {
        setErrorMsg('Sign-in popup was closed before completing login.');
      } else {
        setErrorMsg('Unable to sign in with Google right now. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  }

  async function handleEmailLogin(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg('');
    setInfoMsg('');
    setLoading(true);
    try {
      const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
      if (!cred.user.emailVerified) {
        setInfoMsg(
          'Your email address is not verified yet. Please click the verification link sent to your inbox, then click Refresh Status.'
        );
      } else {
        await refreshProfile();
      }
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code || '';
      if (code === 'auth/operation-not-allowed') {
        setErrorMsg(
          'Email/Password sign-in is not currently enabled in Firebase Authentication settings. Please use Continue with Google above, or enable Email/Password provider in the Firebase Console.'
        );
      } else if (
        code === 'auth/invalid-credential' ||
        code === 'auth/wrong-password' ||
        code === 'auth/user-not-found'
      ) {
        setErrorMsg('Invalid email address or password.');
      } else {
        setErrorMsg('Sign-in failed. Please verify your credentials and try again.');
      }
    } finally {
      setLoading(false);
    }
  }

  async function handleResendVerification() {
    if (!auth.currentUser) return;
    setErrorMsg('');
    try {
      await sendEmailVerification(auth.currentUser);
      setInfoMsg('Verification email sent. Check your inbox and spam folder.');
    } catch {
      setErrorMsg('Could not resend verification email. Please wait a minute before trying again.');
    }
  }

  async function handleCheckVerification() {
    setErrorMsg('');
    await refreshProfile();
    if (auth.currentUser?.emailVerified) {
      router.replace('/dashboard');
    } else {
      setInfoMsg('Email is still marked unverified. Please open the verification link first.');
    }
  }

  return (
    <MaintenanceGate>
      <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
        <SiteHeader />

        <main className="flex-1 flex items-center justify-center px-4 py-12 sm:py-16">
          <div className="max-w-md w-full bg-white border border-slate-200 rounded-2xl p-7 sm:p-9 space-y-6">
            <div className="space-y-2">
              <p className="text-xs font-semibold text-[#1E40AF]">
                {BUSINESS_INFO.name} · Citizen Portal
              </p>
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
                Citizen Sign In
              </h1>
              <p className="text-sm text-slate-600">
                Access your FASTag applications, upload KYC documents, and download receipts.
              </p>
            </div>

            {errorMsg && (
              <div className="bg-rose-50 border border-rose-200 rounded-xl p-3.5 flex items-start gap-2.5 text-sm text-rose-800">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}

            {infoMsg && (
              <div className="bg-blue-50 border border-blue-200 rounded-xl p-3.5 space-y-3 text-sm text-blue-900">
                <div className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-blue-700" />
                  <span>{infoMsg}</span>
                </div>
                {firebaseUser && !firebaseUser.emailVerified && (
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={handleResendVerification}
                      className="px-3 py-1.5 bg-[#0B1F3A] text-white text-xs font-medium rounded-lg"
                    >
                      Resend Verification Email
                    </button>
                    <button
                      type="button"
                      onClick={handleCheckVerification}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-blue-300 text-blue-900 text-xs font-medium rounded-lg"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      Refresh Status
                    </button>
                  </div>
                )}
              </div>
            )}

            <button
              type="button"
              disabled={loading}
              onClick={handleGoogleLogin}
              className="w-full inline-flex items-center justify-center gap-2.5 px-4 py-3 bg-[#0B1F3A] text-white text-sm font-semibold rounded-lg hover:bg-[#132E53] disabled:opacity-60 transition-colors min-h-[44px]"
            >
              <span>Continue with Google</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            <div className="relative flex items-center py-1">
              <div className="flex-grow border-t border-slate-200" />
              <span className="shrink-0 px-3 text-xs text-slate-400">Or sign in with email</span>
              <div className="flex-grow border-t border-slate-200" />
            </div>

            <form onSubmit={handleEmailLogin} className="space-y-4">
              <div>
                <label htmlFor="login-email" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="login-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="citizen@example.com"
                    className="w-full pl-10 pr-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0B1F3A]"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="login-password" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="login-password"
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="w-full pl-10 pr-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0B1F3A]"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full px-4 py-2.5 border border-slate-300 bg-white text-slate-900 text-sm font-semibold rounded-lg hover:bg-slate-50 disabled:opacity-60 transition-colors min-h-[44px]"
              >
                {loading ? 'Signing In...' : 'Sign In with Email'}
              </button>
            </form>

            <div className="pt-4 border-t border-slate-200 text-center text-sm text-slate-600">
              New citizen?{' '}
              <Link href="/register" className="font-semibold text-[#0B1F3A] hover:underline">
                Create Citizen Account
              </Link>
            </div>
          </div>
        </main>

        <SiteFooter />
      </div>
    </MaintenanceGate>
  );
}
