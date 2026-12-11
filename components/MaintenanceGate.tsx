'use client';

import React from 'react';
import { Wrench, Phone, Mail, MapPin } from 'lucide-react';
import { useFirebase } from './FirebaseProvider';
import { BUSINESS_INFO } from '@/lib/constants';

export function MaintenanceGate({ children }: { children: React.ReactNode }) {
  const { siteSettings, profile, authReady } = useFirebase();

  const isPrivileged =
    profile && ['staff', 'admin', 'ceo'].includes(profile.role) && profile.isActive;

  if (authReady && siteSettings.maintenanceMode && !isPrivileged) {
    return (
      <div className="min-h-screen bg-[#0B1F3A] text-white flex items-center justify-center p-6">
        <div className="max-w-xl w-full bg-white text-slate-900 rounded-2xl p-8 sm:p-10 border border-slate-200">
          <div className="w-12 h-12 rounded-xl bg-[#0B1F3A] text-white flex items-center justify-center mb-6">
            <Wrench className="w-6 h-6" />
          </div>
          <p className="text-xs font-semibold text-[#1E40AF] mb-2">
            {BUSINESS_INFO.name} · Scheduled Maintenance
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 mb-4">
            Portal Temporarily Under Maintenance
          </h1>
          <p className="text-sm sm:text-base text-slate-600 leading-relaxed mb-8">
            {siteSettings.maintenanceMessage}
          </p>

          <div className="bg-slate-50 border border-slate-200 rounded-xl p-5 space-y-3 text-sm text-slate-700">
            <div className="flex items-start gap-2.5">
              <Phone className="w-4 h-4 text-[#0B1F3A] mt-0.5 shrink-0" />
              <span className="font-mono-tabular">
                {BUSINESS_INFO.phones.join(' / ')}
              </span>
            </div>
            <div className="flex items-start gap-2.5">
              <Mail className="w-4 h-4 text-[#0B1F3A] mt-0.5 shrink-0" />
              <span>{BUSINESS_INFO.email}</span>
            </div>
            <div className="flex items-start gap-2.5">
              <MapPin className="w-4 h-4 text-[#0B1F3A] mt-0.5 shrink-0" />
              <span>{BUSINESS_INFO.address}</span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
