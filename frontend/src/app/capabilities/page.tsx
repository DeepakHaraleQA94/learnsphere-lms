'use client';

import React from 'react';
import Link from 'next/link';
import PublicNavbar from '@/components/layout/PublicNavbar';
import PublicFooter from '@/components/layout/PublicFooter';
import {
  Zap,
  ShieldCheck,
  Bot,
  Code2,
  Video,
  Award,
  Users,
  Database,
  Lock,
  Cpu,
  ArrowRight,
  CheckCircle2,
  Building2,
  Server,
  Layers,
  Sparkles,
  BarChart3,
  FileCheck
} from 'lucide-react';

export default function CapabilitiesPage() {
  const capabilities = [
    {
      icon: Bot,
      title: 'Conversational Voice AI Placement Interviewer',
      color: 'bg-purple-50 text-purple-600 border-purple-200',
      description: 'Real-time microphone analysis scoring verbal clarity, algorithmic depth, and communication cadence with 94/100 tier-1 tech company placement rubrics.',
      features: ['< 300ms Vocal Cadence Latency', 'Indian Accent Calibration', 'DSA & System Design Tracks', 'Instant Placement Scorecards']
    },
    {
      icon: Code2,
      title: 'Zero-Setup 6-Language Cloud Sandbox',
      color: 'bg-blue-50 text-blue-600 border-blue-200',
      description: 'Execute Python 3.12, Java 21, C++ 20, JavaScript, Go, and SQL directly in the browser with automated test case evaluation and memory usage benchmarking.',
      features: ['Micro-VM Container Isolation', 'Automated Faculty Test Suites', '256MB Heap Limit Enforcement', 'Sub-millisecond Compilation']
    },
    {
      icon: Video,
      title: 'Ultra-Low Latency Smart Classrooms',
      color: 'bg-amber-50 text-amber-600 border-amber-200',
      description: 'Synchronized live lecture streaming across IITs and NITs with integrated Google Meet / Zoom bridge, synchronized faculty slide decks, and live Q&A.',
      features: ['4K HD Faculty Camera Stream', 'Synchronized Lecture Slides', 'Live Moderated Q&A Chat', 'Auto Attendance Logging']
    },
    {
      icon: ShieldCheck,
      title: '100% Sovereign Multi-Tenant Data Isolation',
      color: 'bg-emerald-50 text-emerald-600 border-emerald-200',
      description: 'Strict database Row-Level Security (RLS) guaranteeing zero cross-campus data leakage with Indian sovereign cloud hosting and DPDP Act 2023 compliance.',
      features: ['Row-Level Security (RLS) Kernel', 'Custom Campus Subdomains', 'AES-256 Encryption at Rest', 'AICTE & NEP 2026 Aligned']
    },
    {
      icon: BarChart3,
      title: 'NEP 2026 Outcome-Based Education (OBE)',
      color: 'bg-rose-50 text-rose-600 border-rose-200',
      description: 'Automated Course Outcome (CO) and Program Outcome (PO) attainment calculation to produce instant, audit-ready NBA and NAAC accreditation reports.',
      features: ['Automated CO-PO Attainment', 'Continuous Student Evaluation', 'NBA/NAAC Audit Export', 'Batch Mastery Analytics']
    },
    {
      icon: Award,
      title: 'Verifiable Student Placement Passports',
      color: 'bg-teal-50 text-teal-600 border-teal-200',
      description: 'Cryptographically signed student accomplishment credentials including verified code compiler scores and voice AI mock interview evaluations.',
      features: ['Tamper-Proof Credential Hash', 'Direct Tier-1 Recruiter Pipeline', 'Verified Benchmark Percentile', 'One-Click Portfolio Sharing']
    }
  ];

  const systemSpecs = [
    { label: 'Concurrent Students Per Tenant', value: '10,000+' },
    { label: 'Average In-Country API Latency', value: '< 45ms' },
    { label: 'Platform Availability SLA', value: '99.99%' },
    { label: 'Compiler Execution Timeout', value: '5.0s Sandbox' },
    { label: 'Data Sovereignty Compliance', value: '100% Indian Cloud' },
    { label: 'Authentication Architecture', value: 'SAML 2.0 & SSO' }
  ];

  return (
    <div className="min-h-screen bg-[#FDFDFE] text-slate-900 flex flex-col font-sans selection:bg-amber-600 selection:text-white relative overflow-x-hidden">
      
      {/* Ambient Lighting */}
      <div className="absolute top-0 right-0 w-[600px] h-[600px] bg-gradient-to-bl from-amber-100/50 via-purple-100/30 to-transparent blur-3xl pointer-events-none -z-10" />
      <div className="absolute top-[500px] left-0 w-[550px] h-[550px] bg-gradient-to-tr from-blue-100/35 via-emerald-100/25 to-transparent blur-3xl pointer-events-none -z-10" />

      {/* Shared Executive Navbar */}
      <PublicNavbar />

      {/* HERO SECTION */}
      <section className="pt-10 sm:pt-14 pb-14 px-4 sm:px-6 lg:px-10 max-w-7xl mx-auto w-full">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          
          {/* Left Hero Content */}
          <div className="lg:col-span-6 space-y-6 text-left">
            <div className="inline-flex items-center gap-2 text-xs font-bold tracking-wide text-amber-950 bg-amber-50 px-3.5 py-1.5 rounded-full border border-amber-300 shadow-2xs">
              <Zap className="w-3.5 h-3.5 text-amber-600 animate-pulse" />
              <span>Full System Architecture & Academic Capabilities</span>
            </div>

            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black text-slate-950 tracking-tight leading-[1.12]">
              Architected for{' '}
              <span className="bg-gradient-to-r from-amber-600 via-orange-600 to-amber-500 bg-clip-text text-transparent">
                High-Performance
              </span>{' '}
              Engineering Education.
            </h1>

            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
              Explore the end-to-end technical capabilities that make IntelSkill the choice for India&apos;s leading engineering colleges. High-concurrency live lectures, sandboxed multi-language compilers, conversational speech AI, and sovereign multi-tenant architecture.
            </p>

            {/* Quick Metrics */}
            <div className="grid grid-cols-3 gap-3 pt-2">
              <div className="p-3.5 rounded-2xl bg-white border border-slate-200 shadow-2xs">
                <div className="text-xl font-black text-amber-600 font-mono">99.99%</div>
                <div className="text-[11px] text-slate-500 font-medium">Uptime Guarantee</div>
              </div>
              <div className="p-3.5 rounded-2xl bg-white border border-slate-200 shadow-2xs">
                <div className="text-xl font-black text-[#000080] font-mono">&lt; 45ms</div>
                <div className="text-[11px] text-slate-500 font-medium">National Latency</div>
              </div>
              <div className="p-3.5 rounded-2xl bg-white border border-slate-200 shadow-2xs">
                <div className="text-xl font-black text-emerald-600 font-mono">NEP 2026</div>
                <div className="text-[11px] text-slate-500 font-medium">AICTE Compliant</div>
              </div>
            </div>

            {/* CTAs */}
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Link
                href="/portal"
                className="px-6 py-3 rounded-xl bg-gradient-to-r from-amber-500 via-orange-500 to-amber-600 hover:from-amber-600 hover:to-orange-600 text-white font-bold text-xs sm:text-sm shadow-md shadow-amber-500/25 transition-all flex items-center gap-2 hover:scale-105"
              >
                <Zap className="w-4 h-4" />
                <span>Launch Campus Portal</span>
              </Link>
              <a
                href="#specs"
                className="px-6 py-3 rounded-xl bg-white hover:bg-slate-50 text-slate-800 font-bold text-xs sm:text-sm border border-slate-300 transition-all shadow-2xs flex items-center gap-2 hover:border-amber-400"
              >
                <Cpu className="w-4 h-4 text-amber-600" />
                <span>View System Specifications</span>
              </a>
            </div>
          </div>

          {/* Right Hero Visual Stage */}
          <div className="lg:col-span-6 relative">
            <div className="relative rounded-3xl border border-amber-200/80 bg-white/80 backdrop-blur-xl p-3 sm:p-4 shadow-2xl shadow-amber-950/10">
              <div className="relative rounded-2xl overflow-hidden aspect-[16/10] bg-slate-950 border border-slate-800 shadow-inner group">
                <img
                  src="/images/group_study_success.jpg"
                  alt="Graduating engineering students celebrating"
                  className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-700"
                />

                {/* Top Left Floating Status */}
                <div className="absolute top-3.5 left-3.5 px-3 py-1.5 rounded-full bg-slate-950/80 backdrop-blur-md border border-white/20 text-white text-[11px] font-mono flex items-center gap-2 shadow-lg">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                  <span>Enterprise Fleet Active • 45+ Institutions</span>
                </div>

                {/* Top Right Scorecard */}
                <div className="absolute top-3.5 right-3.5 p-2.5 sm:p-3 rounded-2xl bg-slate-950/85 backdrop-blur-xl border border-amber-400/40 text-white shadow-2xl flex items-center gap-2.5">
                  <Award className="w-4 h-4 text-amber-400" />
                  <div className="text-left">
                    <div className="text-[10px] font-bold text-amber-300 uppercase tracking-wide">Placement Rate</div>
                    <div className="text-xs font-black text-white">96.8% Success</div>
                  </div>
                </div>

                {/* Bottom Overlay Bar */}
                <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-slate-950/95 via-slate-950/70 to-transparent p-4 text-white flex items-center justify-between">
                  <div>
                    <div className="text-xs font-bold">Direct Recruiter Hiring Pipelines</div>
                    <div className="text-[11px] text-slate-300">Verified placement portfolios for Google, Microsoft, Amazon & TCS Labs</div>
                  </div>
                  <Link
                    href="/register"
                    className="px-3.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs shadow-md transition-all"
                  >
                    Register
                  </Link>
                </div>
              </div>
            </div>
          </div>

        </div>
      </section>

      {/* CORE CAPABILITIES GRID */}
      <section className="py-16 px-4 sm:px-6 lg:px-10 max-w-7xl mx-auto w-full border-t border-slate-200/80 space-y-8">
        <div>
          <div className="text-xs font-mono uppercase tracking-widest text-amber-700 font-semibold">
            [ Core Academic Capabilities ]
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-950 tracking-tight">
            Six Pillars of Academic Excellence
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Engineered to empower engineering educators, campus administrators, and B.Tech learners with cutting-edge tooling.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {capabilities.map((cap, idx) => {
            const Icon = cap.icon;
            return (
              <div
                key={idx}
                className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs hover:shadow-xl transition-all space-y-4 flex flex-col justify-between"
              >
                <div className="space-y-3">
                  <div className={`w-12 h-12 rounded-2xl flex items-center justify-center border ${cap.color}`}>
                    <Icon className="w-6 h-6" />
                  </div>

                  <h3 className="text-base font-bold text-slate-950 leading-snug">
                    {cap.title}
                  </h3>

                  <p className="text-xs text-slate-600 leading-relaxed">
                    {cap.description}
                  </p>

                  <div className="pt-2 border-t border-slate-100 space-y-1.5">
                    {cap.features.map((feat, fidx) => (
                      <div key={fidx} className="flex items-center gap-2 text-xs text-slate-700">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                        <span>{feat}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* TECHNICAL SYSTEM SPECIFICATIONS */}
      <section id="specs" className="py-16 px-4 sm:px-6 lg:px-10 max-w-7xl mx-auto w-full border-t border-slate-200/80 space-y-8">
        <div className="max-w-2xl space-y-2">
          <div className="text-xs font-mono uppercase tracking-widest text-amber-700 font-semibold">
            [ Enterprise Technical Benchmarks ]
          </div>
          <h2 className="text-2xl sm:text-3xl font-black text-slate-950 tracking-tight">
            System Performance Specifications
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
            Engineered to handle peak national campus workloads during campus placement seasons and university semester examinations.
          </p>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          {systemSpecs.map((spec, idx) => (
            <div key={idx} className="p-4 rounded-2xl bg-white border border-slate-200 shadow-2xs text-center space-y-1">
              <div className="text-lg sm:text-xl font-black text-amber-700 font-mono">
                {spec.value}
              </div>
              <div className="text-[11px] text-slate-500 font-medium leading-snug">
                {spec.label}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* FOOTER */}
      <PublicFooter />

    </div>
  );
}

