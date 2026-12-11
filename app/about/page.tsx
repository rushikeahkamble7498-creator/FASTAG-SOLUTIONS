'use client';

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowRight, MapPin, Phone, Mail, ShieldCheck, Users, FileCheck2 } from 'lucide-react';
import { SiteHeader } from '@/components/SiteHeader';
import { SiteFooter } from '@/components/SiteFooter';
import { MaintenanceGate } from '@/components/MaintenanceGate';
import { BUSINESS_INFO } from '@/lib/constants';
import aboutOfficeImg from '@/src/assets/images/about_office_desk_1797002060354.jpg';
import fleetCorridorImg from '@/src/assets/images/highway_fleet_corridor_1797002060658.jpg';

export default function AboutPage() {
  return (
    <MaintenanceGate>
      <div className="min-h-screen flex flex-col bg-white text-slate-900">
        <SiteHeader />

        <main className="flex-1">
          {/* Page Header */}
          <section className="bg-[#0B1F3A] text-white py-14 lg:py-20">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <p className="text-xs font-medium text-blue-200 mb-3">
                About {BUSINESS_INFO.name}
              </p>
              <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-tight max-w-3xl text-balance">
                Trusted FASTag Assistance for Everyday Commuters and Fleet Owners
              </h1>
              <p className="text-base sm:text-lg text-slate-200 max-w-2xl mt-4 leading-relaxed">
                FASTAG SOLUTIONS is a customer-focused FASTag service business led by{' '}
                {BUSINESS_INFO.founder}. Our goal is to provide convenient, reliable, and
                professional FASTag-related assistance to customers through online services and
                customer support.
              </p>
            </div>
          </section>

          {/* Founder & Service Philosophy */}
          <section className="py-16 bg-white">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
                <div className="lg:col-span-6 relative min-h-[300px] rounded-2xl overflow-hidden border border-slate-200 bg-slate-100">
                  <Image
                    src={aboutOfficeImg}
                    alt="FASTAG SOLUTIONS Sillod consultation desk"
                    fill
                    referrerPolicy="no-referrer"
                    className="object-cover"
                  />
                </div>

                <div className="lg:col-span-6 flex flex-col justify-center space-y-6">
                  <div>
                    <p className="text-xs font-semibold text-[#1E40AF] mb-2">
                      {BUSINESS_INFO.founderTitle}
                    </p>
                    <h2 className="font-display text-3xl font-bold text-slate-900">
                      {BUSINESS_INFO.founder}
                    </h2>
                  </div>

                  <p className="text-base text-slate-600 leading-relaxed">
                    Highway travelers frequently face stalled journeys due to incomplete KYC,
                    sudden hotlisting, windshield replacement without tag re-issuance, or incorrect
                    toll deductions. Under the leadership of {BUSINESS_INFO.founder}, FASTAG
                    SOLUTIONS bridges the gap between complex bank/NHAI portals and vehicle owners
                    across Sillod, Jalgaon Road, and regional Maharashtra corridors.
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
                    <div className="border border-slate-200 rounded-xl p-4">
                      <ShieldCheck className="w-5 h-5 text-[#0B1F3A] mb-2" />
                      <h3 className="text-sm font-semibold text-slate-900">Verified Process</h3>
                      <p className="text-xs text-slate-600 mt-1">
                        Proper RC, Aadhaar, and PAN checks before submission.
                      </p>
                    </div>
                    <div className="border border-slate-200 rounded-xl p-4">
                      <Users className="w-5 h-5 text-[#0B1F3A] mb-2" />
                      <h3 className="text-sm font-semibold text-slate-900">Personal Support</h3>
                      <p className="text-xs text-slate-600 mt-1">
                        Direct local desk assistance in Sillod and online tracking.
                      </p>
                    </div>
                    <div className="border border-slate-200 rounded-xl p-4">
                      <FileCheck2 className="w-5 h-5 text-[#0B1F3A] mb-2" />
                      <h3 className="text-sm font-semibold text-slate-900">Full Records</h3>
                      <p className="text-xs text-slate-600 mt-1">
                        Trackable reference numbers and downloadable PDF receipts.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Highway Operations & Contact Box */}
          <section className="py-16 bg-slate-50 border-t border-slate-200">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
                <div className="lg:col-span-6 space-y-5 flex flex-col justify-center">
                  <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
                    Visit or Reach Our Sillod Office
                  </h2>
                  <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                    Whether you manage a single family car or commercial transport vehicles along
                    the Jalgaon Road corridor, our team assists with every FASTag lifecycle stage.
                  </p>
                  <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4 text-sm">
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
                    <div className="flex items-start gap-3">
                      <Mail className="w-4 h-4 text-[#0B1F3A] mt-0.5 shrink-0" />
                      <span className="text-slate-700">{BUSINESS_INFO.email}</span>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-3">
                    <Link
                      href="/services"
                      className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#0B1F3A] text-white text-sm font-medium rounded-lg hover:bg-[#132E53] transition-colors min-h-[44px]"
                    >
                      Explore Our 10 Services
                      <ArrowRight className="w-4 h-4" />
                    </Link>
                    <Link
                      href="/contact"
                      className="inline-flex items-center gap-2 px-5 py-2.5 border border-slate-300 bg-white text-slate-800 text-sm font-medium rounded-lg hover:bg-slate-50 transition-colors min-h-[44px]"
                    >
                      Contact Us
                    </Link>
                  </div>
                </div>

                <div className="lg:col-span-6 relative min-h-[280px] rounded-2xl overflow-hidden border border-slate-200 bg-slate-200">
                  <Image
                    src={fleetCorridorImg}
                    alt="Passenger vehicles and transport fleets on Indian national highway"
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
