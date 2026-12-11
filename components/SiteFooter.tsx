'use client';

import React from 'react';
import Link from 'next/link';
import { Phone, Mail, MapPin } from 'lucide-react';
import { BUSINESS_INFO, SERVICES } from '@/lib/constants';

export function SiteFooter() {
  return (
    <footer className="bg-[#0B1F3A] text-slate-300 border-t border-white/10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
          {/* Business Identity */}
          <div className="space-y-4">
            <h2 className="font-display text-lg font-bold text-white tracking-tight">
              {BUSINESS_INFO.name}
            </h2>
            <p className="text-sm text-slate-300 leading-relaxed">
              Customer-focused FASTag registration, KYC compliance, hotlist clearance, and highway
              support led by {BUSINESS_INFO.founder}.
            </p>
            <p className="text-xs text-slate-400">
              {BUSINESS_INFO.founderTitle} · {BUSINESS_INFO.founder}
            </p>
          </div>

          {/* Public Navigation */}
          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-white">Navigation</h3>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link href="/" className="hover:text-white transition-colors">
                  Home
                </Link>
              </li>
              <li>
                <Link href="/about" className="hover:text-white transition-colors">
                  About Us
                </Link>
              </li>
              <li>
                <Link href="/services" className="hover:text-white transition-colors">
                  All FASTag Services
                </Link>
              </li>
              <li>
                <Link href="/login" className="hover:text-white transition-colors">
                  Citizen Login
                </Link>
              </li>
              <li>
                <Link href="/register" className="hover:text-white transition-colors">
                  Citizen Registration
                </Link>
              </li>
              <li>
                <Link href="/contact" className="hover:text-white transition-colors">
                  Contact Us
                </Link>
              </li>
            </ul>
          </div>

          {/* Core Services */}
          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-white">Key Services</h3>
            <ul className="space-y-2.5 text-sm">
              {SERVICES.slice(0, 6).map((service) => (
                <li key={service.slug}>
                  <Link
                    href={`/services#${service.slug}`}
                    className="hover:text-white transition-colors"
                  >
                    {service.title}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact Details */}
          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-white">Sillod Service Office</h3>
            <div className="space-y-3 text-sm">
              <div className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                <span className="leading-relaxed">{BUSINESS_INFO.address}</span>
              </div>
              <div className="flex items-start gap-2.5">
                <Phone className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                <div className="font-mono-tabular">
                  {BUSINESS_INFO.phones.map((ph, idx) => (
                    <React.Fragment key={ph}>
                      <a href={`tel:+91${ph}`} className="hover:text-white transition-colors">
                        {ph}
                      </a>
                      {idx < BUSINESS_INFO.phones.length - 1 && (
                        <span className="text-slate-500 mx-1.5">/</span>
                      )}
                    </React.Fragment>
                  ))}
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <Mail className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                <a
                  href={`mailto:${BUSINESS_INFO.email}`}
                  className="hover:text-white transition-colors break-all"
                >
                  {BUSINESS_INFO.email}
                </a>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-12 pt-8 border-t border-white/10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-slate-400">
          <p>
            © {new Date().getFullYear()} {BUSINESS_INFO.name}. All rights reserved.
          </p>
          <p>Sillod, Maharashtra · Digital Citizen &amp; Highway Support Portal</p>
        </div>
      </div>
    </footer>
  );
}
