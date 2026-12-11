'use client';

import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { User, onAuthStateChanged, signOut } from 'firebase/auth';
import { doc, getDoc, setDoc, updateDoc, serverTimestamp } from 'firebase/firestore';
import { auth, db } from '@/lib/firebase';
import { handleFirestoreError, OperationType } from '@/lib/firestoreErrors';
import { BUSINESS_INFO, SiteSettingsRecord, UserProfileRecord } from '@/lib/constants';

interface FirebaseContextValue {
  firebaseUser: User | null;
  profile: UserProfileRecord | null;
  authReady: boolean;
  siteSettings: SiteSettingsRecord;
  refreshProfile: () => Promise<void>;
  refreshSiteSettings: () => Promise<void>;
  logout: () => Promise<void>;
}

const DEFAULT_SETTINGS: SiteSettingsRecord = {
  maintenanceMode: false,
  maintenanceMessage:
    'FASTAG SOLUTIONS online portal is undergoing scheduled maintenance. Please contact our Sillod service desk directly for urgent FASTag assistance.',
  supportHours: 'Mon – Sat · 9:30 AM to 7:30 PM IST',
  updatedBy: '',
};

const FirebaseContext = createContext<FirebaseContextValue>({
  firebaseUser: null,
  profile: null,
  authReady: false,
  siteSettings: DEFAULT_SETTINGS,
  refreshProfile: async () => {},
  refreshSiteSettings: async () => {},
  logout: async () => {},
});

export function FirebaseProvider({ children }: { children: React.ReactNode }) {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfileRecord | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [siteSettings, setSiteSettings] = useState<SiteSettingsRecord>(DEFAULT_SETTINGS);

  const loadSiteSettings = useCallback(async () => {
    try {
      const snap = await getDoc(doc(db, 'siteSettings', 'public'));
      if (snap.exists()) {
        const data = snap.data() as SiteSettingsRecord;
        setSiteSettings({
          maintenanceMode: Boolean(data.maintenanceMode),
          maintenanceMessage: data.maintenanceMessage || DEFAULT_SETTINGS.maintenanceMessage,
          supportHours: data.supportHours || DEFAULT_SETTINGS.supportHours,
          updatedBy: data.updatedBy || '',
          updatedAt: data.updatedAt,
        });
      }
    } catch {
      // siteSettings/public may not exist yet before first Admin save
    }
  }, []);

  const syncUserProfile = useCallback(async (user: User | null) => {
    if (!user) {
      setProfile(null);
      return;
    }
    const userPath = `users/${user.uid}`;
    const userRef = doc(db, 'users', user.uid);
    try {
      const snap = await getDoc(userRef);
      if (snap.exists()) {
        const existing = snap.data() as UserProfileRecord;
        // Sync emailVerified if newly verified in Firebase Auth
        if (user.emailVerified && !existing.emailVerified) {
          await updateDoc(userRef, {
            emailVerified: true,
            updatedAt: serverTimestamp(),
          });
          setProfile({ ...existing, emailVerified: true });
        } else {
          setProfile(existing);
        }
      } else {
        const isCeoEmail =
          user.emailVerified &&
          user.email?.toLowerCase() === BUSINESS_INFO.ceoEmail.toLowerCase();
        const newProfile: UserProfileRecord = {
          uid: user.uid,
          fullName: (user.displayName || user.email?.split('@')[0] || 'Citizen User').slice(0, 100),
          email: user.email || '',
          phone: user.phoneNumber || '',
          address: '',
          city: '',
          vehicleNumber: '',
          role: isCeoEmail ? 'ceo' : 'citizen',
          emailVerified: Boolean(user.emailVerified),
          phoneVerified: Boolean(user.phoneNumber),
          isActive: true,
          designation: isCeoEmail ? 'Founder & CEO' : '',
        };
        await setDoc(userRef, {
          ...newProfile,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        setProfile(newProfile);
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, userPath);
    }
  }, []);

  useEffect(() => {
    let mounted = true;
    getDoc(doc(db, 'siteSettings', 'public'))
      .then((snap) => {
        if (!mounted || !snap.exists()) return;
        const data = snap.data() as SiteSettingsRecord;
        setSiteSettings({
          maintenanceMode: Boolean(data.maintenanceMode),
          maintenanceMessage: data.maintenanceMessage || DEFAULT_SETTINGS.maintenanceMessage,
          supportHours: data.supportHours || DEFAULT_SETTINGS.supportHours,
          updatedBy: data.updatedBy || '',
          updatedAt: data.updatedAt,
        });
      })
      .catch(() => {
        // siteSettings/public may not exist yet
      });

    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (!mounted) return;
      setFirebaseUser(user);
      if (user) {
        try {
          await syncUserProfile(user);
        } catch (err) {
          console.error(err);
        }
      } else {
        setProfile(null);
      }
      if (mounted) setAuthReady(true);
    });
    return () => {
      mounted = false;
      unsubscribe();
    };
  }, [syncUserProfile]);

  const refreshProfile = useCallback(async () => {
    if (auth.currentUser) {
      await auth.currentUser.reload();
      setFirebaseUser(auth.currentUser);
      await syncUserProfile(auth.currentUser);
    }
  }, [syncUserProfile]);

  const logout = useCallback(async () => {
    await signOut(auth);
    setProfile(null);
  }, []);

  return (
    <FirebaseContext.Provider
      value={{
        firebaseUser,
        profile,
        authReady,
        siteSettings,
        refreshProfile,
        refreshSiteSettings: loadSiteSettings,
        logout,
      }}
    >
      {children}
    </FirebaseContext.Provider>
  );
}

export function useFirebase() {
  return useContext(FirebaseContext);
}
