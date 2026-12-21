'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowUp, ShieldCheck, Heart } from 'lucide-react';

export default function PublicFooter() {
  const scrollToTop = () => {
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  return (
    <footer className="bg-slate-950 text-white border-t border-slate-800">
      <div className="max-w-7xl mx-auto px-6 lg:px-12 py-14">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-10">
          
          <div className="lg:col-span-2 space-y-4">
            <div className="flex items-center gap-3">
              <img
                src="/cloudwavetech-logo.svg"
                alt="CloudWaveTech"
                className="h-12 w-12 drop-shadow-md shrink-0"
              />
              <div>
                <div className="font-black text-white text-base tracking-tight font-sans">
                  CloudWaveTech
                </div>
                <div className="text-[11px] text-cyan-400 font-mono tracking-wide">
                  Cloud &nbsp;•&nbsp; Technology Solutions
                </div>
              </div>
            </div>

            <p className="text-xs text-slate-400 leading-relaxed max-w-sm">
              Enterprise Multi-Tenant Learning Management Infrastructure powering Indian universities and premier technical institutes with 100% data sovereignty, voice AI mock interviews, and zero-setup cloud compiler sandboxes.
            </p>

            <div className="flex items-center gap-2 p-2.5 rounded-lg bg-slate-900 border border-slate-800 text-xs w-fit">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span className="text-slate-300 font-medium">National Academic Grid: 100% Isolated & Sovereign</span>
            </div>
          </div>

          <div className="space-y-3">
            <h4 className="text-xs font-bold text-white uppercase tracking-wider font-mono">Platform</h4>
            <ul className="space-y-2 text-xs text-slate-400">
              <li><Link href="/classrooms" className="hover:text-amber-400 transition-colors">Live Classrooms (HD)</Link></li>
              <li><Link href="/ai-interview" className="hover:text-amber-400 transition-colors">AI Mock Interview Engine</Link></li>
              <li><Link href="/sandbox" className="hover:text-amber-400 transition-colors">6-Language Cloud Sandbox</Link></li>
              <li><Link href="/institutes" className="hover:text-amber-400 transition-colors">Member Institutions</Link></li>
              <li><Link href="/capabilities" className="hover:text-amber-400 transition-colors">System Capabilities</Link></li>
            </ul>
          </div>

          <div className="space-y-3">
            <h4 className="text-xs font-bold text-white uppercase tracking-wider font-mono">Workspaces</h4>
            <ul className="space-y-2 text-xs text-slate-400">
              <li><Link href="/login?role=STUDENT" className="hover:text-white transition-colors">Student Learning Hub</Link></li>
              <li><Link href="/login?role=TUTOR" className="hover:text-white transition-colors">Faculty Portal</Link></li>
              <li><Link href="/login?role=INSTITUTE_ADMIN" className="hover:text-white transition-colors">Campus Admin Console</Link></li>
              <li><Link href="/login?role=SUPER_ADMIN" className="hover:text-white transition-colors">Super Admin Console</Link></li>
            </ul>
          </div>

          <div className="space-y-3">
            <h4 className="text-xs font-bold text-white uppercase tracking-wider font-mono">Access</h4>
            <ul className="space-y-2 text-xs text-slate-400">
              <li><Link href="/login" className="hover:text-white transition-colors">Student & Faculty Sign In</Link></li>
              <li><Link href="/register" className="hover:text-white transition-colors">Register Campus Account</Link></li>
              <li><Link href="/portal" className="text-amber-400 hover:text-amber-300 transition-colors">Launch Campus Portal</Link></li>
            </ul>
          </div>

        </div>

        <div className="mt-12 pt-8 border-t border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <div className="flex flex-wrap items-center gap-3">
            <span>© 2026 CloudWaveTech. All rights reserved.</span>
            <span>•</span>
            <span>IIT Bombay • IIT Delhi • BITS Pilani • IISc Bangalore Network</span>
            <span>•</span>
            <span>NEP 2026 & AICTE Aligned</span>
          </div>

          <button
            onClick={scrollToTop}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-300 transition-colors cursor-pointer"
          >
            <ArrowUp className="w-3.5 h-3.5" />
            <span>Back to Top</span>
          </button>
        </div>
      </div>
    </footer>
  );
}


