'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Menu, X } from 'lucide-react';
import { useFirebase } from './FirebaseProvider';
import { BUSINESS_INFO } from '@/lib/constants';

export function SiteHeader() {
  const pathname = usePathname();
  const { firebaseUser, profile, authReady } = useFirebase();
  const [mobileOpen, setMobileOpen] = useState(false);

  const isStaff = profile && ['staff', 'admin', 'ceo'].includes(profile.role);
  const isCeo = profile?.role === 'ceo';

  const navItems = [
    { href: '/', label: 'Home' },
    { href: '/about', label: 'About Us' },
    { href: '/services', label: 'Services' },
    { href: '/contact', label: 'Contact Us' },
  ];

  // Only show internal dashboard links when already authenticated in those roles
  const ctaHref = !authReady
    ? '/login'
    : !firebaseUser
    ? '/login'
    : isCeo
    ? '/ceo'
    : isStaff
    ? '/admin'
    : '/dashboard';

  const ctaLabel = !authReady
    ? 'Citizen Portal'
    : !firebaseUser
    ? 'Citizen Portal'
    : isCeo
    ? 'CEO Console'
    : isStaff
    ? 'Admin Panel'
    : 'My Dashboard';

  return (
    <header className="sticky top-0 z-40 bg-[#0B1F3A] text-white border-b border-white/10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single text element wordmark */}
        <Link
          href="/"
          className="font-display text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80 rounded"
        >
          {BUSINESS_INFO.name}
        </Link>

        {/* Zone 2: 4 concise single-line nav links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-200"
        >
          {navItems.map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`whitespace-nowrap shrink-0 py-1 transition-colors border-b-2 ${
                  active
                    ? 'text-white border-white'
                    : 'text-slate-300 border-transparent hover:text-white hover:border-white/40'
                }`}
              >
                {item.label}
              </Link>
            );
          })}
          {firebaseUser && profile?.role === 'citizen' && (
            <Link
              href="/dashboard"
              className={`whitespace-nowrap shrink-0 py-1 transition-colors border-b-2 ${
                pathname === '/dashboard'
                  ? 'text-white border-white'
                  : 'text-slate-300 border-transparent hover:text-white hover:border-white/40'
              }`}
            >
              Applications
            </Link>
          )}
        </nav>

        {/* Zone 3: 1 primary action + mobile drawer toggle */}
        <div className="flex items-center gap-3 shrink-0">
          <Link
            href={ctaHref}
            className="hidden sm:inline-flex items-center justify-center px-4 py-2 text-xs font-semibold text-[#0B1F3A] bg-white rounded-lg hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0 min-h-[40px]"
          >
            {ctaLabel}
          </Link>
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            className="md:hidden inline-flex items-center justify-center w-11 h-11 rounded-lg text-white hover:bg-white/10 transition-colors"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="md:hidden bg-[#0B1F3A] border-t border-white/10 px-4 py-4 space-y-2">
          {navItems.map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={`block px-3 py-3 rounded-lg text-sm font-medium min-h-[44px] ${
                  active ? 'bg-white/10 text-white' : 'text-slate-200 hover:bg-white/5'
                }`}
              >
                {item.label}
              </Link>
            );
          })}
          <div className="pt-2 border-t border-white/10 flex flex-col gap-2">
            <Link
              href={ctaHref}
              onClick={() => setMobileOpen(false)}
              className="w-full text-center px-4 py-3 text-sm font-semibold text-[#0B1F3A] bg-white rounded-lg min-h-[44px]"
            >
              {ctaLabel}
            </Link>
            {!firebaseUser && (
              <Link
                href="/register"
                onClick={() => setMobileOpen(false)}
                className="w-full text-center px-4 py-3 text-sm font-medium text-white border border-white/25 rounded-lg min-h-[44px]"
              >
                Citizen Registration
              </Link>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
