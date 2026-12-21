'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useLMS } from '@/lib/store';
import {
  ArrowRight,
  UserCheck,
  LogOut,
  Menu,
  X,
  Sparkles,
  Video,
  Bot,
  Code2,
  Building2,
  Zap,
  LogIn,
  UserPlus
} from 'lucide-react';

export default function PublicNavbar() {
  const pathname = usePathname();
  const { isLoggedIn, currentUser, logoutUser } = useLMS();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navItems = [
    {
      label: 'Classrooms',
      href: '/classrooms',
      dotColor: 'bg-amber-500',
      activeBorder: 'bg-amber-500',
      icon: Video
    },
    {
      label: 'AI Interview',
      href: '/ai-interview',
      dotColor: 'bg-purple-500',
      activeBorder: 'bg-purple-500',
      icon: Bot
    },
    {
      label: 'Cloud Sandbox',
      href: '/sandbox',
      dotColor: 'bg-blue-500',
      activeBorder: 'bg-blue-500',
      icon: Code2
    },
    {
      label: 'Institutes',
      href: '/institutes',
      dotColor: 'bg-emerald-500',
      activeBorder: 'bg-emerald-500',
      icon: Building2
    },
    {
      label: 'Capabilities',
      href: '/capabilities',
      dotColor: 'bg-amber-400',
      activeBorder: 'bg-slate-900',
      icon: Zap
    }
  ];

  return (
    <header className="sticky top-0 z-50 w-full bg-white/95 backdrop-blur-2xl border-b border-slate-200/90 shadow-sm transition-all">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between gap-3">
        
        {/* Brand Logo */}
        <Link href="/" className="flex items-center gap-3.5 group shrink-0">
          <div className="relative shrink-0">
            <img
              src="/cloudwavetech-logo.svg"
              alt="CloudWaveTech"
              className="h-11 w-11 drop-shadow-sm group-hover:scale-110 transition-transform duration-300"
            />
            <span className="absolute -top-1 -right-1 w-3 h-3 rounded-full bg-emerald-400 border-2 border-white animate-pulse shadow-sm" />
          </div>

          {/* Brand Text */}
          <div className="flex flex-col text-left">
            <div className="flex items-center gap-2">
              <span className="font-black text-2xl tracking-tight text-slate-900 group-hover:text-blue-600 transition-colors font-sans">
                IntelSkill
              </span>
              <span className="text-[10px] font-bold tracking-widest px-2 py-0.5 rounded-full bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-mono uppercase hidden sm:inline-block shadow-xs">
                TECH PLATFORM
              </span>
            </div>
            <span className="text-[11px] font-semibold text-slate-400 tracking-wide font-mono hidden md:block">
              Cloud. Connect. Innovate.
            </span>
          </div>
        </Link>

        {/* ULTRA-COMPACT SLIM FLOATING DECK (Leaves plenty of room for Sign In & Register) */}
        <nav className="hidden lg:flex items-center gap-1 p-1 rounded-2xl bg-slate-100/80 backdrop-blur-xl border border-slate-200/90 shadow-inner">
          {navItems.map((item) => {
            const isActive = pathname === item.href;
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`relative px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all duration-200 flex items-center gap-2 group ${
                  isActive
                    ? 'bg-white text-slate-950 shadow-[0_2px_10px_rgba(0,0,0,0.08)] border border-slate-200/90 scale-[1.02]'
                    : 'text-slate-600 hover:text-slate-950 hover:bg-white/60'
                }`}
              >
                {/* Indicator Dot */}
                <span className={`w-2 h-2 rounded-full transition-all ${
                  isActive ? `${item.dotColor} animate-pulse ring-2 ring-slate-100` : 'bg-slate-300 group-hover:bg-slate-500'
                }`} />

                <span className="tracking-tight whitespace-nowrap">{item.label}</span>

                {/* Active Indicator Underline */}
                {isActive && (
                  <span className={`absolute bottom-0 inset-x-2.5 h-[2px] rounded-full ${item.activeBorder}`} />
                )}
              </Link>
            );
          })}
        </nav>

        {/* AUTH BUTTONS: LOGGED IN vs LOGGED OUT */}
        <div className="flex items-center gap-2 sm:gap-2.5 shrink-0 z-20">
          {isLoggedIn ? (
            <div className="flex items-center gap-2 sm:gap-3">
              {/* User Identity Chip */}
              <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs">
                {currentUser.avatar ? (
                  <img
                    src={currentUser.avatar}
                    alt={currentUser.firstName}
                    className="w-6 h-6 rounded-full object-cover border border-slate-300"
                  />
                ) : (
                  <div className="w-6 h-6 rounded-full bg-blue-600 text-white flex items-center justify-center text-[10px] font-bold">
                    {currentUser.firstName?.[0] || 'U'}
                  </div>
                )}
                <div className="text-left leading-tight">
                  <div className="font-bold text-slate-800 text-[11px] truncate max-w-[100px]">
                    {currentUser.firstName}
                  </div>
                  <div className="text-[9px] text-blue-600 font-extrabold uppercase">
                    {currentUser.role.replace('_', ' ')}
                  </div>
                </div>
              </div>

              {/* Portal Dashboard Button */}
              <Link
                href="/portal"
                className="px-4 py-2 sm:py-2.5 rounded-xl text-xs sm:text-sm font-extrabold bg-gradient-to-r from-blue-600 via-indigo-600 to-blue-700 hover:from-blue-700 hover:to-indigo-700 text-white shadow-md shadow-blue-500/25 transition-all flex items-center gap-1.5 hover:scale-105 active:scale-95"
              >
                <UserCheck className="w-3.5 h-3.5 text-amber-300" />
                <span>My Portal</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>

              {/* Sign Out Button */}
              <button
                onClick={logoutUser}
                className="p-2 sm:px-3 sm:py-2 rounded-xl text-xs font-bold text-slate-600 hover:text-red-600 bg-white hover:bg-red-50 border border-slate-200 transition-colors flex items-center gap-1 cursor-pointer"
                title="Sign out of account"
              >
                <LogOut className="w-3.5 h-3.5 text-slate-500 hover:text-red-600" />
                <span className="hidden sm:inline">Sign Out</span>
              </button>
            </div>
          ) : (
            <>
              {/* 1. SIGN IN BUTTON */}
              <Link
                href="/login"
                className="px-3.5 sm:px-4 py-2 rounded-xl text-xs sm:text-sm font-extrabold text-slate-800 hover:text-amber-700 bg-white hover:bg-amber-50/80 transition-all border border-slate-300 shadow-2xs flex items-center gap-1.5"
              >
                <LogIn className="w-3.5 h-3.5 text-slate-600" />
                <span>Sign In</span>
              </Link>

              {/* 2. REGISTER BUTTON (VIBRANT & UNMISSABLE) */}
              <Link
                href="/register"
                className="px-4 sm:px-5 py-2 sm:py-2.5 rounded-xl text-xs sm:text-sm font-extrabold bg-gradient-to-r from-amber-500 via-orange-500 to-amber-600 hover:from-amber-600 hover:to-orange-600 text-white shadow-md shadow-amber-500/30 transition-all flex items-center gap-1.5 hover:scale-105 active:scale-95"
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>Register</span>
                <ArrowRight className="w-3.5 h-3.5 stroke-[2.5]" />
              </Link>
            </>
          )}

          {/* Mobile Hamburger Button */}
          <div className="flex lg:hidden items-center ml-1">
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 rounded-xl border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
              aria-label="Toggle navigation menu"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

      </div>

      {/* Mobile Drawer Menu */}
      {mobileMenuOpen && (
        <div className="lg:hidden border-t border-slate-200 bg-white/95 backdrop-blur-2xl px-4 py-4 space-y-2 shadow-xl animate-in slide-in-from-top-2">
          {navItems.map((item) => {
            const isActive = pathname === item.href;
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileMenuOpen(false)}
                className={`flex items-center justify-between px-4 py-3 rounded-2xl text-sm font-bold transition-all ${
                  isActive
                    ? 'bg-slate-950 text-white shadow-sm'
                    : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                <div className="flex items-center gap-3">
                  <span className={`w-2.5 h-2.5 rounded-full ${item.dotColor}`} />
                  <span>{item.label}</span>
                </div>
                <Icon className="w-4 h-4 text-slate-400" />
              </Link>
            );
          })}

          <div className="pt-4 border-t border-slate-200">
            {isLoggedIn ? (
              <div className="space-y-2">
                <Link
                  href="/portal"
                  onClick={() => setMobileMenuOpen(false)}
                  className="w-full flex items-center justify-center gap-2 py-3 rounded-xl text-xs font-bold bg-blue-600 text-white shadow-md shadow-blue-500/20"
                >
                  <UserCheck className="w-4 h-4 text-amber-300" />
                  <span>Open {currentUser.firstName}'s Portal</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <button
                  onClick={() => {
                    setMobileMenuOpen(false);
                    logoutUser();
                  }}
                  className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs font-bold text-red-600 bg-red-50 hover:bg-red-100 transition-colors"
                >
                  <LogOut className="w-4 h-4 text-red-500" />
                  <span>Sign Out</span>
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2.5">
                <Link
                  href="/login"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center justify-center gap-1.5 py-3 rounded-xl text-xs font-bold text-slate-800 bg-white border border-slate-300 hover:bg-slate-50 transition-colors shadow-2xs"
                >
                  <LogIn className="w-3.5 h-3.5" />
                  <span>Sign In</span>
                </Link>
                <Link
                  href="/register"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center justify-center gap-1.5 py-3 rounded-xl text-xs font-bold bg-gradient-to-r from-amber-500 to-orange-600 text-white shadow-md shadow-amber-500/25 transition-all"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>Register</span>
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}



