'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import {
  AlertCircle,
  Bell,
  CheckCircle2,
  Download,
  ExternalLink,
  FileSpreadsheet,
  FileText,
  Image as ImageIcon,
  LogOut,
  MessageSquare,
  RefreshCw,
  Search,
  Settings,
  ShieldAlert,
  Trash2,
  Upload,
  UserCog,
  Users,
  Wrench,
} from 'lucide-react';
import { db } from '@/lib/firebase';
import { handleFirestoreError, OperationType } from '@/lib/firestoreErrors';
import { useFirebase } from '@/components/FirebaseProvider';
import {
  ApplicationDocumentRecord,
  ApplicationStatus,
  BUSINESS_INFO,
  ContactInquiryRecord,
  FastagApplicationRecord,
  MediaBannerRecord,
  NoticeRecord,
  SERVICES,
  STATUS_CONFIG,
  UserProfileRecord,
  UserRole,
  VALIDATION_LIMITS,
  formatBytes,
  formatTimestamp,
  generateId,
} from '@/lib/constants';
import {
  downloadApplicationReceiptPdf,
  downloadApplicationsCsv,
  downloadOperationsReportPdf,
} from '@/lib/pdfExport';

type AdminTab =
  | 'applications'
  | 'citizens'
  | 'inquiries'
  | 'staff'
  | 'media'
  | 'notices'
  | 'reports'
  | 'maintenance';

interface StaffInviteRecord {
  inviteId: string;
  email: string;
  fullName: string;
  role: 'staff' | 'admin';
  designation: string;
  status: 'pending' | 'activated' | 'revoked';
  createdBy: string;
  createdAt?: unknown;
}

