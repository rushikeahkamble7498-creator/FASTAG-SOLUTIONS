'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { collection, getDocs, limit, orderBy, query } from 'firebase/firestore';
import {
  Activity,
  ArrowRight,
  Download,
  LogOut,
  RefreshCw,
  ShieldAlert,
  TrendingUp,
  Users,
} from 'lucide-react';
import { db } from '@/lib/firebase';
import { handleFirestoreError, OperationType } from '@/lib/firestoreErrors';
import { useFirebase } from '@/components/FirebaseProvider';
import {
  AuditLogRecord,
  BUSINESS_INFO,
  ContactInquiryRecord,
  FastagApplicationRecord,
  SERVICES,
  STATUS_CONFIG,
  UserProfileRecord,
  formatTimestamp,
} from '@/lib/constants';
import { downloadOperationsReportPdf } from '@/lib/pdfExport';

export default function CeoDashboardPage() {
  const router = useRouter();
  const { firebaseUser, profile, authReady, siteSettings, logout } = useFirebase();

  const [applications, setApplications] = useState<FastagApplicationRecord[]>([]);
  const [users, setUsers] = useState<UserProfileRecord[]>([]);
  const [inquiries, setInquiries] = useState<ContactInquiryRecord[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogRecord[]>([]);
  const [loading, setLoading] = useState(true);

  const isCeo =
    authReady &&
    firebaseUser &&
    profile &&
    profile.isActive &&
    profile.role === 'ceo';

  const loadExecutiveData = useCallback(async () => {
    if (!isCeo) return;
    try {
      const [appsSnap, usersSnap, inqSnap, auditSnap] = await Promise.all([
        getDocs(query(collection(db, 'applications'), orderBy('createdAt', 'desc'), limit(200))),
        getDocs(query(collection(db, 'users'), orderBy('createdAt', 'desc'), limit(200))),
        getDocs(query(collection(db, 'contactInquiries'), orderBy('createdAt', 'desc'), limit(100))),
        getDocs(query(collection(db, 'auditLogs'), orderBy('createdAt', 'desc'), limit(40))),
      ]);

      setApplications(appsSnap.docs.map((d) => d.data() as FastagApplicationRecord));
      setUsers(usersSnap.docs.map((d) => d.data() as UserProfileRecord));
      setInquiries(inqSnap.docs.map((d) => d.data() as ContactInquiryRecord));
      setAuditLogs(auditSnap.docs.map((d) => d.data() as AuditLogRecord));
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'ceo_dashboard');
    } finally {
      setLoading(false);
    }
  }, [isCeo]);

  useEffect(() => {
    if (!isCeo) return;
    let cancelled = false;
    Promise.all([
      getDocs(query(collection(db, 'applications'), orderBy('createdAt', 'desc'), limit(200))),
      getDocs(query(collection(db, 'users'), orderBy('createdAt', 'desc'), limit(200))),
      getDocs(query(collection(db, 'contactInquiries'), orderBy('createdAt', 'desc'), limit(100))),
      getDocs(query(collection(db, 'auditLogs'), orderBy('createdAt', 'desc'), limit(40))),
    ])
      .then(([appsSnap, usersSnap, inqSnap, auditSnap]) => {
        if (cancelled) return;
        setApplications(appsSnap.docs.map((d) => d.data() as FastagApplicationRecord));
        setUsers(usersSnap.docs.map((d) => d.data() as UserProfileRecord));
        setInquiries(inqSnap.docs.map((d) => d.data() as ContactInquiryRecord));
        setAuditLogs(auditSnap.docs.map((d) => d.data() as AuditLogRecord));
      })
      .catch((err) => {
        if (!cancelled) handleFirestoreError(err, OperationType.LIST, 'ceo_dashboard');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [isCeo]);

  if (!authReady) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center text-sm text-slate-600">
        Verifying Executive Session...
      </div>
    );
  }

  if (!isCeo) {
    return (
      <div className="min-h-screen bg-[#0B1F3A] text-white flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white text-slate-900 rounded-2xl p-8 text-center space-y-4">
          <ShieldAlert className="w-10 h-10 text-rose-700 mx-auto" />
          <h1 className="font-display text-xl font-bold">CEO Executive Access Only</h1>
          <p className="text-sm text-slate-600">
            This executive console is restricted to {BUSINESS_INFO.name} CEO leadership.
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

  const citizens = users.filter((u) => u.role === 'citizen');
  const staffMembers = users.filter((u) => ['staff', 'admin', 'ceo'].includes(u.role));
  const completedCount = applications.filter((a) =>
    ['approved', 'completed'].includes(a.status)
  ).length;
  const pendingCount = applications.filter((a) =>
    ['submitted', 'in_review', 'action_required'].includes(a.status)
  ).length;
  const completionRate =
    applications.length > 0 ? Math.round((completedCount / applications.length) * 100) : 0;

  const serviceBreakdown = SERVICES.map((svc) => ({
    title: svc.title,
    count: applications.filter((a) => a.serviceSlug === svc.slug).length,
  })).sort((a, b) => b.count - a.count);

  const maxSvcCount = Math.max(1, ...serviceBreakdown.map((s) => s.count));

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Executive Header */}
      <header className="bg-[#0B1F3A] text-white border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-blue-200">
              {BUSINESS_INFO.name} · Executive Oversight
            </p>
            <h1 className="font-display text-2xl font-bold">
              CEO Dashboard — {profile.fullName}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={loadExecutiveData}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-white/25 text-white text-xs font-medium rounded-lg hover:bg-white/10"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Refresh
            </button>
            <button
              type="button"
              onClick={() =>
                downloadOperationsReportPdf(
                  'Executive Summary Report',
                  applications,
                  'Company-Wide All Services'
                )
              }
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white text-[#0B1F3A] text-xs font-semibold rounded-lg hover:bg-slate-100"
            >
              <Download className="w-3.5 h-3.5" />
              Executive PDF
            </button>
            <Link
              href="/admin"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-blue-600 text-white text-xs font-semibold rounded-lg hover:bg-blue-700"
            >
              Open Admin Panel
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
            <button
              type="button"
              onClick={async () => {
                await logout();
                router.replace('/');
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-white/25 text-white text-xs font-medium rounded-lg hover:bg-white/10"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sign Out
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        {/* Executive KPI Grid */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="text-xs font-medium text-slate-500">Registered Citizens</p>
            <p className="font-mono-tabular text-3xl font-bold text-slate-900 mt-2">
              {loading ? '—' : citizens.length}
            </p>
            <p className="text-xs text-slate-500 mt-1">
              {citizens.filter((c) => c.emailVerified).length} email verified
            </p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="text-xs font-medium text-slate-500">Total Applications</p>
            <p className="font-mono-tabular text-3xl font-bold text-[#0B1F3A] mt-2">
              {loading ? '—' : applications.length}
            </p>
            <p className="text-xs text-slate-500 mt-1">
              {pendingCount} pending · {completedCount} approved/completed
            </p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="text-xs font-medium text-slate-500">Approval &amp; Completion Rate</p>
            <p className="font-mono-tabular text-3xl font-bold text-emerald-700 mt-2">
              {loading ? '—' : `${completionRate}%`}
            </p>
            <p className="text-xs text-slate-500 mt-1">
              Open inquiries: {inquiries.filter((i) => i.status !== 'resolved').length}
            </p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="text-xs font-medium text-slate-500">Personnel &amp; Portal Status</p>
            <p className="font-mono-tabular text-3xl font-bold text-slate-900 mt-2">
              {loading ? '—' : staffMembers.length}
            </p>
            <p className="text-xs text-slate-500 mt-1">
              Portal: {siteSettings.maintenanceMode ? 'Maintenance Mode' : 'Live Public'}
            </p>
          </div>
        </section>

        {/* Service Demand & Status Breakdown */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-[#0B1F3A]" />
                <h2 className="font-display text-lg font-bold text-slate-900">
                  Service-Wise Application Demand
                </h2>
              </div>
              <span className="text-xs text-slate-500">Live Firestore Counts</span>
            </div>

            <div className="space-y-3">
              {serviceBreakdown.map((item) => (
                <div key={item.title} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-800">{item.title}</span>
                    <span className="font-mono-tabular font-semibold text-slate-900">
                      {item.count}
                    </span>
                  </div>
                  <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#0B1F3A] rounded-full transition-all"
                      style={{
                        width: `${item.count === 0 ? 0 : Math.max(4, (item.count / maxSvcCount) * 100)}%`,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-5">
            <div className="flex items-center gap-2">
              <Users className="w-5 h-5 text-[#0B1F3A]" />
              <h2 className="font-display text-lg font-bold text-slate-900">
                Pipeline &amp; Leadership Team
              </h2>
            </div>

            <div className="divide-y divide-slate-200 text-xs">
              {Object.entries(STATUS_CONFIG).map(([key, cfg]) => {
                const count = applications.filter((a) => a.status === key).length;
                return (
                  <div key={key} className="py-2.5 flex items-center justify-between">
                    <span className="font-medium text-slate-700">{cfg.label}</span>
                    <span className="font-mono-tabular font-bold text-slate-900">{count}</span>
                  </div>
                );
              })}
            </div>

            <div className="pt-3 border-t border-slate-200 space-y-2">
              <p className="text-xs font-semibold text-slate-900">
                Active Staff, Admin &amp; CEO Accounts
              </p>
              {staffMembers.map((m) => (
                <div
                  key={m.uid}
                  className="flex items-center justify-between text-xs bg-slate-50 border border-slate-200 rounded-lg px-3 py-2"
                >
                  <div>
                    <p className="font-semibold text-slate-900">{m.fullName}</p>
                    <p className="text-slate-500">{m.email}</p>
                  </div>
                  <span className="font-mono-tabular font-semibold uppercase text-[#0B1F3A]">
                    {m.role}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Immutable Audit Logs */}
        <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="p-5 border-b border-slate-200 flex items-center gap-2">
            <Activity className="w-5 h-5 text-[#0B1F3A]" />
            <h2 className="font-display text-lg font-bold text-slate-900">
              Recent Operational Audit Trail
            </h2>
          </div>
          {auditLogs.length === 0 ? (
            <div className="p-8 text-sm text-slate-500 text-center">
              No administrative actions recorded yet. Actions taken in the Admin Panel appear here
              automatically.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                    <th className="py-3 px-4 font-semibold">Timestamp</th>
                    <th className="py-3 px-4 font-semibold">Actor</th>
                    <th className="py-3 px-4 font-semibold">Action</th>
                    <th className="py-3 px-4 font-semibold">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {auditLogs.map((log) => (
                    <tr key={log.logId}>
                      <td className="py-3 px-4 font-mono-tabular text-slate-500 whitespace-nowrap">
                        {formatTimestamp(log.createdAt)}
                      </td>
                      <td className="py-3 px-4">
                        <span className="font-semibold text-slate-900">{log.actorName}</span>{' '}
                        <span className="text-slate-500">({log.actorRole})</span>
                      </td>
                      <td className="py-3 px-4 font-semibold text-[#0B1F3A]">{log.action}</td>
                      <td className="py-3 px-4 text-slate-600">{log.details}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
