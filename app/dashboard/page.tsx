'use client';

import React, { Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  ConfirmationResult,
  RecaptchaVerifier,
  linkWithPhoneNumber,
  sendEmailVerification,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  AlertCircle,
  Bell,
  CheckCircle2,
  Download,
  ExternalLink,
  FilePlus2,
  FileText,
  LogOut,
  Phone,
  Plus,
  RefreshCw,
  ShieldCheck,
  Upload,
  User as UserIcon,
} from 'lucide-react';
import { auth, db } from '@/lib/firebase';
import { handleFirestoreError, OperationType } from '@/lib/firestoreErrors';
import { useFirebase } from '@/components/FirebaseProvider';
import { SiteHeader } from '@/components/SiteHeader';
import { SiteFooter } from '@/components/SiteFooter';
import { MaintenanceGate } from '@/components/MaintenanceGate';
import {
  ApplicationDocumentRecord,
  BUSINESS_INFO,
  CitizenNotificationRecord,
  DOCUMENT_TYPES,
  DocumentType,
  FASTAG_BANKS,
  FastagApplicationRecord,
  SERVICES,
  STATUS_CONFIG,
  ServiceSlug,
  VALIDATION_LIMITS,
  VEHICLE_CLASSES,
  formatBytes,
  formatTimestamp,
  generateId,
  generateReferenceNo,
} from '@/lib/constants';
import { downloadApplicationReceiptPdf } from '@/lib/pdfExport';

type DashboardTab = 'applications' | 'new' | 'notifications' | 'profile';

interface PendingAttachment {
  docType: DocumentType;
  file: File;
}

function CitizenDashboardContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { firebaseUser, profile, authReady, refreshProfile, logout } = useFirebase();

  const initialServiceParam = searchParams.get('service') as ServiceSlug | null;
  const hasValidServiceParam = Boolean(
    initialServiceParam && SERVICES.some((s) => s.slug === initialServiceParam)
  );

  const [activeTabDraft, setActiveTabDraft] = useState<DashboardTab | null>(null);
  const activeTab: DashboardTab = activeTabDraft ?? (hasValidServiceParam ? 'new' : 'applications');
  const setActiveTab = setActiveTabDraft;

  const [applications, setApplications] = useState<FastagApplicationRecord[]>([]);
  const [notifications, setNotifications] = useState<CitizenNotificationRecord[]>([]);
  const [loadingData, setLoadingData] = useState(true);
  const [selectedApp, setSelectedApp] = useState<FastagApplicationRecord | null>(null);
  const [selectedAppDocs, setSelectedAppDocs] = useState<ApplicationDocumentRecord[]>([]);
  const [loadingDocs, setLoadingDocs] = useState(false);

  // Application submission form
  const [serviceSlugDraft, setServiceSlugDraft] = useState<ServiceSlug | null>(null);
  const serviceSlug: ServiceSlug =
    serviceSlugDraft ?? (hasValidServiceParam && initialServiceParam ? initialServiceParam : 'new-fastag-registration');
  const setServiceSlug = setServiceSlugDraft;

  const [vehicleNumberDraft, setVehicleNumberDraft] = useState<string | null>(null);
  const vehicleNumber = vehicleNumberDraft ?? profile?.vehicleNumber ?? '';
  const setVehicleNumber = setVehicleNumberDraft;

  const [vehicleClass, setVehicleClass] = useState<string>(VEHICLE_CLASSES[0]);
  const [fastagBank, setFastagBank] = useState<string>(FASTAG_BANKS[0]);
  const [tagOrAccountId, setTagOrAccountId] = useState('');
  const [notes, setNotes] = useState('');
  const [pendingAttachments, setPendingAttachments] = useState<PendingAttachment[]>([]);
  const [docTypeToAdd, setDocTypeToAdd] = useState<DocumentType>('RC Book');
  const [submittingApp, setSubmittingApp] = useState(false);

  // Extra document upload on existing app
  const [extraDocType, setExtraDocType] = useState<DocumentType>('RC Book');
  const [uploadingExtraDoc, setUploadingExtraDoc] = useState(false);

  // Profile form (null = mirror profile until edited)
  const [pNameDraft, setPNameDraft] = useState<string | null>(null);
  const [pPhoneDraft, setPPhoneDraft] = useState<string | null>(null);
  const [pCityDraft, setPCityDraft] = useState<string | null>(null);
  const [pAddressDraft, setPAddressDraft] = useState<string | null>(null);
  const [pVehicleDraft, setPVehicleDraft] = useState<string | null>(null);
  const pName = pNameDraft ?? profile?.fullName ?? '';
  const pPhone = pPhoneDraft ?? profile?.phone ?? '';
  const pCity = pCityDraft ?? profile?.city ?? '';
  const pAddress = pAddressDraft ?? profile?.address ?? '';
  const pVehicle = pVehicleDraft ?? profile?.vehicleNumber ?? '';
  const [savingProfile, setSavingProfile] = useState(false);

  // Mobile OTP Verification (Firebase Phone Auth)
  const [otpPhoneDraft, setOtpPhoneDraft] = useState<string | null>(null);
  const otpPhoneInput = otpPhoneDraft ?? profile?.phone ?? '';
  const setOtpPhoneInput = setOtpPhoneDraft;

  const [otpCode, setOtpCode] = useState('');
  const [confirmationResult, setConfirmationResult] = useState<ConfirmationResult | null>(null);
  const [phoneVerifyBusy, setPhoneVerifyBusy] = useState(false);
  const recaptchaRef = useRef<RecaptchaVerifier | null>(null);

  const [bannerMsg, setBannerMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  useEffect(() => {
    if (authReady && !firebaseUser) {
      router.replace('/login');
    }
  }, [authReady, firebaseUser, router]);

  const loadDashboardData = useCallback(async () => {
    if (!authReady || !firebaseUser) return;
    try {
      const appsQ = query(
        collection(db, 'applications'),
        where('citizenId', '==', firebaseUser.uid),
        orderBy('createdAt', 'desc'),
        limit(50)
      );
      const appsSnap = await getDocs(appsQ);
      const appsList = appsSnap.docs.map((d) => d.data() as FastagApplicationRecord);
      setApplications(appsList);

      const notifQ = query(
        collection(db, 'notifications'),
        where('userId', '==', firebaseUser.uid),
        orderBy('createdAt', 'desc'),
        limit(50)
      );
      const notifSnap = await getDocs(notifQ);
      setNotifications(notifSnap.docs.map((d) => d.data() as CitizenNotificationRecord));
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'applications');
    } finally {
      setLoadingData(false);
    }
  }, [authReady, firebaseUser]);

  useEffect(() => {
    if (!authReady || !firebaseUser) return;
    let cancelled = false;
    const appsQ = query(
      collection(db, 'applications'),
      where('citizenId', '==', firebaseUser.uid),
      orderBy('createdAt', 'desc'),
      limit(50)
    );
    const notifQ = query(
      collection(db, 'notifications'),
      where('userId', '==', firebaseUser.uid),
      orderBy('createdAt', 'desc'),
      limit(50)
    );
    Promise.all([getDocs(appsQ), getDocs(notifQ)])
      .then(([appsSnap, notifSnap]) => {
        if (cancelled) return;
        setApplications(appsSnap.docs.map((d) => d.data() as FastagApplicationRecord));
        setNotifications(notifSnap.docs.map((d) => d.data() as CitizenNotificationRecord));
      })
      .catch((err) => {
        if (!cancelled) handleFirestoreError(err, OperationType.LIST, 'applications');
      })
      .finally(() => {
        if (!cancelled) setLoadingData(false);
      });
    return () => {
      cancelled = true;
    };
  }, [authReady, firebaseUser]);

  async function openApplicationDetails(app: FastagApplicationRecord) {
    setSelectedApp(app);
    setLoadingDocs(true);
    const path = `applications/${app.applicationId}/documents`;
    try {
      const snap = await getDocs(query(collection(db, path), orderBy('createdAt', 'asc'), limit(25)));
      setSelectedAppDocs(snap.docs.map((d) => d.data() as ApplicationDocumentRecord));
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, path);
    } finally {
      setLoadingDocs(false);
    }
  }

  async function uploadFileToServer(file: File): Promise<{
    fileUrl: string;
    fileName: string;
    mimeType: string;
    sizeBytes: number;
  }> {
    if (!firebaseUser) throw new Error('Not signed in');
    const token = await firebaseUser.getIdToken();
    const fd = new FormData();
    fd.append('kind', 'document');
    fd.append('file', file);

    const res = await fetch('/api/upload', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: fd,
    });
    const payload = await res.json();
    if (!res.ok) {
      throw new Error(payload.error || 'Document upload failed.');
    }
    return payload;
  }

  async function handleSubmitApplication(e: React.FormEvent) {
    e.preventDefault();
    if (!firebaseUser || !profile) return;
    setBannerMsg(null);

    if (!firebaseUser.emailVerified) {
      setBannerMsg({
        type: 'error',
        text: 'Please verify your email address before submitting an application.',
      });
      return;
    }

    const cleanVehicle = vehicleNumber.trim().toUpperCase();
    if (
      cleanVehicle.length < VALIDATION_LIMITS.vehicleNumberMin ||
      cleanVehicle.length > VALIDATION_LIMITS.vehicleNumberMax ||
      !VALIDATION_LIMITS.vehicleNumberPattern.test(cleanVehicle)
    ) {
      setBannerMsg({
        type: 'error',
        text: 'Please enter a valid Vehicle Registration Number (letters, numbers, spaces, or hyphens).',
      });
      return;
    }
    if (!profile.phone || profile.phone.trim().length < 7) {
      setBannerMsg({
        type: 'error',
        text: 'Please save a valid mobile number in My Profile before submitting.',
      });
      setActiveTab('profile');
      return;
    }

    const selectedService = SERVICES.find((s) => s.slug === serviceSlug);
    if (!selectedService) return;

    setSubmittingApp(true);
    const applicationId = generateId('app');
    const referenceNo = generateReferenceNo();

    try {
      await setDoc(doc(db, 'applications', applicationId), {
        applicationId,
        referenceNo,
        citizenId: firebaseUser.uid,
        citizenName: profile.fullName,
        citizenEmail: profile.email,
        citizenPhone: profile.phone,
        serviceSlug: selectedService.slug,
        serviceTitle: selectedService.title,
        vehicleNumber: cleanVehicle,
        vehicleClass,
        fastagBank,
        tagOrAccountId: tagOrAccountId.trim().slice(0, VALIDATION_LIMITS.tagIdMax),
        notes: notes.trim().slice(0, VALIDATION_LIMITS.notesMax),
        status: 'submitted',
        staffRemarks: '',
        assignedStaffId: '',
        assignedStaffName: '',
        documentCount: 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      let uploadedCount = 0;
      for (const att of pendingAttachments) {
        const uploaded = await uploadFileToServer(att.file);
        const docId = generateId('doc');
        await setDoc(doc(db, 'applications', applicationId, 'documents', docId), {
          docId,
          applicationId,
          ownerId: firebaseUser.uid,
          docType: att.docType,
          fileName: uploaded.fileName,
          fileUrl: uploaded.fileUrl,
          mimeType: uploaded.mimeType,
          sizeBytes: uploaded.sizeBytes,
          createdAt: serverTimestamp(),
        });
        uploadedCount += 1;
      }

      if (uploadedCount > 0) {
        await updateDoc(doc(db, 'applications', applicationId), {
          documentCount: uploadedCount,
          updatedAt: serverTimestamp(),
        });
      }

      const notifId = generateId('ntf');
      await setDoc(doc(db, 'notifications', notifId), {
        notificationId: notifId,
        userId: firebaseUser.uid,
        applicationId,
        title: `Application ${referenceNo} Submitted`,
        message: `Your request for ${selectedService.title} (${cleanVehicle}) has been logged for review.`,
        type: 'status_update',
        isRead: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      setBannerMsg({
        type: 'success',
        text: `Application ${referenceNo} submitted successfully with ${uploadedCount} document(s).`,
      });
      setTagOrAccountId('');
      setNotes('');
      setPendingAttachments([]);
      setActiveTab('applications');
      await loadDashboardData();
    } catch (err) {
      setBannerMsg({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to submit application.',
      });
    } finally {
      setSubmittingApp(false);
    }
  }

  async function handleAttachExtraDocument(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !selectedApp || !firebaseUser) return;

    setUploadingExtraDoc(true);
    setBannerMsg(null);
    try {
      const uploaded = await uploadFileToServer(file);
      const docId = generateId('doc');
      await setDoc(doc(db, 'applications', selectedApp.applicationId, 'documents', docId), {
        docId,
        applicationId: selectedApp.applicationId,
        ownerId: firebaseUser.uid,
        docType: extraDocType,
        fileName: uploaded.fileName,
        fileUrl: uploaded.fileUrl,
        mimeType: uploaded.mimeType,
        sizeBytes: uploaded.sizeBytes,
        createdAt: serverTimestamp(),
      });
      await updateDoc(doc(db, 'applications', selectedApp.applicationId), {
        documentCount: (selectedApp.documentCount || 0) + 1,
        updatedAt: serverTimestamp(),
      });
      await openApplicationDetails({
        ...selectedApp,
        documentCount: (selectedApp.documentCount || 0) + 1,
      });
      await loadDashboardData();
      setBannerMsg({ type: 'success', text: `${extraDocType} uploaded and attached.` });
    } catch (err) {
      setBannerMsg({
        type: 'error',
        text: err instanceof Error ? err.message : 'Document upload failed.',
      });
    } finally {
      setUploadingExtraDoc(false);
    }
  }

  async function handleViewProtectedDocument(fileUrl: string) {
    if (!firebaseUser) return;
    try {
      const token = await firebaseUser.getIdToken();
      const res = await fetch(fileUrl, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        setBannerMsg({ type: 'error', text: 'Unable to open document.' });
        return;
      }
      const blob = await res.blob();
      const objectUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = objectUrl;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      a.click();
      setTimeout(() => URL.revokeObjectURL(objectUrl), 15000);
    } catch {
      setBannerMsg({ type: 'error', text: 'Failed to retrieve document.' });
    }
  }

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    if (!firebaseUser) return;
    setBannerMsg(null);
    const cleanName = pName.trim();
    if (cleanName.length < 2) {
      setBannerMsg({ type: 'error', text: 'Full name must be at least 2 characters.' });
      return;
    }
    setSavingProfile(true);
    try {
      await updateDoc(doc(db, 'users', firebaseUser.uid), {
        fullName: cleanName.slice(0, VALIDATION_LIMITS.fullNameMax),
        phone: pPhone.trim().slice(0, VALIDATION_LIMITS.phoneMax),
        city: pCity.trim().slice(0, VALIDATION_LIMITS.cityMax),
        address: pAddress.trim().slice(0, VALIDATION_LIMITS.addressMax),
        vehicleNumber: pVehicle.trim().toUpperCase().slice(0, VALIDATION_LIMITS.vehicleNumberMax),
        emailVerified: Boolean(firebaseUser.emailVerified),
        updatedAt: serverTimestamp(),
      });
      await refreshProfile();
      setBannerMsg({ type: 'success', text: 'Citizen profile updated.' });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${firebaseUser.uid}`);
    } finally {
      setSavingProfile(false);
    }
  }

  async function handleSendPhoneOtp() {
    if (!firebaseUser) return;
    setBannerMsg(null);
    const cleaned = otpPhoneInput.replace(/\s+/g, '');
    const formatted = cleaned.startsWith('+') ? cleaned : `+91${cleaned}`;
    if (!/^\+\d{10,14}$/.test(formatted)) {
      setBannerMsg({
        type: 'error',
        text: 'Enter a valid 10-digit Indian mobile number (or international E.164 format).',
      });
      return;
    }
    setPhoneVerifyBusy(true);
    try {
      if (!recaptchaRef.current) {
        recaptchaRef.current = new RecaptchaVerifier(auth, 'recaptcha-container', {
          size: 'invisible',
        });
      }
      const result = await linkWithPhoneNumber(firebaseUser, formatted, recaptchaRef.current);
      setConfirmationResult(result);
      setBannerMsg({
        type: 'success',
        text: `OTP sent to ${formatted}. Enter the 6-digit code below.`,
      });
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code || '';
      if (code === 'auth/operation-not-allowed') {
        setBannerMsg({
          type: 'error',
          text: 'Phone OTP verification requires enabling the Phone provider in Firebase Console Authentication > Sign-in method.',
        });
      } else {
        setBannerMsg({
          type: 'error',
          text: (err as Error)?.message || 'Unable to send mobile OTP right now.',
        });
      }
    } finally {
      setPhoneVerifyBusy(false);
    }
  }

  async function handleConfirmPhoneOtp() {
    if (!confirmationResult || !firebaseUser) return;
    setPhoneVerifyBusy(true);
    setBannerMsg(null);
    try {
      await confirmationResult.confirm(otpCode.trim());
      await firebaseUser.reload();
      await updateDoc(doc(db, 'users', firebaseUser.uid), {
        phone: auth.currentUser?.phoneNumber || otpPhoneInput.trim(),
        phoneVerified: true,
        updatedAt: serverTimestamp(),
      });
      await refreshProfile();
      setConfirmationResult(null);
      setOtpCode('');
      setBannerMsg({ type: 'success', text: 'Mobile number verified successfully.' });
    } catch {
      setBannerMsg({ type: 'error', text: 'Invalid OTP code. Please check and try again.' });
    } finally {
      setPhoneVerifyBusy(false);
    }
  }

  async function markNotificationRead(notif: CitizenNotificationRecord) {
    if (notif.isRead) return;
    try {
      await updateDoc(doc(db, 'notifications', notif.notificationId), {
        isRead: true,
        updatedAt: serverTimestamp(),
      });
      setNotifications((prev) =>
        prev.map((n) => (n.notificationId === notif.notificationId ? { ...n, isRead: true } : n))
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `notifications/${notif.notificationId}`);
    }
  }

  if (!authReady || !firebaseUser) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-8 text-sm text-slate-600">
        Loading Citizen Portal...
      </div>
    );
  }

  const unreadCount = notifications.filter((n) => !n.isRead).length;
  const counts = {
    total: applications.length,
    pending: applications.filter((a) => ['submitted', 'in_review', 'action_required'].includes(a.status)).length,
    completed: applications.filter((a) => ['approved', 'completed'].includes(a.status)).length,
  };

  return (
    <MaintenanceGate>
      <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
        <SiteHeader />

        <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
          {/* Top Citizen Header */}
          <div className="bg-[#0B1F3A] text-white rounded-2xl p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-2">
              <p className="text-xs font-medium text-blue-200">
                {BUSINESS_INFO.name} · Citizen Service Portal
              </p>
              <h1 className="font-display text-2xl sm:text-3xl font-bold">
                Welcome, {profile?.fullName || firebaseUser.displayName || 'Citizen'}
              </h1>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-200">
                <span>{profile?.email || firebaseUser.email}</span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1">
                  {firebaseUser.emailVerified ? (
                    <>
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                      Email Verified
                    </>
                  ) : (
                    <>
                      <AlertCircle className="w-3.5 h-3.5 text-amber-300" />
                      Email Unverified
                    </>
                  )}
                </span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1">
                  {profile?.phoneVerified ? (
                    <>
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                      Mobile Verified
                    </>
                  ) : (
                    <>
                      <Phone className="w-3.5 h-3.5 text-amber-300" />
                      Mobile Verification Pending
                    </>
                  )}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => setActiveTab('new')}
                className="inline-flex items-center gap-2 px-4 py-2.5 bg-white text-[#0B1F3A] text-xs font-semibold rounded-lg hover:bg-slate-100 min-h-[40px]"
              >
                <Plus className="w-4 h-4" />
                New Application
              </button>
              <button
                type="button"
                onClick={async () => {
                  await logout();
                  router.replace('/');
                }}
                className="inline-flex items-center gap-2 px-4 py-2.5 border border-white/25 text-white text-xs font-medium rounded-lg hover:bg-white/10 min-h-[40px]"
              >
                <LogOut className="w-4 h-4" />
                Sign Out
              </button>
            </div>
          </div>

          {/* Unverified Email Gate Alert */}
          {!firebaseUser.emailVerified && (
            <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-sm text-amber-900">
              <div>
                <p className="font-semibold">Email Verification Required</p>
                <p className="text-xs text-amber-800 mt-0.5">
                  Verify your email address before submitting applications or uploading documents.
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={async () => {
                    await sendEmailVerification(firebaseUser);
                    setBannerMsg({ type: 'success', text: 'Verification link sent to your email.' });
                  }}
                  className="px-3.5 py-2 bg-[#0B1F3A] text-white text-xs font-semibold rounded-lg"
                >
                  Send Verification Email
                </button>
                <button
                  type="button"
                  onClick={refreshProfile}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white border border-amber-300 text-amber-900 text-xs font-semibold rounded-lg"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  Refresh
                </button>
              </div>
            </div>
          )}

          {bannerMsg && (
            <div
              className={`rounded-xl p-4 border text-sm flex items-start gap-2.5 ${
                bannerMsg.type === 'success'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                  : 'bg-rose-50 border-rose-200 text-rose-800'
              }`}
            >
              {bannerMsg.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              ) : (
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              )}
              <span>{bannerMsg.text}</span>
            </div>
          )}

          {/* KPI Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <p className="text-xs font-medium text-slate-500">Total Applications</p>
              <p className="font-mono-tabular text-2xl font-bold text-slate-900 mt-1">
                {counts.total}
              </p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <p className="text-xs font-medium text-slate-500">In Progress / Pending</p>
              <p className="font-mono-tabular text-2xl font-bold text-[#1E40AF] mt-1">
                {counts.pending}
              </p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <p className="text-xs font-medium text-slate-500">Approved / Completed</p>
              <p className="font-mono-tabular text-2xl font-bold text-emerald-700 mt-1">
                {counts.completed}
              </p>
            </div>
          </div>

          {/* Navigation Tabs */}
          <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-3">
            <button
              type="button"
              onClick={() => setActiveTab('applications')}
              className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg min-h-[40px] ${
                activeTab === 'applications'
                  ? 'bg-[#0B1F3A] text-white'
                  : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
              }`}
            >
              <FileText className="w-4 h-4" />
              My Applications ({applications.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('new')}
              className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg min-h-[40px] ${
                activeTab === 'new'
                  ? 'bg-[#0B1F3A] text-white'
                  : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
              }`}
            >
              <FilePlus2 className="w-4 h-4" />
              Submit Application
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('notifications')}
              className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg min-h-[40px] ${
                activeTab === 'notifications'
                  ? 'bg-[#0B1F3A] text-white'
                  : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
              }`}
            >
              <Bell className="w-4 h-4" />
              Notifications {unreadCount > 0 ? `(${unreadCount})` : ''}
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('profile')}
              className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg min-h-[40px] ${
                activeTab === 'profile'
                  ? 'bg-[#0B1F3A] text-white'
                  : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
              }`}
            >
              <UserIcon className="w-4 h-4" />
              Profile &amp; Verification
            </button>
          </div>

          {/* TAB 1: MY APPLICATIONS */}
          {activeTab === 'applications' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl overflow-hidden">
                <div className="p-5 border-b border-slate-200 flex items-center justify-between">
                  <h2 className="font-display text-lg font-bold text-slate-900">
                    Application Tracking
                  </h2>
                  <button
                    type="button"
                    onClick={loadDashboardData}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-[#0B1F3A]"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    Refresh
                  </button>
                </div>

                {loadingData ? (
                  <div className="p-8 text-sm text-slate-500">Loading your applications...</div>
                ) : applications.length === 0 ? (
                  <div className="p-8 text-center space-y-3">
                    <p className="text-sm font-medium text-slate-900">
                      No FASTag applications submitted yet
                    </p>
                    <p className="text-xs text-slate-500">
                      Submit your first application for New FASTag, KYC update, or Hotlist Removal.
                    </p>
                    <button
                      type="button"
                      onClick={() => setActiveTab('new')}
                      className="inline-flex items-center gap-2 px-4 py-2 bg-[#0B1F3A] text-white text-xs font-semibold rounded-lg"
                    >
                      <Plus className="w-4 h-4" />
                      Submit First Application
                    </button>
                  </div>
                ) : (
                  <div className="divide-y divide-slate-200">
                    {applications.map((app) => {
                      const st = STATUS_CONFIG[app.status];
                      const active = selectedApp?.applicationId === app.applicationId;
                      return (
                        <button
                          key={app.applicationId}
                          type="button"
                          onClick={() => openApplicationDetails(app)}
                          className={`w-full text-left p-5 transition-colors hover:bg-slate-50 ${
                            active ? 'bg-blue-50/50' : ''
                          }`}
                        >
                          <div className="flex items-start justify-between gap-4">
                            <div className="space-y-1">
                              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                                <span className="font-mono-tabular font-semibold text-[#0B1F3A]">
                                  {app.referenceNo}
                                </span>
                                <span aria-hidden="true">·</span>
                                <span className="font-mono-tabular">{app.vehicleNumber}</span>
                                <span aria-hidden="true">·</span>
                                <span>{formatTimestamp(app.createdAt)}</span>
                              </div>
                              <p className="text-sm font-semibold text-slate-900">
                                {app.serviceTitle}
                              </p>
                              <p className="text-xs text-slate-600">{app.fastagBank}</p>
                            </div>
                            <span
                              className={`text-xs font-semibold px-2.5 py-1 rounded border shrink-0 ${st.bgClass} ${st.textClass} ${st.borderClass}`}
                            >
                              {st.label}
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Detail & Receipt Panel */}
              <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-5">
                {!selectedApp ? (
                  <div className="py-10 text-center text-sm text-slate-500">
                    Select an application from the list to view full status timeline, attached
                    documents, and download your official PDF receipt.
                  </div>
                ) : (
                  <>
                    <div className="flex items-start justify-between gap-3 pb-4 border-b border-slate-200">
                      <div>
                        <p className="font-mono-tabular text-xs font-semibold text-[#1E40AF]">
                          {selectedApp.referenceNo}
                        </p>
                        <h3 className="font-display text-lg font-bold text-slate-900 mt-0.5">
                          {selectedApp.serviceTitle}
                        </h3>
                      </div>
                      <button
                        type="button"
                        onClick={() => downloadApplicationReceiptPdf(selectedApp, selectedAppDocs)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#0B1F3A] text-white text-xs font-semibold rounded-lg hover:bg-[#132E53] shrink-0"
                      >
                        <Download className="w-3.5 h-3.5" />
                        Receipt PDF
                      </button>
                    </div>

                    <div className="grid grid-cols-2 gap-3 text-xs">
                      <div>
                        <span className="text-slate-500 block">Status</span>
                        <span className="font-semibold text-slate-900">
                          {STATUS_CONFIG[selectedApp.status].label}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-500 block">Vehicle Number</span>
                        <span className="font-mono-tabular font-semibold text-slate-900">
                          {selectedApp.vehicleNumber}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-500 block">Vehicle Class</span>
                        <span className="text-slate-800">{selectedApp.vehicleClass}</span>
                      </div>
                      <div>
                        <span className="text-slate-500 block">Issuer Bank</span>
                        <span className="text-slate-800">{selectedApp.fastagBank}</span>
                      </div>
                    </div>

                    {selectedApp.staffRemarks && (
                      <div className="bg-slate-50 border border-slate-200 rounded-lg p-3.5 text-xs space-y-1">
                        <p className="font-semibold text-[#0B1F3A]">Service Desk Remarks</p>
                        <p className="text-slate-700 leading-relaxed">{selectedApp.staffRemarks}</p>
                      </div>
                    )}

                    {/* Attached Documents */}
                    <div className="space-y-3 pt-2 border-t border-slate-200">
                      <p className="text-xs font-semibold text-slate-900">
                        Uploaded Documents ({selectedAppDocs.length})
                      </p>
                      {loadingDocs ? (
                        <p className="text-xs text-slate-500">Loading documents...</p>
                      ) : selectedAppDocs.length === 0 ? (
                        <p className="text-xs text-slate-500">No documents uploaded yet.</p>
                      ) : (
                        <ul className="space-y-2">
                          {selectedAppDocs.map((d) => (
                            <li
                              key={d.docId}
                              className="flex items-center justify-between gap-2 text-xs bg-slate-50 border border-slate-200 rounded-lg px-3 py-2"
                            >
                              <div className="min-w-0">
                                <p className="font-semibold text-slate-800 truncate">
                                  {d.docType} · {d.fileName}
                                </p>
                                <p className="text-slate-500">{formatBytes(d.sizeBytes)}</p>
                              </div>
                              <button
                                type="button"
                                onClick={() => handleViewProtectedDocument(d.fileUrl)}
                                className="inline-flex items-center gap-1 text-[#1E40AF] font-semibold shrink-0 hover:underline"
                              >
                                Open
                                <ExternalLink className="w-3 h-3" />
                              </button>
                            </li>
                          ))}
                        </ul>
                      )}

                      {['submitted', 'action_required'].includes(selectedApp.status) && (
                        <div className="pt-2 flex flex-wrap items-center gap-2">
                          <select
                            value={extraDocType}
                            onChange={(e) => setExtraDocType(e.target.value as DocumentType)}
                            aria-label="Additional document type"
                            className="px-2.5 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                          >
                            {DOCUMENT_TYPES.map((dt) => (
                              <option key={dt} value={dt}>
                                {dt}
                              </option>
                            ))}
                          </select>
                          <label className="inline-flex items-center gap-1.5 px-3 py-2 bg-white border border-slate-300 text-slate-800 text-xs font-semibold rounded-lg cursor-pointer hover:bg-slate-50">
                            <Upload className="w-3.5 h-3.5" />
                            <span>{uploadingExtraDoc ? 'Uploading...' : 'Attach File'}</span>
                            <input
                              type="file"
                              accept=".pdf,image/jpeg,image/png,image/webp"
                              disabled={uploadingExtraDoc}
                              onChange={handleAttachExtraDocument}
                              className="hidden"
                            />
                          </label>
                        </div>
                      )}
                    </div>
                  </>
                )}
              </div>
            </div>
          )}

          {/* TAB 2: SUBMIT APPLICATION */}
          {activeTab === 'new' && (
            <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 max-w-3xl">
              <h2 className="font-display text-xl font-bold text-slate-900 mb-1">
                Submit FASTag Service Application
              </h2>
              <p className="text-sm text-slate-600 mb-6">
                Select your required service, enter vehicle details, and attach supporting KYC/RC
                scans.
              </p>

              <form onSubmit={handleSubmitApplication} className="space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="app-service" className="block text-xs font-semibold text-slate-700 mb-1.5">
                      FASTag Service *
                    </label>
                    <select
                      id="app-service"
                      value={serviceSlug}
                      onChange={(e) => setServiceSlug(e.target.value as ServiceSlug)}
                      className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#0B1F3A]"
                    >
                      {SERVICES.map((s) => (
                        <option key={s.slug} value={s.slug}>
                          {s.index}. {s.title}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label htmlFor="app-vehicle" className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Vehicle Registration Number *
                    </label>
                    <input
                      id="app-vehicle"
                      type="text"
                      required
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
                    <label htmlFor="app-vclass" className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Vehicle Class *
                    </label>
                    <select
                      id="app-vclass"
                      value={vehicleClass}
                      onChange={(e) => setVehicleClass(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#0B1F3A]"
                    >
                      {VEHICLE_CLASSES.map((vc) => (
                        <option key={vc} value={vc}>
                          {vc}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label htmlFor="app-bank" className="block text-xs font-semibold text-slate-700 mb-1.5">
                      FASTag Issuer / Bank *
                    </label>
                    <select
                      id="app-bank"
                      value={fastagBank}
                      onChange={(e) => setFastagBank(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#0B1F3A]"
                    >
                      {FASTAG_BANKS.map((bank) => (
                        <option key={bank} value={bank}>
                          {bank}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label htmlFor="app-tagid" className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Existing Tag Serial / Wallet ID (If applicable)
                  </label>
                  <input
                    id="app-tagid"
                    type="text"
                    maxLength={VALIDATION_LIMITS.tagIdMax}
                    value={tagOrAccountId}
                    onChange={(e) => setTagOrAccountId(e.target.value)}
                    placeholder="Barcode / Tag ID / Transaction reference"
                    className="w-full px-3.5 py-2.5 text-sm font-mono-tabular border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0B1F3A]"
                  />
                </div>

                <div>
                  <label htmlFor="app-notes" className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Additional Details / Request Notes
                  </label>
                  <textarea
                    id="app-notes"
                    rows={3}
                    maxLength={VALIDATION_LIMITS.notesMax}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Mention chassis number, toll plaza dispute date, or specific support request..."
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0B1F3A]"
                  />
                </div>

                {/* Document Upload Queue */}
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs font-semibold text-slate-900">
                      Attach Supporting Documents (PDF, JPG, PNG · Max 10 MB each)
                    </p>
                    <span className="text-xs text-slate-500">
                      Recommended:{' '}
                      {SERVICES.find((s) => s.slug === serviceSlug)?.requiredDocs.join(', ')}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      value={docTypeToAdd}
                      onChange={(e) => setDocTypeToAdd(e.target.value as DocumentType)}
                      aria-label="Document type"
                      className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                    >
                      {DOCUMENT_TYPES.map((dt) => (
                        <option key={dt} value={dt}>
                          {dt}
                        </option>
                      ))}
                    </select>

                    <label className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#0B1F3A] text-white text-xs font-semibold rounded-lg cursor-pointer hover:bg-[#132E53]">
                      <Upload className="w-3.5 h-3.5" />
                      <span>Select File to Attach</span>
                      <input
                        type="file"
                        accept=".pdf,image/jpeg,image/png,image/webp"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          e.target.value = '';
                          if (file) {
                            setPendingAttachments((prev) => [...prev, { docType: docTypeToAdd, file }]);
                          }
                        }}
                        className="hidden"
                      />
                    </label>
                  </div>

                  {pendingAttachments.length > 0 && (
                    <ul className="space-y-1.5 pt-2">
                      {pendingAttachments.map((att, idx) => (
                        <li
                          key={`${att.file.name}-${idx}`}
                          className="flex items-center justify-between text-xs bg-white border border-slate-200 rounded-lg px-3 py-2"
                        >
                          <span>
                            <strong>{att.docType}</strong> · {att.file.name} (
                            {formatBytes(att.file.size)})
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              setPendingAttachments((prev) => prev.filter((_, i) => i !== idx))
                            }
                            className="text-rose-700 font-semibold hover:underline"
                          >
                            Remove
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={submittingApp}
                  className="inline-flex items-center gap-2 px-6 py-3 bg-[#0B1F3A] text-white text-sm font-semibold rounded-lg hover:bg-[#132E53] disabled:opacity-60 transition-colors min-h-[44px]"
                >
                  {submittingApp ? 'Submitting Application & Uploading...' : 'Submit Application'}
                </button>
              </form>
            </div>
          )}

          {/* TAB 3: NOTIFICATIONS */}
          {activeTab === 'notifications' && (
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden max-w-4xl">
              <div className="p-5 border-b border-slate-200">
                <h2 className="font-display text-lg font-bold text-slate-900">
                  Status Notifications
                </h2>
              </div>
              {notifications.length === 0 ? (
                <div className="p-8 text-sm text-slate-500 text-center">
                  No notifications yet. You will receive updates here whenever your application status
                  changes.
                </div>
              ) : (
                <div className="divide-y divide-slate-200">
                  {notifications.map((n) => (
                    <div
                      key={n.notificationId}
                      className={`p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                        n.isRead ? 'bg-white' : 'bg-blue-50/40'
                      }`}
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 text-xs text-slate-500">
                          <span className="font-semibold text-[#1E40AF]">
                            {n.isRead ? 'Read' : 'New Update'}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{formatTimestamp(n.createdAt)}</span>
                        </div>
                        <p className="text-sm font-semibold text-slate-900">{n.title}</p>
                        <p className="text-sm text-slate-600">{n.message}</p>
                      </div>
                      {!n.isRead && (
                        <button
                          type="button"
                          onClick={() => markNotificationRead(n)}
                          className="px-3 py-1.5 text-xs font-semibold border border-slate-300 bg-white rounded-lg hover:bg-slate-50 shrink-0"
                        >
                          Mark as Read
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 4: PROFILE & VERIFICATION */}
          {activeTab === 'profile' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 sm:p-8">
                <h2 className="font-display text-lg font-bold text-slate-900 mb-5">
                  Citizen Profile Information
                </h2>
                <form onSubmit={handleSaveProfile} className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="prof-name" className="block text-xs font-semibold text-slate-700 mb-1.5">
                        Full Name *
                      </label>
                      <input
                        id="prof-name"
                        type="text"
                        required
                        maxLength={VALIDATION_LIMITS.fullNameMax}
                        value={pName}
                        onChange={(e) => setPNameDraft(e.target.value)}
                        className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg"
                      />
                    </div>
                    <div>
                      <label htmlFor="prof-phone" className="block text-xs font-semibold text-slate-700 mb-1.5">
                        Mobile Number *
                      </label>
                      <input
                        id="prof-phone"
                        type="tel"
                        required
                        maxLength={VALIDATION_LIMITS.phoneMax}
                        value={pPhone}
                        onChange={(e) => setPPhoneDraft(e.target.value)}
                        className="w-full px-3.5 py-2.5 text-sm font-mono-tabular border border-slate-300 rounded-lg"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="prof-city" className="block text-xs font-semibold text-slate-700 mb-1.5">
                        City / Taluka
                      </label>
                      <input
                        id="prof-city"
                        type="text"
                        maxLength={VALIDATION_LIMITS.cityMax}
                        value={pCity}
                        onChange={(e) => setPCityDraft(e.target.value)}
                        className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg"
                      />
                    </div>
                    <div>
                      <label htmlFor="prof-veh" className="block text-xs font-semibold text-slate-700 mb-1.5">
                        Primary Vehicle Number
                      </label>
                      <input
                        id="prof-veh"
                        type="text"
                        maxLength={VALIDATION_LIMITS.vehicleNumberMax}
                        value={pVehicle}
                        onChange={(e) => setPVehicleDraft(e.target.value.toUpperCase())}
                        className="w-full px-3.5 py-2.5 text-sm font-mono-tabular uppercase border border-slate-300 rounded-lg"
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="prof-addr" className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Postal Address
                    </label>
                    <textarea
                      id="prof-addr"
                      rows={2}
                      maxLength={VALIDATION_LIMITS.addressMax}
                      value={pAddress}
                      onChange={(e) => setPAddressDraft(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={savingProfile}
                    className="px-5 py-2.5 bg-[#0B1F3A] text-white text-sm font-semibold rounded-lg hover:bg-[#132E53] disabled:opacity-60"
                  >
                    {savingProfile ? 'Saving Profile...' : 'Save Profile Changes'}
                  </button>
                </form>
              </div>

              {/* Verification Panel */}
              <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-5">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-[#0B1F3A]" />
                  <h3 className="font-display text-lg font-bold text-slate-900">
                    Account Verification
                  </h3>
                </div>

                {/* Email Status */}
                <div className="border border-slate-200 rounded-xl p-4 space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-semibold text-slate-900">Email Verification</span>
                    <span
                      className={`text-xs font-semibold ${
                        firebaseUser.emailVerified ? 'text-emerald-700' : 'text-amber-700'
                      }`}
                    >
                      {firebaseUser.emailVerified ? 'Verified' : 'Unverified'}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600">{firebaseUser.email}</p>
                </div>

                {/* Mobile OTP Verification */}
                <div className="border border-slate-200 rounded-xl p-4 space-y-3">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-semibold text-slate-900">Mobile OTP Verification</span>
                    <span
                      className={`text-xs font-semibold ${
                        profile?.phoneVerified ? 'text-emerald-700' : 'text-amber-700'
                      }`}
                    >
                      {profile?.phoneVerified ? 'Verified' : 'Pending'}
                    </span>
                  </div>

                  {!profile?.phoneVerified && (
                    <div className="space-y-3">
                      <div className="flex gap-2">
                        <input
                          type="tel"
                          value={otpPhoneInput}
                          onChange={(e) => setOtpPhoneInput(e.target.value)}
                          placeholder="10-digit mobile number"
                          aria-label="Mobile number for OTP verification"
                          className="flex-1 px-3 py-2 text-xs font-mono-tabular border border-slate-300 rounded-lg"
                        />
                        <button
                          type="button"
                          disabled={phoneVerifyBusy}
                          onClick={handleSendPhoneOtp}
                          className="px-3 py-2 bg-[#0B1F3A] text-white text-xs font-semibold rounded-lg whitespace-nowrap shrink-0"
                        >
                          Send OTP
                        </button>
                      </div>

                      {confirmationResult && (
                        <div className="flex gap-2">
                          <input
                            type="text"
                            value={otpCode}
                            onChange={(e) => setOtpCode(e.target.value)}
                            placeholder="6-digit OTP"
                            aria-label="Enter 6-digit OTP"
                            className="flex-1 px-3 py-2 text-xs font-mono-tabular border border-slate-300 rounded-lg"
                          />
                          <button
                            type="button"
                            disabled={phoneVerifyBusy}
                            onClick={handleConfirmPhoneOtp}
                            className="px-3 py-2 bg-emerald-700 text-white text-xs font-semibold rounded-lg whitespace-nowrap shrink-0"
                          >
                            Verify OTP
                          </button>
                        </div>
                      )}
                      <div id="recaptcha-container" />
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </main>

        <SiteFooter />
      </div>
    </MaintenanceGate>
  );
}

export default function CitizenDashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-50 flex items-center justify-center p-8 text-sm text-slate-600">
          Loading Citizen Portal...
        </div>
      }
    >
      <CitizenDashboardContent />
    </Suspense>
  );
}
