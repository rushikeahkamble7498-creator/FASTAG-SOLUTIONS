'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  createUserWithEmailAndPassword,
  sendEmailVerification,
  signInWithPopup,
  updateProfile,
} from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { AlertCircle, ArrowRight, CheckCircle2, UserPlus } from 'lucide-react';
import { auth, db, googleProvider } from '@/lib/firebase';
import { useFirebase } from '@/components/FirebaseProvider';
import { SiteHeader } from '@/components/SiteHeader';
import { SiteFooter } from '@/components/SiteFooter';
import { MaintenanceGate } from '@/components/MaintenanceGate';
import { BUSINESS_INFO, VALIDATION_LIMITS } from '@/lib/constants';
import { handleFirestoreError, OperationType } from '@/lib/firestoreErrors';

export default function CitizenRegisterPage() {
  const router = useRouter();
  const { firebaseUser, profile, authReady, refreshProfile } = useFirebase();

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('');
  const [vehicleNumber, setVehicleNumber] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [verificationSent, setVerificationSent] = useState(false);

  const getPostRegisterPath = () => {
    if (typeof window !== 'undefined') {
      const svc = new URLSearchParams(window.location.search).get('service');
      if (svc) return `/dashboard?service=${encodeURIComponent(svc)}`;
    }
    return '/dashboard';
  };

  useEffect(() => {
    if (!authReady || !firebaseUser || !profile) return;
    if (profile.role === 'ceo') {
      router.replace('/ceo');
    } else if (profile.role === 'admin' || profile.role === 'staff') {
      router.replace('/admin');
    } else if (firebaseUser.emailVerified && !loading && !verificationSent) {
      router.replace(getPostRegisterPath());
    }
  }, [authReady, firebaseUser, profile, loading, verificationSent, router]);

  async function handleGoogleRegister() {
    setErrorMsg('');
    setLoading(true);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      const u = cred.user;
      const userRef = doc(db, 'users', u.uid);
      const snap = await getDoc(userRef);

      const cleanName = (fullName.trim() || u.displayName || 'Citizen User').slice(
        0,
        VALIDATION_LIMITS.fullNameMax
      );
      const cleanPhone = phone.trim().slice(0, VALIDATION_LIMITS.phoneMax);
      const cleanCity = city.trim().slice(0, VALIDATION_LIMITS.cityMax);
      const cleanVehicle = vehicleNumber.trim().toUpperCase().slice(0, VALIDATION_LIMITS.vehicleNumberMax);

      if (!snap.exists()) {
        const isCeoEmail =
          u.emailVerified &&
          u.email?.toLowerCase() === BUSINESS_INFO.ceoEmail.toLowerCase();
        await setDoc(userRef, {
          uid: u.uid,
          fullName: cleanName.length >= 2 ? cleanName : 'Citizen User',
          email: u.email || '',
          phone: cleanPhone,
          address: '',
          city: cleanCity,
          vehicleNumber: cleanVehicle,
          role: isCeoEmail ? 'ceo' : 'citizen',
          emailVerified: Boolean(u.emailVerified),
          phoneVerified: Boolean(u.phoneNumber),
          isActive: true,
          designation: isCeoEmail ? 'Founder & CEO' : '',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } else if (cleanPhone || cleanCity || cleanVehicle) {
        await updateDoc(userRef, {
          fullName: cleanName.length >= 2 ? cleanName : snap.data().fullName,
          phone: cleanPhone || snap.data().phone || '',
          city: cleanCity || snap.data().city || '',
          vehicleNumber: cleanVehicle || snap.data().vehicleNumber || '',
          updatedAt: serverTimestamp(),
        });
      }

      await refreshProfile();
      router.replace(getPostRegisterPath());
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code || '';
      if (code === 'auth/popup-closed-by-user') {
        setErrorMsg('Google registration popup was closed before completing.');
      } else {
        try {
          handleFirestoreError(err, OperationType.WRITE, 'users');
        } catch {
          setErrorMsg('Unable to complete Google registration. Please try again.');
        }
      }
    } finally {
      setLoading(false);
    }
  }

  async function handleEmailRegister(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg('');

    const cleanName = fullName.trim();
    const cleanPhone = phone.trim();
    const cleanCity = city.trim();
    const cleanVehicle = vehicleNumber.trim().toUpperCase();

    if (cleanName.length < 2 || cleanName.length > VALIDATION_LIMITS.fullNameMax) {
      setErrorMsg('Full name must be between 2 and 100 characters.');
      return;
    }
    if (cleanPhone.length < 7 || cleanPhone.length > VALIDATION_LIMITS.phoneMax) {
      setErrorMsg('Please enter a valid 10-digit mobile number.');
      return;
    }
    if (password.length < 6) {
      setErrorMsg('Password must be at least 6 characters.');
      return;
    }

    setLoading(true);
    try {
      const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
      await updateProfile(cred.user, { displayName: cleanName });

      await setDoc(doc(db, 'users', cred.user.uid), {
        uid: cred.user.uid,
        fullName: cleanName,
        email: cred.user.email || email.trim(),
        phone: cleanPhone,
        address: '',
        city: cleanCity.slice(0, VALIDATION_LIMITS.cityMax),
        vehicleNumber: cleanVehicle.slice(0, VALIDATION_LIMITS.vehicleNumberMax),
        role: 'citizen',
        emailVerified: false,
        phoneVerified: false,
        isActive: true,
        designation: '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      await sendEmailVerification(cred.user);
      setVerificationSent(true);
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code || '';
      if (code === 'auth/operation-not-allowed') {
        setErrorMsg(
          'Email/Password registration is not currently enabled in Firebase Console. Click "Register Instantly with Google" above to create your verified account right away.'
        );
      } else if (code === 'auth/email-already-in-use') {
        setErrorMsg('An account with this email already exists. Please sign in instead.');
      } else if (code === 'auth/weak-password') {
        setErrorMsg('Please choose a stronger password (at least 6 characters).');
      } else {
        setErrorMsg('Registration could not be completed. Please try Google registration or verify your inputs.');
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <MaintenanceGate>
      <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
        <SiteHeader />

        <main className="flex-1 flex items-center justify-center px-4 py-12">
          <div className="max-w-lg w-full bg-white border border-slate-200 rounded-2xl p-7 sm:p-9 space-y-6">
            <div className="space-y-2">
              <p className="text-xs font-semibold text-[#1E40AF]">
                {BUSINESS_INFO.name} · Citizen Onboarding
              </p>
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
                Citizen Registration
              </h1>
              <p className="text-sm text-slate-600">
                Register to submit FASTag applications, verify your mobile &amp; email, and track
                updates.
              </p>
            </div>

            {errorMsg && (
              <div className="bg-rose-50 border border-rose-200 rounded-xl p-3.5 flex items-start gap-2.5 text-sm text-rose-800">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}

            {verificationSent ? (
              <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-5 space-y-4">
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
                  <div className="text-sm text-emerald-900 space-y-1">
                    <p className="font-semibold">Account Created — Verify Your Email</p>
                    <p>
                      We sent a verification link to <strong>{email}</strong>. Open that link to
                      verify your email, then sign in to access your Citizen Dashboard and mobile OTP
                      verification.
                    </p>
                  </div>
                </div>
                <Link
                  href="/login"
                  className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#0B1F3A] text-white text-sm font-semibold rounded-lg"
                >
                  Proceed to Citizen Login
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            ) : (
              <>
                <button
                  type="button"
                  disabled={loading}
                  onClick={handleGoogleRegister}
                  className="w-full inline-flex items-center justify-center gap-2.5 px-4 py-3 bg-[#0B1F3A] text-white text-sm font-semibold rounded-lg hover:bg-[#132E53] disabled:opacity-60 transition-colors min-h-[44px]"
                >
                  <span>Register Instantly with Google</span>
                  <ArrowRight className="w-4 h-4" />
                </button>

                <div className="relative flex items-center py-1">
                  <div className="flex-grow border-t border-slate-200" />
                  <span className="shrink-0 px-3 text-xs text-slate-400">
                    Or complete registration details below
                  </span>
                  <div className="flex-grow border-t border-slate-200" />
                </div>

                <form onSubmit={handleEmailRegister} className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="reg-name" className="block text-xs font-semibold text-slate-700 mb-1.5">
                        Full Name *
                      </label>
                      <input
                        id="reg-name"
                        type="text"
                        required
                        maxLength={VALIDATION_LIMITS.fullNameMax}
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="Vehicle owner full name"
                        className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0B1F3A]"
                      />
                    </div>
                    <div>
                      <label htmlFor="reg-phone" className="block text-xs font-semibold text-slate-700 mb-1.5">
                        Mobile Number *
                      </label>
                      <input
                        id="reg-phone"
                        type="tel"
                        required
                        maxLength={VALIDATION_LIMITS.phoneMax}
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="10-digit mobile number"
                        className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0B1F3A]"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="reg-city" className="block text-xs font-semibold text-slate-700 mb-1.5">
                        City / Town
                      </label>
                      <input
                        id="reg-city"
                        type="text"
                        maxLength={VALIDATION_LIMITS.cityMax}
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        placeholder="e.g., Sillod"
                        className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0B1F3A]"
                      />
                    </div>
                    <div>
                      <label htmlFor="reg-vehicle" className="block text-xs font-semibold text-slate-700 mb-1.5">
                        Primary Vehicle No.
                      </label>
                      <input
                        id="reg-vehicle"
                        type="text"
                        maxLength={VALIDATION_LIMITS.vehicleNumberMax}
                        value={vehicleNumber}
                        onChange={(e) => setVehicleNumber(e.target.value.toUpperCase())}
                        placeholder="e.g., MH20AB1234"
                        className="w-full px-3.5 py-2.5 text-sm font-mono-tabular uppercase border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0B1F3A]"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="reg-email" className="block text-xs font-semibold text-slate-700 mb-1.5">
                        Email Address *
                      </label>
                      <input
                        id="reg-email"
                        type="email"
                        required
                        maxLength={VALIDATION_LIMITS.emailMax}
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@example.com"
                        className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0B1F3A]"
                      />
                    </div>
                    <div>
                      <label htmlFor="reg-password" className="block text-xs font-semibold text-slate-700 mb-1.5">
                        Password *
                      </label>
                      <input
                        id="reg-password"
                        type="password"
                        required
                        minLength={6}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Minimum 6 characters"
                        className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0B1F3A]"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 border border-slate-300 bg-white text-slate-900 text-sm font-semibold rounded-lg hover:bg-slate-50 disabled:opacity-60 transition-colors min-h-[44px]"
                  >
                    <UserPlus className="w-4 h-4" />
                    <span>{loading ? 'Creating Account...' : 'Register with Email'}</span>
                  </button>
                </form>
              </>
            )}

            <div className="pt-4 border-t border-slate-200 text-center text-sm text-slate-600">
              Already registered?{' '}
              <Link href="/login" className="font-semibold text-[#0B1F3A] hover:underline">
                Sign In Here
              </Link>
            </div>
          </div>
        </main>

        <SiteFooter />
      </div>
    </MaintenanceGate>
  );
}
