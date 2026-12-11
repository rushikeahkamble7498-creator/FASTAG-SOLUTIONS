'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { motion } from 'motion/react';
import {
  ArrowRight,
  Bell,
  CheckCircle2,
  FileText,
  MapPin,
  Phone,
  ShieldCheck,
  Truck,
} from 'lucide-react';
import { collection, getDocs, limit, orderBy, query, where } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import {
  BUSINESS_INFO,
  MediaBannerRecord,
  NoticeRecord,
  SERVICES,
  formatTimestamp,
} from '@/lib/constants';
import { SiteHeader } from './SiteHeader';
import { SiteFooter } from './SiteFooter';
import { MaintenanceGate } from './MaintenanceGate';
import { useFirebase } from './FirebaseProvider';
import heroHighwayImg from '@/src/assets/images/hero_highway_fastag_1797002058473.jpg';
import aboutOfficeImg from '@/src/assets/images/about_office_desk_1797002060354.jpg';
import windshieldTagImg from '@/src/assets/images/fastag_windshield_tag_1797002059125.jpg';

const CATEGORIES = [
  'All Services',
  'Issuance & Registration',
  'KYC & Compliance',
  'Account & Tag Lifecycle',
  'Disputes & Support',
] as const;

export function HomeClient() {
  const { firebaseUser } = useFirebase();
  const [selectedCategory, setSelectedCategory] = useState<string>('All Services');
  const [notices, setNotices] = useState<NoticeRecord[]>([]);
  const [banners, setBanners] = useState<MediaBannerRecord[]>([]);
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  useEffect(() => {
    let active = true;
    async function loadPublicContent() {
      try {
        const noticesQ = query(
          collection(db, 'notices'),
          where('isActive', '==', true),
          orderBy('createdAt', 'desc'),
          limit(5)
        );
        const noticesSnap = await getDocs(noticesQ);
        if (active) {
          setNotices(noticesSnap.docs.map((d) => d.data() as NoticeRecord));
        }
      } catch {
        // Public notices may be empty or require index until first notice is created
      }

      try {
        const bannersQ = query(
          collection(db, 'mediaBanners'),
          where('isActive', '==', true),
          orderBy('sortOrder', 'asc'),
          limit(6)
        );
        const bannersSnap = await getDocs(bannersQ);
        if (active) {
          setBanners(bannersSnap.docs.map((d) => d.data() as MediaBannerRecord));
        }
      } catch {
        // Optional banners
      }
    }
    loadPublicContent();
    return () => {
      active = false;
    };
  }, []);

  const filteredServices =
    selectedCategory === 'All Services'
      ? SERVICES
      : SERVICES.filter((s) => s.category === selectedCategory);

  return (
    <MaintenanceGate>
      <div className="min-h-screen flex flex-col bg-white text-slate-900">
        <SiteHeader />

        <main className="flex-1">
          {/* Hero Section */}
          <section className="bg-[#0B1F3A] text-white">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-20">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
                <motion.div
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.25 }}
                  className="lg:col-span-6 flex flex-col justify-center space-y-6"
                >
                  <p className="text-xs font-medium text-blue-200 tracking-wide">
                    Sillod, Maharashtra · Led by {BUSINESS_INFO.founder}
                  </p>
                  <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight text-white leading-[1.1] text-balance">
                    Reliable FASTag Registration, KYC &amp; Highway Support
                  </h1>
                  <p className="text-base sm:text-lg text-slate-200 leading-relaxed max-w-xl">
                    FASTAG SOLUTIONS helps vehicle owners and commercial fleet operators complete
                    new tag issuance, KYC updates, hotlist removal, replacements, and toll dispute
                    filings online with real-time tracking.
                  </p>

                  <div className="flex flex-wrap items-center gap-4 pt-2">
                    <Link
                      href={firebaseUser ? '/dashboard' : '/register'}
                      className="inline-flex items-center gap-2 px-6 py-3 bg-white text-[#0B1F3A] text-sm font-semibold rounded-lg hover:bg-slate-100 transition-colors min-h-[44px]"
                    >
                      {firebaseUser ? 'Open Citizen Dashboard' : 'Submit FASTag Application'}
                      <ArrowRight className="w-4 h-4" />
                    </Link>
                    <Link
                      href="/services"
                      className="inline-flex items-center gap-2 px-5 py-3 text-sm font-medium text-white border border-white/25 rounded-lg hover:bg-white/10 transition-colors min-h-[44px]"
                    >
                      View All 10 Services
                    </Link>
                  </div>

                  <div className="pt-4 border-t border-white/15 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-slate-300">
                    <span>10 Dedicated FASTag Services</span>
                    <span aria-hidden="true">·</span>
                    <span>Document Upload &amp; Receipt PDF</span>
                    <span aria-hidden="true">·</span>
                    <span>Direct Sillod Helpline</span>
                  </div>
                </motion.div>

                <motion.div
                  initial={{ opacity: 0, scale: 0.98 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 0.3 }}
                  className="lg:col-span-6 relative min-h-[280px] lg:min-h-[420px] rounded-2xl overflow-hidden border border-white/15 bg-[#132E53]"
                >
                  {!heroImgFailed ? (
                    <Image
                      src={heroHighwayImg}
                      alt="Indian multi-lane expressway electronic FASTag toll plaza at dusk"
                      fill
                      priority
                      referrerPolicy="no-referrer"
                      onError={() => setHeroImgFailed(true)}
                      className="object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center">
                      <Truck className="w-12 h-12 text-blue-200 mb-3" />
                      <p className="font-display text-lg font-semibold text-white">
                        {BUSINESS_INFO.name}
                      </p>
                      <p className="text-sm text-slate-300">
                        Expressway &amp; National Highway ETC Support
                      </p>
                    </div>
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0B1F3A]/85 via-[#0B1F3A]/20 to-transparent pointer-events-none" />
                  <div className="absolute bottom-5 left-5 right-5 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-100">
                    <span>NHAI &amp; Multi-Bank FASTag Support</span>
                    <span className="font-mono-tabular">
                      Helpline: {BUSINESS_INFO.phones[0]}
                    </span>
                  </div>
                </motion.div>
              </div>
            </div>
          </section>

          {/* Published Notices & Uploaded Media Banners (Real Data from Firestore) */}
          {(notices.length > 0 || banners.length > 0) && (
            <section className="bg-slate-50 border-b border-slate-200 py-12">
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
                {notices.length > 0 && (
                  <div>
                    <div className="flex items-center gap-2.5 mb-5">
                      <Bell className="w-5 h-5 text-[#0B1F3A]" />
                      <h2 className="font-display text-xl font-bold text-slate-900">
                        Official Service Notices
                      </h2>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                      {notices.map((n) => (
                        <article
                          key={n.noticeId}
                          className="bg-white border border-slate-200 rounded-xl p-5 space-y-2.5"
                        >
                          <div className="flex items-center gap-2 text-xs text-slate-500">
                            <span className="font-semibold text-[#1E40AF]">{n.category}</span>
                            <span aria-hidden="true">·</span>
                            <span>{formatTimestamp(n.createdAt)}</span>
                          </div>
                          <h3 className="font-display text-base font-semibold text-slate-900">
                            {n.title}
                          </h3>
                          <p className="text-sm text-slate-600 leading-relaxed">{n.body}</p>
                        </article>
                      ))}
                    </div>
                  </div>
                )}

                {banners.length > 0 && (
                  <div>
                    <h2 className="font-display text-xl font-bold text-slate-900 mb-5">
                      Updates &amp; Media Highlights
                    </h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      {banners.map((b) => (
                        <div
                          key={b.bannerId}
                          className="bg-white border border-slate-200 rounded-xl overflow-hidden"
                        >
                          <div className="aspect-video bg-[#0B1F3A] relative">
                            {b.mediaType === 'video' ? (
                              <video
                                src={b.mediaUrl}
                                controls
                                preload="metadata"
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <img
                                src={b.mediaUrl}
                                alt={b.title}
                                referrerPolicy="no-referrer"
                                className="w-full h-full object-cover"
                              />
                            )}
                          </div>
                          <div className="p-5">
                            <h3 className="font-display text-base font-semibold text-slate-900">
                              {b.title}
                            </h3>
                            {b.caption && (
                              <p className="text-sm text-slate-600 mt-1">{b.caption}</p>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </section>
          )}

          {/* Core Services Section */}
          <section className="py-16 lg:py-20 bg-white">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
                <div className="max-w-2xl space-y-3">
                  <p className="text-xs font-semibold text-[#1E40AF]">
                    Complete FASTag Assistance
                  </p>
                  <h2 className="font-display text-3xl sm:text-4xl font-bold text-slate-900 tracking-tight text-balance">
                    Ten Specialized Services for Private &amp; Commercial Vehicles
                  </h2>
                  <p className="text-base text-slate-600 leading-relaxed">
                    Select any service below to view required documents or submit your application
                    through our verified citizen portal.
                  </p>
                </div>

                {/* Interactive Filter Tabs */}
                <div className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-100 rounded-xl">
                  {CATEGORIES.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setSelectedCategory(cat)}
                      className={`px-3.5 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 min-h-[36px] ${
                        selectedCategory === cat
                          ? 'bg-[#0B1F3A] text-white'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredServices.map((service, idx) => (
                  <div
                    key={service.slug}
                    className={`bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between hover:border-[#0B1F3A]/40 transition-colors ${
                      idx === 0 && selectedCategory === 'All Services' ? 'md:col-span-2 lg:col-span-2 bg-slate-50/70' : ''
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-4 text-xs text-slate-500 mb-3">
                        <span className="font-mono-tabular font-semibold text-[#0B1F3A]">
                          {service.index}. {service.category}
                        </span>
                        <span>{service.requiredDocs.length} Docs</span>
                      </div>
                      <h3 className="font-display text-xl font-semibold text-slate-900 mb-2.5">
                        {service.title}
                      </h3>
                      <p className="text-sm text-slate-600 leading-relaxed mb-5">
                        {service.summary}
                      </p>
                    </div>

                    <div className="pt-4 border-t border-slate-200/80 flex items-center justify-between gap-4">
                      <span className="text-xs text-slate-500 truncate">
                        Docs: {service.requiredDocs.join(' · ')}
                      </span>
                      <Link
                        href={
                          firebaseUser
                            ? `/dashboard?service=${service.slug}`
                            : `/register?service=${service.slug}`
                        }
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0B1F3A] hover:text-[#1E40AF] whitespace-nowrap shrink-0"
                      >
                        Apply Now
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* How the Citizen Portal Works */}
          <section className="py-16 bg-slate-50 border-y border-slate-200">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
                <div className="lg:col-span-5 relative aspect-[4/3] rounded-2xl overflow-hidden border border-slate-200 bg-slate-200">
                  <Image
                    src={windshieldTagImg}
                    alt="FASTag RFID sticker mounted behind car rearview mirror"
                    fill
                    referrerPolicy="no-referrer"
                    className="object-cover"
                  />
                </div>
                <div className="lg:col-span-7 space-y-6">
                  <div>
                    <p className="text-xs font-semibold text-[#1E40AF] mb-2">
                      Transparent Citizen Workflow
                    </p>
                    <h2 className="font-display text-3xl font-bold text-slate-900 tracking-tight">
                      Four Structured Steps From Submission to Receipt
                    </h2>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                    <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-2">
                      <div className="flex items-center gap-2 text-[#0B1F3A] font-semibold text-sm">
                        <ShieldCheck className="w-4 h-4" />
                        <span>01. Register &amp; Verify</span>
                      </div>
                      <p className="text-sm text-slate-600 leading-relaxed">
                        Create your citizen account and verify your email and mobile contact details
                        for secure tracking.
                      </p>
                    </div>
                    <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-2">
                      <div className="flex items-center gap-2 text-[#0B1F3A] font-semibold text-sm">
                        <FileText className="w-4 h-4" />
                        <span>02. Upload KYC &amp; RC</span>
                      </div>
                      <p className="text-sm text-slate-600 leading-relaxed">
                        Submit your vehicle number, bank issuer, and clear scans of RC Book,
                        Aadhaar, PAN, or dispute proof.
                      </p>
                    </div>
                    <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-2">
                      <div className="flex items-center gap-2 text-[#0B1F3A] font-semibold text-sm">
                        <CheckCircle2 className="w-4 h-4" />
                        <span>03. Desk Verification</span>
                      </div>
                      <p className="text-sm text-slate-600 leading-relaxed">
                        Our Sillod service team reviews your application, updates status remarks,
                        and notifies you immediately.
                      </p>
                    </div>
                    <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-2">
                      <div className="flex items-center gap-2 text-[#0B1F3A] font-semibold text-sm">
                        <FileText className="w-4 h-4" />
                        <span>04. Download PDF Receipt</span>
                      </div>
                      <p className="text-sm text-slate-600 leading-relaxed">
                        Download your official FASTAG SOLUTIONS acknowledgement PDF anytime from
                        your citizen dashboard.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Leadership & Sillod Office Section */}
          <section className="py-16 lg:py-20 bg-white">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
                <div className="lg:col-span-6 flex flex-col justify-center space-y-5">
                  <p className="text-xs font-semibold text-[#1E40AF]">
                    About {BUSINESS_INFO.name}
                  </p>
                  <h2 className="font-display text-3xl font-bold text-slate-900 tracking-tight text-balance">
                    Customer-Focused FASTag Assistance Led by {BUSINESS_INFO.founder}
                  </h2>
                  <p className="text-base text-slate-600 leading-relaxed">
                    FASTAG SOLUTIONS is a customer-focused FASTag service business led by{' '}
                    <strong className="text-slate-900 font-semibold">{BUSINESS_INFO.founder}</strong>.
                    Our goal is to provide convenient, reliable, and professional FASTag-related
                    assistance to customers through online services and dedicated customer support.
                  </p>

                  <div className="bg-slate-50 border border-slate-200 rounded-xl p-6 space-y-3 text-sm">
                    <div className="flex items-start gap-3">
                      <MapPin className="w-4 h-4 text-[#0B1F3A] mt-0.5 shrink-0" />
                      <span className="text-slate-700">{BUSINESS_INFO.address}</span>
                    </div>
                    <div className="flex items-start gap-3">
                      <Phone className="w-4 h-4 text-[#0B1F3A] mt-0.5 shrink-0" />
                      <span className="font-mono-tabular text-slate-900 font-medium">
                        {BUSINESS_INFO.phones.join(' / ')}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-4 pt-1">
                    <Link
                      href="/about"
                      className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#0B1F3A] text-white text-sm font-medium rounded-lg hover:bg-[#132E53] transition-colors min-h-[44px]"
                    >
                      Read About Us
                    </Link>
                    <Link
                      href="/contact"
                      className="inline-flex items-center gap-2 px-5 py-2.5 border border-slate-300 text-slate-800 text-sm font-medium rounded-lg hover:bg-slate-50 transition-colors min-h-[44px]"
                    >
                      Contact Service Desk
                    </Link>
                  </div>
                </div>

                <div className="lg:col-span-6 relative min-h-[280px] lg:min-h-[380px] rounded-2xl overflow-hidden border border-slate-200 bg-slate-100">
                  <Image
                    src={aboutOfficeImg}
                    alt="FASTAG SOLUTIONS customer service and consultation desk"
                    fill
                    referrerPolicy="no-referrer"
                    className="object-cover"
                  />
                </div>
              </div>
            </div>
          </section>
        </main>

        <SiteFooter />
      </div>
    </MaintenanceGate>
  );
}
