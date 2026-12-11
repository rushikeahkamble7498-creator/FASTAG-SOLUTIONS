'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowRight, Search, FileCheck } from 'lucide-react';
import { SiteHeader } from '@/components/SiteHeader';
import { SiteFooter } from '@/components/SiteFooter';
import { MaintenanceGate } from '@/components/MaintenanceGate';
import { SERVICES } from '@/lib/constants';
import { useFirebase } from '@/components/FirebaseProvider';
import gantryImg from '@/src/assets/images/toll_gantry_evening_1797002059033.jpg';

const CATEGORIES = [
  'All Services',
  'Issuance & Registration',
  'KYC & Compliance',
  'Account & Tag Lifecycle',
  'Disputes & Support',
] as const;

export default function ServicesPage() {
  const { firebaseUser } = useFirebase();
  const [category, setCategory] = useState<string>('All Services');
  const [searchQuery, setSearchQuery] = useState('');

  const filtered = SERVICES.filter((s) => {
    const matchesCategory = category === 'All Services' || s.category === category;
    const q = searchQuery.trim().toLowerCase();
    const matchesSearch =
      !q ||
      s.title.toLowerCase().includes(q) ||
      s.summary.toLowerCase().includes(q) ||
      s.requiredDocs.some((d) => d.toLowerCase().includes(q));
    return matchesCategory && matchesSearch;
  });

  return (
    <MaintenanceGate>
      <div className="min-h-screen flex flex-col bg-white text-slate-900">
        <SiteHeader />

        <main className="flex-1">
          {/* Header Banner */}
          <section className="bg-[#0B1F3A] text-white py-14">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              <div className="lg:col-span-7 space-y-4">
                <p className="text-xs font-medium text-blue-200">
                  FASTAG SOLUTIONS Service Directory
                </p>
                <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-tight text-balance">
                  All 10 Official FASTag Assistance Services
                </h1>
                <p className="text-base text-slate-200 leading-relaxed max-w-2xl">
                  Review required KYC documents and submit your request online for New FASTag
                  Registration, KYC/Re-KYC updates, Hotlist Removal, Replacements, and Disputes.
                </p>
              </div>
              <div className="lg:col-span-5 relative aspect-[16/9] rounded-xl overflow-hidden border border-white/15 bg-[#132E53]">
                <Image
                  src={gantryImg}
                  alt="Highway toll gantry infrastructure at dawn"
                  fill
                  referrerPolicy="no-referrer"
                  className="object-cover"
                />
              </div>
            </div>
          </section>

          {/* Filter & Search Bar */}
          <section className="border-b border-slate-200 bg-slate-50 py-5">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-1.5">
                {CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategory(cat)}
                    className={`px-3.5 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 min-h-[38px] ${
                      category === cat
                        ? 'bg-[#0B1F3A] text-white'
                        : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              <div className="relative w-full lg:w-72">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search services or documents..."
                  aria-label="Search FASTag services"
                  className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0B1F3A]"
                />
              </div>
            </div>
          </section>

          {/* Service List */}
          <section className="py-14">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              {filtered.length === 0 ? (
                <div className="border border-slate-200 rounded-xl p-10 text-center space-y-3">
                  <p className="text-base font-medium text-slate-900">
                    No matching FASTag services found
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setCategory('All Services');
                      setSearchQuery('');
                    }}
                    className="px-4 py-2 text-sm font-medium bg-[#0B1F3A] text-white rounded-lg"
                  >
                    Reset Filters
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {filtered.map((service) => (
                    <article
                      key={service.slug}
                      id={service.slug}
                      className="bg-white border border-slate-200 rounded-xl p-6 sm:p-7 flex flex-col justify-between space-y-6"
                    >
                      <div className="space-y-3">
                        <div className="flex items-center justify-between text-xs text-slate-500">
                          <span className="font-mono-tabular font-semibold text-[#1E40AF]">
                            {service.index}. {service.category}
                          </span>
                          <span>{service.turnaroundNote}</span>
                        </div>
                        <h2 className="font-display text-xl font-bold text-slate-900">
                          {service.title}
                        </h2>
                        <p className="text-sm text-slate-600 leading-relaxed">
                          {service.summary}
                        </p>
                      </div>

                      <div className="space-y-4 pt-4 border-t border-slate-200">
                        <div>
                          <p className="text-xs font-semibold text-slate-700 mb-2 flex items-center gap-1.5">
                            <FileCheck className="w-3.5 h-3.5 text-[#0B1F3A]" />
                            <span>Required / Supporting Documents</span>
                          </p>
                          <p className="text-xs text-slate-600">
                            {service.requiredDocs.join(' · ')}
                          </p>
                        </div>

                        <div className="flex items-center justify-between gap-4">
                          <Link
                            href={
                              firebaseUser
                                ? `/dashboard?service=${service.slug}`
                                : `/register?service=${service.slug}`
                            }
                            className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#0B1F3A] text-white text-xs font-semibold rounded-lg hover:bg-[#132E53] transition-colors min-h-[40px]"
                          >
                            Apply for {service.title}
                            <ArrowRight className="w-3.5 h-3.5" />
                          </Link>
                          <Link
                            href="/contact"
                            className="text-xs font-medium text-slate-600 hover:text-[#0B1F3A]"
                          >
                            Ask Support
                          </Link>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </div>
          </section>
        </main>

        <SiteFooter />
      </div>
    </MaintenanceGate>
  );
}