export default function AdminDashboardPage() {
  const router = useRouter();
  const { firebaseUser, profile, authReady, siteSettings, refreshSiteSettings, logout } =
    useFirebase();

  const [tab, setTab] = useState<AdminTab>('applications');
  const [applications, setApplications] = useState<FastagApplicationRecord[]>([]);
  const [users, setUsers] = useState<UserProfileRecord[]>([]);
  const [inquiries, setInquiries] = useState<ContactInquiryRecord[]>([]);
  const [notices, setNotices] = useState<NoticeRecord[]>([]);
  const [banners, setBanners] = useState<MediaBannerRecord[]>([]);
  const [invites, setInvites] = useState<StaffInviteRecord[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [appStatusFilter, setAppStatusFilter] = useState<string>('all');
  const [appSearch, setAppSearch] = useState('');
  const [citizenSearch, setCitizenSearch] = useState('');
  const [reportServiceFilter, setReportServiceFilter] = useState<string>('all');

  // Selected application processing
  const [selectedApp, setSelectedApp] = useState<FastagApplicationRecord | null>(null);
  const [selectedDocs, setSelectedDocs] = useState<ApplicationDocumentRecord[]>([]);
  const [nextStatus, setNextStatus] = useState<ApplicationStatus>('in_review');
  const [remarksInput, setRemarksInput] = useState('');
  const [processingApp, setProcessingApp] = useState(false);

  // Notice form
  const [noticeTitle, setNoticeTitle] = useState('');
  const [noticeBody, setNoticeBody] = useState('');
  const [noticeCategory, setNoticeCategory] = useState<NoticeRecord['category']>('Service Alert');

  // Media Banner form
  const [bannerTitle, setBannerTitle] = useState('');
  const [bannerCaption, setBannerCaption] = useState('');
  const [bannerFile, setBannerFile] = useState<File | null>(null);
  const [uploadingMedia, setUploadingMedia] = useState(false);

  // Staff Invite form
  const [inviteName, setInviteName] = useState('');
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState<'staff' | 'admin'>('staff');
  const [inviteDesig, setInviteDesig] = useState('FASTag Support Executive');

  // Maintenance form (null = use live siteSettings value until user edits)
  const [maintEnabledDraft, setMaintEnabledDraft] = useState<boolean | null>(null);
  const [maintMsgDraft, setMaintMsgDraft] = useState<string | null>(null);
  const [supportHoursDraft, setSupportHoursDraft] = useState<string | null>(null);

  const maintEnabled = maintEnabledDraft ?? siteSettings.maintenanceMode;
  const maintMsg = maintMsgDraft ?? siteSettings.maintenanceMessage;
  const supportHours = supportHoursDraft ?? siteSettings.supportHours;

  const [toast, setToast] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const isAuthorized =
    authReady &&
    firebaseUser &&
    profile &&
    profile.isActive &&
    ['staff', 'admin', 'ceo'].includes(profile.role);

  const isAdminOrCeo = Boolean(profile && ['admin', 'ceo'].includes(profile.role));

  const recordAudit = useCallback(
    async (action: string, targetType: string, targetId: string, details: string) => {
      if (!firebaseUser || !profile || !['staff', 'admin', 'ceo'].includes(profile.role)) return;
      const logId = generateId('log');
      try {
        await setDoc(doc(db, 'auditLogs', logId), {
          logId,
          actorId: firebaseUser.uid,
          actorName: profile.fullName,
          actorRole: profile.role as 'staff' | 'admin' | 'ceo',
          action: action.slice(0, 100),
          targetType: targetType.slice(0, 60),
          targetId: targetId.slice(0, 128),
          details: details.slice(0, 400),
          createdAt: serverTimestamp(),
        });
      } catch (err) {
        console.error('Audit log error:', err);
      }
    },
    [firebaseUser, profile]
  );

  const loadAll = useCallback(async () => {
    if (!isAuthorized) return;
    try {
      const [appsSnap, usersSnap, inqSnap, notSnap, banSnap] = await Promise.all([
        getDocs(query(collection(db, 'applications'), orderBy('createdAt', 'desc'), limit(200))),
        getDocs(query(collection(db, 'users'), orderBy('createdAt', 'desc'), limit(200))),
        getDocs(query(collection(db, 'contactInquiries'), orderBy('createdAt', 'desc'), limit(100))),
        getDocs(query(collection(db, 'notices'), orderBy('createdAt', 'desc'), limit(50))),
        getDocs(query(collection(db, 'mediaBanners'), orderBy('sortOrder', 'asc'), limit(50))),
      ]);

      setApplications(appsSnap.docs.map((d) => d.data() as FastagApplicationRecord));
      setUsers(usersSnap.docs.map((d) => d.data() as UserProfileRecord));
      setInquiries(inqSnap.docs.map((d) => d.data() as ContactInquiryRecord));
      setNotices(notSnap.docs.map((d) => d.data() as NoticeRecord));
      setBanners(banSnap.docs.map((d) => d.data() as MediaBannerRecord));

      if (isAdminOrCeo) {
        const invSnap = await getDocs(
          query(collection(db, 'staffInvites'), orderBy('createdAt', 'desc'), limit(50))
        );
        setInvites(invSnap.docs.map((d) => d.data() as StaffInviteRecord));
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'admin_dashboard');
    } finally {
      setLoading(false);
    }
  }, [isAuthorized, isAdminOrCeo]);

  useEffect(() => {
    if (!isAuthorized) return;
    let cancelled = false;
    Promise.all([
      getDocs(query(collection(db, 'applications'), orderBy('createdAt', 'desc'), limit(200))),
      getDocs(query(collection(db, 'users'), orderBy('createdAt', 'desc'), limit(200))),
      getDocs(query(collection(db, 'contactInquiries'), orderBy('createdAt', 'desc'), limit(100))),
      getDocs(query(collection(db, 'notices'), orderBy('createdAt', 'desc'), limit(50))),
      getDocs(query(collection(db, 'mediaBanners'), orderBy('sortOrder', 'asc'), limit(50))),
      isAdminOrCeo
        ? getDocs(query(collection(db, 'staffInvites'), orderBy('createdAt', 'desc'), limit(50)))
        : Promise.resolve(null),
    ])
      .then(([appsSnap, usersSnap, inqSnap, notSnap, banSnap, invSnap]) => {
        if (cancelled) return;
        setApplications(appsSnap.docs.map((d) => d.data() as FastagApplicationRecord));
        setUsers(usersSnap.docs.map((d) => d.data() as UserProfileRecord));
        setInquiries(inqSnap.docs.map((d) => d.data() as ContactInquiryRecord));
        setNotices(notSnap.docs.map((d) => d.data() as NoticeRecord));
        setBanners(banSnap.docs.map((d) => d.data() as MediaBannerRecord));
        if (invSnap) {
          setInvites(invSnap.docs.map((d) => d.data() as StaffInviteRecord));
        }
      })
      .catch((err) => {
        if (!cancelled) handleFirestoreError(err, OperationType.LIST, 'admin_dashboard');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [isAuthorized, isAdminOrCeo]);

  async function selectApplication(app: FastagApplicationRecord) {
    setSelectedApp(app);
    setNextStatus(app.status);
    setRemarksInput(app.staffRemarks || '');
    try {
      const snap = await getDocs(
        query(collection(db, 'applications', app.applicationId, 'documents'), limit(25))
      );
      setSelectedDocs(snap.docs.map((d) => d.data() as ApplicationDocumentRecord));
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, `applications/${app.applicationId}/documents`);
    }
  }

  async function handleUpdateApplicationStatus(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedApp || !firebaseUser || !profile) return;
    setProcessingApp(true);
    setToast(null);
    try {
      await updateDoc(doc(db, 'applications', selectedApp.applicationId), {
        status: nextStatus,
        staffRemarks: remarksInput.trim().slice(0, VALIDATION_LIMITS.remarksMax),
        assignedStaffId: firebaseUser.uid,
        assignedStaffName: profile.fullName,
        updatedAt: serverTimestamp(),
      });

      const notifId = generateId('ntf');
      await setDoc(doc(db, 'notifications', notifId), {
        notificationId: notifId,
        userId: selectedApp.citizenId,
        applicationId: selectedApp.applicationId,
        title: `${selectedApp.referenceNo} · Status Updated to ${STATUS_CONFIG[nextStatus].label}`,
        message:
          remarksInput.trim() ||
          `Your ${selectedApp.serviceTitle} application is now ${STATUS_CONFIG[nextStatus].label}.`,
        type: nextStatus === 'action_required' ? 'document_request' : 'status_update',
        isRead: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      await recordAudit(
        `Application ${STATUS_CONFIG[nextStatus].label}`,
        'application',
        selectedApp.applicationId,
        `${selectedApp.referenceNo} (${selectedApp.vehicleNumber}) set to ${nextStatus}`
      );

      setToast({
        type: 'success',
        text: `Updated ${selectedApp.referenceNo} to ${STATUS_CONFIG[nextStatus].label} and notified citizen.`,
      });
      setSelectedApp({ ...selectedApp, status: nextStatus, staffRemarks: remarksInput.trim() });
      await loadAll();
    } catch (err) {
      setToast({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to update application.',
      });
    } finally {
      setProcessingApp(false);
    }
  }

  async function openProtectedDoc(fileUrl: string) {
    if (!firebaseUser) return;
    const token = await firebaseUser.getIdToken();
    const res = await fetch(fileUrl, { headers: { Authorization: `Bearer ${token}` } });
    if (!res.ok) {
      setToast({ type: 'error', text: 'Failed to retrieve protected citizen document.' });
      return;
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 15000);
  }

  async function handleRoleChange(targetUser: UserProfileRecord, newRole: UserRole) {
    if (!isAdminOrCeo) return;
    if (targetUser.role === 'ceo' && profile?.role !== 'ceo') {
      setToast({ type: 'error', text: 'Only CEO can modify a CEO account.' });
      return;
    }
    try {
      await updateDoc(doc(db, 'users', targetUser.uid), {
        role: newRole,
        designation:
          newRole === 'citizen'
            ? ''
            : newRole === 'staff'
            ? 'FASTag Support Executive'
            : newRole === 'admin'
            ? 'Operations Admin'
            : 'CEO',
        updatedAt: serverTimestamp(),
      });
      await recordAudit(
        'Role Updated',
        'user',
        targetUser.uid,
        `${targetUser.email} changed from ${targetUser.role} to ${newRole}`
      );
      setToast({ type: 'success', text: `Updated ${targetUser.fullName} to role: ${newRole}.` });
      await loadAll();
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${targetUser.uid}`);
    }
  }

  async function handleToggleUserActive(targetUser: UserProfileRecord) {
    if (!isAdminOrCeo || targetUser.uid === firebaseUser?.uid) return;
    try {
      await updateDoc(doc(db, 'users', targetUser.uid), {
        isActive: !targetUser.isActive,
        updatedAt: serverTimestamp(),
      });
      await recordAudit(
        targetUser.isActive ? 'Account Suspended' : 'Account Activated',
        'user',
        targetUser.uid,
        `${targetUser.email}`
      );
      await loadAll();
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${targetUser.uid}`);
    }
  }

  async function handleCreateStaffInvite(e: React.FormEvent) {
    e.preventDefault();
    if (!firebaseUser || !isAdminOrCeo) return;
    const inviteId = generateId('inv');
    try {
      await setDoc(doc(db, 'staffInvites', inviteId), {
        inviteId,
        email: inviteEmail.trim().toLowerCase(),
        fullName: inviteName.trim().slice(0, VALIDATION_LIMITS.fullNameMax),
        role: inviteRole,
        designation: inviteDesig.trim().slice(0, 80),
        status: 'pending',
        createdBy: firebaseUser.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await recordAudit(
        'Staff Invite Logged',
        'staffInvite',
        inviteId,
        `${inviteEmail.trim()} (${inviteRole})`
      );
      setInviteName('');
      setInviteEmail('');
      setToast({
        type: 'success',
        text: 'Staff record logged. Once the user signs in, promote their role directly in the Users & Staff list.',
      });
      await loadAll();
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `staffInvites/${inviteId}`);
    }
  }

  async function handlePublishNotice(e: React.FormEvent) {
    e.preventDefault();
    if (!firebaseUser || !isAdminOrCeo) return;
    const noticeId = generateId('not');
    try {
      await setDoc(doc(db, 'notices', noticeId), {
        noticeId,
        title: noticeTitle.trim().slice(0, VALIDATION_LIMITS.noticeTitleMax),
        body: noticeBody.trim().slice(0, VALIDATION_LIMITS.noticeBodyMax),
        category: noticeCategory,
        isActive: true,
        publishedBy: firebaseUser.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await recordAudit('Published Notice', 'notice', noticeId, noticeTitle.trim());
      setNoticeTitle('');
      setNoticeBody('');
      setToast({ type: 'success', text: 'Official notice published to public Home page.' });
      await loadAll();
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `notices/${noticeId}`);
    }
  }

  async function handleUploadBanner(e: React.FormEvent) {
    e.preventDefault();
    if (!firebaseUser || !isAdminOrCeo || !bannerFile) return;
    setUploadingMedia(true);
    setToast(null);
    try {
      const token = await firebaseUser.getIdToken();
      const fd = new FormData();
      fd.append('kind', 'media');
      fd.append('file', bannerFile);
      const res = await fetch('/api/upload', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: fd,
      });
      const payload = await res.json();
      if (!res.ok) throw new Error(payload.error || 'Media upload failed.');

      const bannerId = generateId('ban');
      const mediaType: 'image' | 'video' = bannerFile.type.startsWith('video/')
        ? 'video'
        : 'image';

      await setDoc(doc(db, 'mediaBanners', bannerId), {
        bannerId,
        title: bannerTitle.trim().slice(0, VALIDATION_LIMITS.bannerTitleMax),
        caption: bannerCaption.trim().slice(0, VALIDATION_LIMITS.bannerCaptionMax),
        mediaType,
        mediaUrl: payload.fileUrl,
        isActive: true,
        sortOrder: banners.length + 1,
        uploadedBy: firebaseUser.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await recordAudit('Uploaded Media Banner', 'mediaBanner', bannerId, bannerTitle.trim());
      setBannerTitle('');
      setBannerCaption('');
      setBannerFile(null);
      setToast({ type: 'success', text: 'Website banner/video uploaded and published.' });
      await loadAll();
    } catch (err) {
      setToast({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to upload banner.',
      });
    } finally {
      setUploadingMedia(false);
    }
  }

  async function handleSaveMaintenance(e: React.FormEvent) {
    e.preventDefault();
    if (!firebaseUser || !isAdminOrCeo) return;
    try {
      await setDoc(doc(db, 'siteSettings', 'public'), {
        maintenanceMode: maintEnabled,
        maintenanceMessage: maintMsg.trim().slice(0, 400),
        supportHours: supportHours.trim().slice(0, 120),
        updatedBy: firebaseUser.uid,
        updatedAt: serverTimestamp(),
      });
      await recordAudit(
        maintEnabled ? 'Enabled Maintenance Mode' : 'Disabled Maintenance Mode',
        'siteSettings',
        'public',
        maintMsg.trim().slice(0, 120)
      );
      await refreshSiteSettings();
      setToast({
        type: 'success',
        text: maintEnabled
          ? 'Website Maintenance Mode is now ACTIVE for public visitors.'
          : 'Website is now LIVE for all citizens and visitors.',
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'siteSettings/public');
    }
  }

  if (!authReady) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center text-sm text-slate-600">
        Verifying personnel access...
      </div>
    );
  }

  if (!isAuthorized) {
    return (
      <div className="min-h-screen bg-[#0B1F3A] text-white flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white text-slate-900 rounded-2xl p-8 text-center space-y-4">
          <ShieldAlert className="w-10 h-10 text-rose-700 mx-auto" />
          <h1 className="font-display text-xl font-bold">Restricted Operations Area</h1>
          <p className="text-sm text-slate-600">
            This workspace is restricted to authorized {BUSINESS_INFO.name} personnel.
          </p>
          <Link
            href="/"
            className="inline-flex items-center justify-center px-5 py-2.5 bg-[#0B1F3A] text-white text-sm font-semibold rounded-lg"
          >
            Return Home
          </Link>
        </div>
      </div>
    );
  }

  const filteredApps = applications.filter((a) => {
    const matchesStatus = appStatusFilter === 'all' || a.status === appStatusFilter;
    const q = appSearch.trim().toLowerCase();
    const matchesQ =
      !q ||
      a.referenceNo.toLowerCase().includes(q) ||
      a.citizenName.toLowerCase().includes(q) ||
      a.vehicleNumber.toLowerCase().includes(q) ||
      a.citizenPhone.toLowerCase().includes(q);
    return matchesStatus && matchesQ;
  });

  const citizenUsers = users.filter((u) => {
    const q = citizenSearch.trim().toLowerCase();
    return (
      u.role === 'citizen' &&
      (!q ||
        u.fullName.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.phone.toLowerCase().includes(q) ||
        u.vehicleNumber.toLowerCase().includes(q))
    );
  });

  const reportApps = applications.filter(
    (a) => reportServiceFilter === 'all' || a.serviceSlug === reportServiceFilter
  );

  const navItems: { id: AdminTab; label: string; icon: React.ReactNode; adminOnly?: boolean }[] = [
    { id: 'applications', label: `Applications (${applications.length})`, icon: <FileText className="w-4 h-4" /> },
    { id: 'citizens', label: `Citizens (${users.filter((u) => u.role === 'citizen').length})`, icon: <Users className="w-4 h-4" /> },
    { id: 'inquiries', label: `Inquiries (${inquiries.length})`, icon: <MessageSquare className="w-4 h-4" /> },
    { id: 'staff', label: 'Staff & Roles', icon: <UserCog className="w-4 h-4" />, adminOnly: true },
    { id: 'media', label: 'Banners & Videos', icon: <ImageIcon className="w-4 h-4" />, adminOnly: true },
    { id: 'notices', label: 'Publish Notices', icon: <Bell className="w-4 h-4" />, adminOnly: true },
    { id: 'reports', label: 'Reports & PDF', icon: <FileSpreadsheet className="w-4 h-4" /> },
    { id: 'maintenance', label: 'Maintenance Mode', icon: <Wrench className="w-4 h-4" />, adminOnly: true },
  ];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col lg:flex-row">
      {/* Sidebar */}
      <aside className="lg:w-64 bg-[#0B1F3A] text-white shrink-0 flex flex-col justify-between p-5">
        <div className="space-y-6">
          <div>
            <Link href="/" className="font-display text-base font-bold text-white block">
              {BUSINESS_INFO.name}
            </Link>
            <p className="text-xs text-blue-200 mt-1">
              {profile?.role.toUpperCase()} Panel · {profile?.fullName}
            </p>
          </div>

          <nav className="space-y-1">
            {navItems
              .filter((item) => !item.adminOnly || isAdminOrCeo)
              .map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`w-full flex items-center gap-2.5 px-3.5 py-2.5 text-xs font-medium rounded-lg transition-colors text-left ${
                    tab === item.id
                      ? 'bg-white text-[#0B1F3A] font-semibold'
                      : 'text-slate-200 hover:bg-white/10'
                  }`}
                >
                  {item.icon}
                  <span className="truncate">{item.label}</span>
                </button>
              ))}
          </nav>
        </div>

        <div className="pt-6 border-t border-white/15 space-y-2">
          {profile?.role === 'ceo' && (
            <Link
              href="/ceo"
              className="w-full inline-flex items-center justify-center gap-2 px-3.5 py-2 bg-white/10 text-white text-xs font-semibold rounded-lg hover:bg-white/20"
            >
              <Settings className="w-3.5 h-3.5" />
              Switch to CEO Dashboard
            </Link>
          )}
          <button
            type="button"
            onClick={async () => {
              await logout();
              router.replace('/');
            }}
            className="w-full inline-flex items-center justify-center gap-2 px-3.5 py-2 border border-white/25 text-white text-xs font-medium rounded-lg hover:bg-white/10"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="bg-white border-b border-slate-200 px-6 py-4 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs text-slate-500">Operations Workspace / {tab}</p>
            <h1 className="font-display text-xl font-bold text-slate-900">
              Admin &amp; Staff Control Center
            </h1>
          </div>
          <div className="flex items-center gap-3">
            {siteSettings.maintenanceMode && (
              <span className="text-xs font-semibold text-amber-800 bg-amber-50 border border-amber-200 px-3 py-1.5 rounded-lg">
                Maintenance Mode Active
              </span>
            )}
            <button
              type="button"
              onClick={loadAll}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-slate-300 bg-white text-xs font-semibold rounded-lg hover:bg-slate-50"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Sync Data
            </button>
          </div>
        </header>

        <main className="p-6 space-y-6 flex-1">
          {toast && (
            <div
              className={`rounded-xl p-4 border text-sm flex items-start gap-2.5 ${
                toast.type === 'success'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                  : 'bg-rose-50 border-rose-200 text-rose-800'
              }`}
            >
              {toast.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              ) : (
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              )}
              <span>{toast.text}</span>
            </div>
          )}

          {/* TAB: APPLICATIONS */}
          {tab === 'applications' && (
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
              <div className="xl:col-span-7 bg-white border border-slate-200 rounded-xl overflow-hidden">
                <div className="p-4 border-b border-slate-200 flex flex-col sm:flex-row gap-3 justify-between">
                  <div className="relative flex-1">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="search"
                      value={appSearch}
                      onChange={(e) => setAppSearch(e.target.value)}
                      placeholder="Search ref, citizen, vehicle, or phone..."
                      className="w-full pl-9 pr-3 py-2 text-xs border border-slate-300 rounded-lg"
                    />
                  </div>
                  <select
                    value={appStatusFilter}
                    onChange={(e) => setAppStatusFilter(e.target.value)}
                    aria-label="Filter applications by status"
                    className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="all">All Statuses</option>
                    {Object.entries(STATUS_CONFIG).map(([key, cfg]) => (
                      <option key={key} value={key}>
                        {cfg.label}
                      </option>
                    ))}
                  </select>
                </div>

                {loading ? (
                  <div className="p-8 text-sm text-slate-500">Loading applications...</div>
                ) : filteredApps.length === 0 ? (
                  <div className="p-8 text-sm text-slate-500 text-center">
                    No applications found matching the filter.
                  </div>
                ) : (
                  <div className="divide-y divide-slate-200 max-h-[640px] overflow-y-auto">
                    {filteredApps.map((app) => {
                      const st = STATUS_CONFIG[app.status];
                      return (
                        <button
                          key={app.applicationId}
                          type="button"
                          onClick={() => selectApplication(app)}
                          className={`w-full text-left p-4 hover:bg-slate-50 transition-colors ${
                            selectedApp?.applicationId === app.applicationId ? 'bg-blue-50/50' : ''
                          }`}
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div>
                              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                                <span className="font-mono-tabular font-semibold text-[#0B1F3A]">
                                  {app.referenceNo}
                                </span>
                                <span>·</span>
                                <span className="font-mono-tabular">{app.vehicleNumber}</span>
                                <span>·</span>
                                <span>{app.citizenPhone}</span>
                              </div>
                              <p className="text-sm font-semibold text-slate-900 mt-1">
                                {app.serviceTitle} — {app.citizenName}
                              </p>
                              <p className="text-xs text-slate-500 mt-0.5">
                                {app.fastagBank} · {app.documentCount} Doc(s) ·{' '}
                                {formatTimestamp(app.createdAt)}
                              </p>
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

              {/* Application Review Panel */}
              <div className="xl:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-5">
                {!selectedApp ? (
                  <div className="py-12 text-center text-sm text-slate-500">
                    Select an application to review KYC documents, update status, or download receipt.
                  </div>
                ) : (
                  <>
                    <div className="flex items-start justify-between gap-3 pb-4 border-b border-slate-200">
                      <div>
                        <p className="font-mono-tabular text-xs font-semibold text-[#1E40AF]">
                          {selectedApp.referenceNo}
                        </p>
                        <h2 className="font-display text-lg font-bold text-slate-900">
                          {selectedApp.serviceTitle}
                        </h2>
                        <p className="text-xs text-slate-600 mt-0.5">
                          {selectedApp.citizenName} · {selectedApp.citizenPhone}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => downloadApplicationReceiptPdf(selectedApp, selectedDocs)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-slate-300 text-xs font-semibold rounded-lg hover:bg-slate-50"
                      >
                        <Download className="w-3.5 h-3.5" />
                        PDF
                      </button>
                    </div>

                    <div className="grid grid-cols-2 gap-3 text-xs bg-slate-50 border border-slate-200 rounded-lg p-3.5">
                      <div>
                        <span className="text-slate-500 block">Vehicle No.</span>
                        <span className="font-mono-tabular font-semibold">{selectedApp.vehicleNumber}</span>
                      </div>
                      <div>
                        <span className="text-slate-500 block">Bank</span>
                        <span className="font-medium">{selectedApp.fastagBank}</span>
                      </div>
                      <div>
                        <span className="text-slate-500 block">Class</span>
                        <span>{selectedApp.vehicleClass}</span>
                      </div>
                      <div>
                        <span className="text-slate-500 block">Tag / Ref</span>
                        <span className="font-mono-tabular">{selectedApp.tagOrAccountId || '—'}</span>
                      </div>
                    </div>

                    {selectedApp.notes && (
                      <div className="text-xs text-slate-700 bg-slate-50 border border-slate-200 rounded-lg p-3">
                        <span className="font-semibold block mb-1">Citizen Notes</span>
                        {selectedApp.notes}
                      </div>
                    )}

                    <div>
                      <p className="text-xs font-semibold text-slate-900 mb-2">
                        Attached Documents ({selectedDocs.length})
                      </p>
                      {selectedDocs.length === 0 ? (
                        <p className="text-xs text-slate-500">No documents attached.</p>
                      ) : (
                        <ul className="space-y-1.5">
                          {selectedDocs.map((d) => (
                            <li
                              key={d.docId}
                              className="flex items-center justify-between text-xs bg-slate-50 border border-slate-200 rounded-lg px-3 py-2"
                            >
                              <span className="truncate">
                                <strong>{d.docType}</strong> · {d.fileName} ({formatBytes(d.sizeBytes)})
                              </span>
                              <button
                                type="button"
                                onClick={() => openProtectedDoc(d.fileUrl)}
                                className="inline-flex items-center gap-1 text-[#1E40AF] font-semibold shrink-0 hover:underline"
                              >
                                Inspect
                                <ExternalLink className="w-3 h-3" />
                              </button>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>

                    <form onSubmit={handleUpdateApplicationStatus} className="space-y-3 pt-3 border-t border-slate-200">
                      <div>
                        <label htmlFor="admin-status" className="block text-xs font-semibold text-slate-700 mb-1">
                          Decision / Status Update
                        </label>
                        <select
                          id="admin-status"
                          value={nextStatus}
                          onChange={(e) => setNextStatus(e.target.value as ApplicationStatus)}
                          className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                        >
                          {Object.entries(STATUS_CONFIG).map(([key, cfg]) => (
                            <option key={key} value={key}>
                              {cfg.label}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label htmlFor="admin-remarks" className="block text-xs font-semibold text-slate-700 mb-1">
                          Remarks for Citizen
                        </label>
                        <textarea
                          id="admin-remarks"
                          rows={3}
                          maxLength={VALIDATION_LIMITS.remarksMax}
                          value={remarksInput}
                          onChange={(e) => setRemarksInput(e.target.value)}
                          placeholder="Add approval notes, rejection reason, or missing document request..."
                          className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                        />
                      </div>

                      <div className="flex flex-wrap gap-2">
                        <button
                          type="submit"
                          disabled={processingApp}
                          className="px-4 py-2 bg-[#0B1F3A] text-white text-xs font-semibold rounded-lg hover:bg-[#132E53] disabled:opacity-60"
                        >
                          {processingApp ? 'Saving...' : 'Save Status & Notify Citizen'}
                        </button>
                      </div>
                    </form>
                  </>
                )}
              </div>
            </div>
          )}

          {/* TAB: CITIZENS */}
          {tab === 'citizens' && (
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="p-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-display text-base font-bold text-slate-900">
                  Registered Citizens ({citizenUsers.length})
                </h2>
                <input
                  type="search"
                  value={citizenSearch}
                  onChange={(e) => setCitizenSearch(e.target.value)}
                  placeholder="Search citizens by name, phone, vehicle..."
                  className="px-3 py-2 text-xs border border-slate-300 rounded-lg w-full sm:w-72"
                />
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                      <th className="py-3 px-4 font-semibold">Citizen</th>
                      <th className="py-3 px-4 font-semibold">Mobile</th>
                      <th className="py-3 px-4 font-semibold">City</th>
                      <th className="py-3 px-4 font-semibold">Vehicle</th>
                      <th className="py-3 px-4 font-semibold">Verification</th>
                      <th className="py-3 px-4 font-semibold">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {citizenUsers.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="py-8 text-center text-slate-500">
                          No registered citizens match your search.
                        </td>
                      </tr>
                    ) : (
                      citizenUsers.map((u) => (
                        <tr key={u.uid} className="hover:bg-slate-50">
                          <td className="py-3 px-4">
                            <p className="font-semibold text-slate-900">{u.fullName}</p>
                            <p className="text-slate-500">{u.email}</p>
                          </td>
                          <td className="py-3 px-4 font-mono-tabular">{u.phone || '—'}</td>
                          <td className="py-3 px-4">{u.city || '—'}</td>
                          <td className="py-3 px-4 font-mono-tabular">{u.vehicleNumber || '—'}</td>
                          <td className="py-3 px-4">
                            Email: {u.emailVerified ? 'Verified' : 'No'} · Phone:{' '}
                            {u.phoneVerified ? 'Verified' : 'Pending'}
                          </td>
                          <td className="py-3 px-4">
                            <span
                              className={`font-semibold ${
                                u.isActive ? 'text-emerald-700' : 'text-rose-700'
                              }`}
                            >
                              {u.isActive ? 'Active' : 'Suspended'}
                            </span>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB: INQUIRIES */}
          {tab === 'inquiries' && (
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="p-4 border-b border-slate-200">
                <h2 className="font-display text-base font-bold text-slate-900">
                  Contact Us Support Inquiries
                </h2>
              </div>
              {inquiries.length === 0 ? (
                <div className="p-8 text-sm text-slate-500 text-center">No inquiries received yet.</div>
              ) : (
                <div className="divide-y divide-slate-200">
                  {inquiries.map((inq) => (
                    <div key={inq.inquiryId} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                          <span className="font-semibold text-slate-900">{inq.name}</span>
                          <span>·</span>
                          <span className="font-mono-tabular">{inq.phone}</span>
                          {inq.email && (
                            <>
                              <span>·</span>
                              <span>{inq.email}</span>
                            </>
                          )}
                          <span>·</span>
                          <span>{formatTimestamp(inq.createdAt)}</span>
                        </div>
                        <p className="text-sm font-semibold text-[#0B1F3A]">{inq.subject}</p>
                        <p className="text-xs text-slate-600">{inq.message}</p>
                      </div>
                      <select
                        value={inq.status}
                        aria-label={`Status for inquiry ${inq.subject}`}
                        onChange={async (e) => {
                          const newSt = e.target.value as ContactInquiryRecord['status'];
                          await updateDoc(doc(db, 'contactInquiries', inq.inquiryId), {
                            status: newSt,
                            updatedAt: serverTimestamp(),
                          });
                          await loadAll();
                        }}
                        className="px-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-white shrink-0"
                      >
                        <option value="new">New</option>
                        <option value="in_progress">In Progress</option>
                        <option value="resolved">Resolved</option>
                      </select>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB: STAFF & ROLES */}
          {tab === 'staff' && isAdminOrCeo && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                <h2 className="font-display text-base font-bold text-slate-900">
                  Log Staff / Admin Onboarding Record
                </h2>
                <p className="text-xs text-slate-600">
                  Record staff details here, then assign their role in the User Access Directory
                  once they sign in via the internal portal.
                </p>
                <form onSubmit={handleCreateStaffInvite} className="space-y-3">
                  <input
                    type="text"
                    required
                    value={inviteName}
                    onChange={(e) => setInviteName(e.target.value)}
                    placeholder="Staff full name"
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                  />
                  <input
                    type="email"
                    required
                    value={inviteEmail}
                    onChange={(e) => setInviteEmail(e.target.value)}
                    placeholder="Staff Google/Email address"
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <select
                      value={inviteRole}
                      onChange={(e) => setInviteRole(e.target.value as 'staff' | 'admin')}
                      className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                    >
                      <option value="staff">Staff</option>
                      <option value="admin">Admin</option>
                    </select>
                    <input
                      type="text"
                      required
                      value={inviteDesig}
                      onChange={(e) => setInviteDesig(e.target.value)}
                      placeholder="Designation"
                      className="px-3 py-2 text-xs border border-slate-300 rounded-lg"
                    />
                  </div>
                  <button
                    type="submit"
                    className="w-full py-2.5 bg-[#0B1F3A] text-white text-xs font-semibold rounded-lg"
                  >
                    Save Staff Record
                  </button>
                </form>

                {invites.length > 0 && (
                  <div className="pt-4 border-t border-slate-200 space-y-2">
                    <p className="text-xs font-semibold text-slate-700">Onboarding Log</p>
                    {invites.map((inv) => (
                      <div
                        key={inv.inviteId}
                        className="flex items-center justify-between text-xs bg-slate-50 border border-slate-200 rounded-lg px-3 py-2"
                      >
                        <div>
                          <p className="font-semibold">{inv.fullName}</p>
                          <p className="text-slate-500">
                            {inv.email} · {inv.role}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={async () => {
                            await deleteDoc(doc(db, 'staffInvites', inv.inviteId));
                            await loadAll();
                          }}
                          className="text-rose-700 hover:underline"
                        >
                          Remove
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl overflow-hidden">
                <div className="p-4 border-b border-slate-200">
                  <h2 className="font-display text-base font-bold text-slate-900">
                    User &amp; Staff Role Directory
                  </h2>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                        <th className="py-3 px-4 font-semibold">Name &amp; Email</th>
                        <th className="py-3 px-4 font-semibold">Role</th>
                        <th className="py-3 px-4 font-semibold">Account Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {users.map((u) => (
                        <tr key={u.uid}>
                          <td className="py-3 px-4">
                            <p className="font-semibold text-slate-900">{u.fullName}</p>
                            <p className="text-slate-500">{u.email}</p>
                          </td>
                          <td className="py-3 px-4">
                            <select
                              value={u.role}
                              disabled={u.role === 'ceo' && profile?.role !== 'ceo'}
                              aria-label={`Role for ${u.email}`}
                              onChange={(e) => handleRoleChange(u, e.target.value as UserRole)}
                              className="px-2.5 py-1.5 border border-slate-300 rounded-lg bg-white text-xs"
                            >
                              <option value="citizen">Citizen</option>
                              <option value="staff">Staff</option>
                              <option value="admin">Admin</option>
                              {profile?.role === 'ceo' && <option value="ceo">CEO</option>}
                            </select>
                          </td>
                          <td className="py-3 px-4">
                            <button
                              type="button"
                              disabled={u.uid === firebaseUser?.uid}
                              onClick={() => handleToggleUserActive(u)}
                              className={`px-2.5 py-1 rounded border text-xs font-semibold ${
                                u.isActive
                                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                                  : 'bg-rose-50 border-rose-200 text-rose-800'
                              }`}
                            >
                              {u.isActive ? 'Active' : 'Suspended'}
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* TAB: MEDIA BANNERS & VIDEOS */}
          {tab === 'media' && isAdminOrCeo && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                <h2 className="font-display text-base font-bold text-slate-900">
                  Upload Website Banner or Video
                </h2>
                <form onSubmit={handleUploadBanner} className="space-y-3">
                  <input
                    type="text"
                    required
                    maxLength={VALIDATION_LIMITS.bannerTitleMax}
                    value={bannerTitle}
                    onChange={(e) => setBannerTitle(e.target.value)}
                    placeholder="Banner or video title"
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                  />
                  <textarea
                    rows={2}
                    maxLength={VALIDATION_LIMITS.bannerCaptionMax}
                    value={bannerCaption}
                    onChange={(e) => setBannerCaption(e.target.value)}
                    placeholder="Optional short caption..."
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                  />
                  <label className="block border border-dashed border-slate-300 rounded-lg p-4 text-center cursor-pointer hover:bg-slate-50">
                    <Upload className="w-5 h-5 text-[#0B1F3A] mx-auto mb-1" />
                    <span className="text-xs font-medium text-slate-700 block">
                      {bannerFile ? bannerFile.name : 'Select JPG, PNG, WEBP, MP4, or WEBM (Max 25 MB)'}
                    </span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp,video/mp4,video/webm"
                      onChange={(e) => setBannerFile(e.target.files?.[0] || null)}
                      className="hidden"
                    />
                  </label>
                  <button
                    type="submit"
                    disabled={uploadingMedia || !bannerFile}
                    className="w-full py-2.5 bg-[#0B1F3A] text-white text-xs font-semibold rounded-lg disabled:opacity-50"
                  >
                    {uploadingMedia ? 'Uploading Media...' : 'Upload & Publish'}
                  </button>
                </form>
              </div>

              <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                <h2 className="font-display text-base font-bold text-slate-900">
                  Published Website Media ({banners.length})
                </h2>
                {banners.length === 0 ? (
                  <p className="text-sm text-slate-500">No banners or videos uploaded yet.</p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {banners.map((b) => (
                      <div key={b.bannerId} className="border border-slate-200 rounded-xl overflow-hidden">
                        <div className="aspect-video bg-[#0B1F3A]">
                          {b.mediaType === 'video' ? (
                            <video src={b.mediaUrl} controls className="w-full h-full object-cover" />
                          ) : (
                            <img
                              src={b.mediaUrl}
                              alt={b.title}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover"
                            />
                          )}
                        </div>
                        <div className="p-3.5 space-y-2">
                          <p className="text-xs font-bold text-slate-900">{b.title}</p>
                          <div className="flex items-center justify-between text-xs">
                            <button
                              type="button"
                              onClick={async () => {
                                await updateDoc(doc(db, 'mediaBanners', b.bannerId), {
                                  isActive: !b.isActive,
                                  updatedAt: serverTimestamp(),
                                });
                                await loadAll();
                              }}
                              className="text-[#1E40AF] font-semibold hover:underline"
                            >
                              {b.isActive ? 'Visible (Click to Hide)' : 'Hidden (Click to Show)'}
                            </button>
                            <button
                              type="button"
                              onClick={async () => {
                                await deleteDoc(doc(db, 'mediaBanners', b.bannerId));
                                await loadAll();
                              }}
                              className="text-rose-700 hover:underline inline-flex items-center gap-1"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              Delete
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB: PUBLISH NOTICES */}
          {tab === 'notices' && isAdminOrCeo && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                <h2 className="font-display text-base font-bold text-slate-900">
                  Publish Official Notice
                </h2>
                <form onSubmit={handlePublishNotice} className="space-y-3">
                  <select
                    value={noticeCategory}
                    onChange={(e) => setNoticeCategory(e.target.value as NoticeRecord['category'])}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="Service Alert">Service Alert</option>
                    <option value="Highway Update">Highway Update</option>
                    <option value="KYC Circular">KYC Circular</option>
                    <option value="Office Notice">Office Notice</option>
                  </select>
                  <input
                    type="text"
                    required
                    maxLength={VALIDATION_LIMITS.noticeTitleMax}
                    value={noticeTitle}
                    onChange={(e) => setNoticeTitle(e.target.value)}
                    placeholder="Notice headline"
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                  />
                  <textarea
                    rows={4}
                    required
                    maxLength={VALIDATION_LIMITS.noticeBodyMax}
                    value={noticeBody}
                    onChange={(e) => setNoticeBody(e.target.value)}
                    placeholder="Write notice details for citizens..."
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                  />
                  <button
                    type="submit"
                    className="w-full py-2.5 bg-[#0B1F3A] text-white text-xs font-semibold rounded-lg"
                  >
                    Publish Notice
                  </button>
                </form>
              </div>

              <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl divide-y divide-slate-200">
                <div className="p-4">
                  <h2 className="font-display text-base font-bold text-slate-900">
                    All Notices ({notices.length})
                  </h2>
                </div>
                {notices.length === 0 ? (
                  <div className="p-6 text-sm text-slate-500">No notices published yet.</div>
                ) : (
                  notices.map((n) => (
                    <div key={n.noticeId} className="p-4 flex items-start justify-between gap-4">
                      <div className="space-y-1">
                        <p className="text-xs text-[#1E40AF] font-semibold">
                          {n.category} · {n.isActive ? 'Published' : 'Archived'}
                        </p>
                        <p className="text-sm font-bold text-slate-900">{n.title}</p>
                        <p className="text-xs text-slate-600">{n.body}</p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0 text-xs">
                        <button
                          type="button"
                          onClick={async () => {
                            await updateDoc(doc(db, 'notices', n.noticeId), {
                              isActive: !n.isActive,
                              updatedAt: serverTimestamp(),
                            });
                            await loadAll();
                          }}
                          className="px-2.5 py-1 border border-slate-300 rounded-lg"
                        >
                          {n.isActive ? 'Archive' : 'Publish'}
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            await deleteDoc(doc(db, 'notices', n.noticeId));
                            await loadAll();
                          }}
                          className="text-rose-700 hover:underline"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* TAB: REPORTS & PDF EXPORTS */}
          {tab === 'reports' && (
            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="font-display text-lg font-bold text-slate-900">
                    Operations Reports &amp; PDF Exports
                  </h2>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Export filtered real-time application records as formatted PDF or CSV.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={reportServiceFilter}
                    onChange={(e) => setReportServiceFilter(e.target.value)}
                    aria-label="Filter report by service"
                    className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="all">All 10 Services</option>
                    {SERVICES.map((s) => (
                      <option key={s.slug} value={s.slug}>
                        {s.title}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() =>
                      downloadOperationsReportPdf(
                        'Operations Applications Report',
                        reportApps,
                        reportServiceFilter === 'all' ? 'All Services' : reportServiceFilter
                      )
                    }
                    className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#0B1F3A] text-white text-xs font-semibold rounded-lg"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Export PDF Report
                  </button>
                  <button
                    type="button"
                    onClick={() => downloadApplicationsCsv(reportApps)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 border border-slate-300 text-xs font-semibold rounded-lg hover:bg-slate-50"
                  >
                    <FileSpreadsheet className="w-3.5 h-3.5" />
                    Export CSV
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
                <div className="border border-slate-200 rounded-lg p-4">
                  <span className="text-slate-500">Filtered Applications</span>
                  <p className="font-mono-tabular text-2xl font-bold mt-1">{reportApps.length}</p>
                </div>
                <div className="border border-slate-200 rounded-lg p-4">
                  <span className="text-slate-500">Submitted / In Review</span>
                  <p className="font-mono-tabular text-2xl font-bold text-[#1E40AF] mt-1">
                    {reportApps.filter((a) => ['submitted', 'in_review'].includes(a.status)).length}
                  </p>
                </div>
                <div className="border border-slate-200 rounded-lg p-4">
                  <span className="text-slate-500">Approved / Completed</span>
                  <p className="font-mono-tabular text-2xl font-bold text-emerald-700 mt-1">
                    {reportApps.filter((a) => ['approved', 'completed'].includes(a.status)).length}
                  </p>
                </div>
                <div className="border border-slate-200 rounded-lg p-4">
                  <span className="text-slate-500">Rejected</span>
                  <p className="font-mono-tabular text-2xl font-bold text-rose-700 mt-1">
                    {reportApps.filter((a) => a.status === 'rejected').length}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* TAB: MAINTENANCE MODE */}
          {tab === 'maintenance' && isAdminOrCeo && (
            <div className="bg-white border border-slate-200 rounded-xl p-6 max-w-2xl space-y-5">
              <div>
                <h2 className="font-display text-lg font-bold text-slate-900">
                  Website Maintenance Mode Control
                </h2>
                <p className="text-xs text-slate-600 mt-1">
                  When enabled, public pages and Citizen Login/Registration display the maintenance
                  notice while Staff, Admin, and CEO dashboards remain accessible.
                </p>
              </div>

              <form onSubmit={handleSaveMaintenance} className="space-y-4">
                <label className="flex items-center gap-3 p-4 border border-slate-200 rounded-xl cursor-pointer">
                  <input
                    type="checkbox"
                    checked={maintEnabled}
                    onChange={(e) => setMaintEnabledDraft(e.target.checked)}
                    className="w-4 h-4 accent-[#0B1F3A]"
                  />
                  <div>
                    <p className="text-sm font-semibold text-slate-900">
                      Enable Website Maintenance Mode
                    </p>
                    <p className="text-xs text-slate-500">
                      Current live status: {siteSettings.maintenanceMode ? 'Maintenance ON' : 'Live'}
                    </p>
                  </div>
                </label>

                <div>
                  <label htmlFor="maint-msg" className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Public Maintenance Message
                  </label>
                  <textarea
                    id="maint-msg"
                    rows={3}
                    maxLength={400}
                    value={maintMsg}
                    onChange={(e) => setMaintMsgDraft(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg"
                  />
                </div>

                <div>
                  <label htmlFor="maint-hours" className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Service Desk Support Hours
                  </label>
                  <input
                    id="maint-hours"
                    type="text"
                    maxLength={120}
                    value={supportHours}
                    onChange={(e) => setSupportHoursDraft(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg"
                  />
                </div>

                <button
                  type="submit"
                  className="px-5 py-2.5 bg-[#0B1F3A] text-white text-sm font-semibold rounded-lg hover:bg-[#132E53]"
                >
                  Save Site Configuration
                </button>
              </form>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
