'use client';

import React, { useState, useRef } from 'react';
import Link from 'next/link';
import { useLMS } from '@/lib/store';
import PublicNavbar from '@/components/layout/PublicNavbar';
import PublicFooter from '@/components/layout/PublicFooter';
import {
  ArrowRight,
  Code2,
  Bot,
  Video,
  Building2,
  ShieldCheck,
  CheckCircle2,
  Play,
  Pause,
  Volume2,
  VolumeX,
  GraduationCap,
  Briefcase,
  UserCheck,
  LogOut,
  Laptop,
  Users,
  MonitorPlay,
  BookOpen,
  Mic,
  Star,
  CheckCircle,
  Database,
  ArrowUp,
  Lock,
  Globe,
  Award,
  Zap,
  Check,
  Terminal,
  Activity,
  Sparkles
} from 'lucide-react';

export default function LandingPage() {
  const { isLoggedIn, currentUser, logoutUser, institutes } = useLMS();

  // Hero Media Mode: 'campus' | 'interview' | 'sandbox' | 'placement'
  const [heroMediaMode, setHeroMediaMode] = useState<'campus' | 'interview' | 'sandbox' | 'placement'>('campus');

  // Interactive Live Code Playground
  const [activeLang, setActiveLang] = useState<'python' | 'java' | 'javascript'>('python');
  const [codeOutput, setCodeOutput] = useState<string | null>(null);
  const [isRunningCode, setIsRunningCode] = useState(false);

  const codeSnippets = {
    python: `# IIT Bombay CSE - Data Structures & Algorithmic Optimization
def optimal_placement_sort(scores, cutoff):
    selected = [s for s in scores if s >= cutoff]
    return sorted(selected, reverse=True)

# Run Indian National Campus Benchmark
scores = [98.5, 92.0, 88.5, 95.0, 76.5, 99.2]
cutoff = 90.0
result = optimal_placement_sort(scores, cutoff)
print("Qualified Engineering Candidates (Percentile >= 90%):", result)
print("Execution Status: PASS (0.02ms)")`,

    java: `// IISc Bangalore - Multi-Tenant Distributed Data Nodes
public class CampusRoutingEngine {
    public static void main(String[] args) {
        String[] institutes = {"IIT-Bombay", "IIT-Delhi", "BITS-Pilani", "IISc-Bangalore"};
        System.out.println("Validating Multi-Campus Data Sovereignty...");
        for (String inst : institutes) {
            System.out.println("Active Tenant Node: " + inst + " -> Status: 100% Isolated");
        }
        System.out.println("National Grid Build: SUCCESS (0 errors)");
    }
}`,

    javascript: `// IntelSkill AI Speech Engine - Technical Vocal Cadence
async function evaluateVocalFluency() {
  return {
    candidate: "Rahul Kumar (B.Tech CSE)",
    speechClarity: "96%",
    algorithmicLogic: "94%",
    overallScore: "93.5/100",
    recommendation: "STRONG HIRE (Tier-1 Tech)"
  };
}
evaluateVocalFluency().then(res => console.log("Evaluation Card:", res));`
  };

  const handleRunCode = () => {
    setIsRunningCode(true);
    setCodeOutput(null);
    setTimeout(() => {
      setIsRunningCode(false);
      if (activeLang === 'python') {
        setCodeOutput(`[IntelSkill Cloud Sandbox - Python 3.12 • India Tech Hub]
Qualified Engineering Candidates (Percentile >= 90%): [99.2, 98.5, 95.0, 92.0]
Execution Status: PASS (0.02ms)
----------------------------------------
Test Case 1 (Boundary Limits): PASSED
Test Case 2 (Large Array Memory Benchmark): PASSED (1.1ms)
Campus Memory Usage: 12.4 MB (O(n) Space Optimal)
AICTE Benchmark Score: 100/100`);
      } else if (activeLang === 'java') {
        setCodeOutput(`[IntelSkill Cloud Sandbox - OpenJDK 21 • Indian Sovereign Cloud]
Validating Multi-Campus Data Sovereignty...
Active Tenant Node: IIT-Bombay -> Status: 100% Isolated
Active Tenant Node: IIT-Delhi -> Status: 100% Isolated
Active Tenant Node: BITS-Pilani -> Status: 100% Isolated
Active Tenant Node: IISc-Bangalore -> Status: 100% Isolated
National Grid Build: SUCCESS (0 errors)
----------------------------------------
Test Suite 12/12 Tests PASSED`);
      } else {
        setCodeOutput(`[IntelSkill Cloud Sandbox - Node.js v20]
Evaluation Card: {
  candidate: 'Rahul Kumar (B.Tech CSE)',
  speechClarity: '96%',
  algorithmicLogic: '94%',
  overallScore: '93.5/100',
  recommendation: 'STRONG HIRE'
}`);
      }
    }, 600);
  };

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-[#FDFDFE] text-slate-900 flex flex-col font-sans selection:bg-amber-600 selection:text-white relative overflow-x-hidden">
      
      {/* Dynamic Background Lighting */}
      <div className="absolute top-0 right-0 w-[650px] h-[650px] bg-gradient-to-bl from-amber-100/50 via-orange-100/30 to-transparent blur-3xl pointer-events-none -z-10" />
      <div className="absolute top-[400px] left-0 w-[550px] h-[550px] bg-gradient-to-tr from-blue-100/35 via-emerald-100/25 to-transparent blur-3xl pointer-events-none -z-10" />

      {/* 1. ARCHITECTURAL EXECUTIVE FULL-WIDTH NAVBAR */}
      <PublicNavbar />

      {/* ------------------------------------------------------------- */}
      {/* 2. SPLIT HERO: EXTRAORDINARY BEAUTY & BALANCED PROPORTIONS */}
      {/* ------------------------------------------------------------- */}
      <section id="overview" className="pt-8 sm:pt-12 pb-16 px-4 sm:px-6 lg:px-10 max-w-7xl mx-auto w-full">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          
          {/* Left Column: Ultra-Stylish Typography & CTAs */}
          <div className="lg:col-span-5 space-y-6 text-left">
            
            {/* Ambient Badge */}
            <div className="inline-flex items-center gap-2 text-xs font-bold tracking-wide text-amber-900 bg-gradient-to-r from-amber-50 to-orange-50 px-3.5 py-1.5 rounded-full border border-amber-300 shadow-2xs">
              <Sparkles className="w-3.5 h-3.5 text-amber-600 animate-pulse" />
              <span>National Institutional Learning Framework • NEP 2026</span>
            </div>

            {/* Headline with Radiant Surya Saffron & Royal Navy Typography */}
            <h1 className="text-3xl sm:text-4xl lg:text-[45px] font-black text-slate-950 tracking-tight leading-[1.12]">
              Empowering India&apos;s{' '}
              <span className="bg-gradient-to-r from-amber-600 via-orange-600 to-amber-500 bg-clip-text text-transparent">
                Premier Engineering
              </span>{' '}
              Institutions.
            </h1>

            {/* Subtext */}
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed font-normal">
              IntelSkill unifies real-time conversational AI interview coaching, zero-setup multi-language compiler runtimes, and strict multi-tenant campus isolation tailored for IITs, NITs, and premier state universities.
            </p>

            {/* Action Buttons */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                href="/login"
                className="px-6 py-3.5 rounded-xl bg-gradient-to-r from-amber-500 via-orange-500 to-amber-600 hover:from-amber-600 hover:to-orange-600 text-white font-bold text-xs sm:text-sm shadow-lg shadow-amber-500/25 transition-all hover:scale-105 flex items-center gap-2"
              >
                <UserCheck className="w-4 h-4" />
                <span>Launch Campus Portal</span>
              </Link>
              <Link
                href="/register"
                className="px-6 py-3.5 rounded-xl bg-white hover:bg-amber-50/50 text-slate-800 font-bold text-xs sm:text-sm border border-slate-300 transition-all shadow-2xs flex items-center gap-2 hover:border-amber-400 hover:scale-105"
              >
                <GraduationCap className="w-4 h-4 text-emerald-600" />
                <span>Register Student Account</span>
              </Link>
            </div>

            {/* Campus Badges Underneath */}
            <div className="pt-4 border-t border-slate-200/80 flex items-center justify-between text-left max-w-md">
              <div>
                <div className="text-xl font-black text-amber-700 font-mono">14,800+</div>
                <div className="text-[11px] text-slate-500 font-medium">B.Tech Learners</div>
              </div>
              <div className="h-8 w-px bg-slate-200" />
              <div>
                <div className="text-xl font-black text-[#000080] font-mono">6 Langs</div>
                <div className="text-[11px] text-slate-500 font-medium">Cloud Compiler</div>
              </div>
              <div className="h-8 w-px bg-slate-200" />
              <div>
                <div className="text-xl font-black text-emerald-700 font-mono">96.8%</div>
                <div className="text-[11px] text-slate-500 font-medium">Placement Rate</div>
              </div>
            </div>

          </div>

          {/* Right Column: BREATHTAKING LUXURY MEDIA CANVAS */}
          <div className="lg:col-span-7 relative">
            
            {/* Ambient Multi-Hue Halo Glow */}
            <div className="absolute -inset-2 bg-gradient-to-tr from-amber-500/20 via-blue-600/15 to-emerald-500/20 rounded-[36px] blur-2xl -z-10" />

            {/* Frosted Glass Showcase Container */}
            <div className="rounded-[30px] border border-slate-200/80 bg-white/80 backdrop-blur-2xl p-3 sm:p-4 shadow-2xl shadow-slate-900/10 space-y-3">
              
              {/* Media Switcher Header */}
              <div className="px-3 py-2 bg-white/90 backdrop-blur-md rounded-2xl border border-slate-200 flex items-center justify-between gap-2 shadow-2xs">
                
                {/* 4 Clean Category Pills */}
                <div className="flex items-center gap-1.5 overflow-x-auto">
                  <button
                    onClick={() => setHeroMediaMode('campus')}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                      heroMediaMode === 'campus'
                        ? 'bg-slate-950 text-white shadow-xs'
                        : 'text-slate-600 hover:text-slate-950 bg-slate-100/60'
                    }`}
                  >
                    <Users className="w-3.5 h-3.5 text-amber-400" />
                    <span>Smart Campus Hub</span>
                  </button>

                  <button
                    onClick={() => setHeroMediaMode('interview')}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                      heroMediaMode === 'interview'
                        ? 'bg-slate-950 text-white shadow-xs'
                        : 'text-slate-600 hover:text-slate-950 bg-slate-100/60'
                    }`}
                  >
                    <Bot className="w-3.5 h-3.5 text-purple-400" />
                    <span>Voice AI Interview</span>
                  </button>

                  <button
                    onClick={() => setHeroMediaMode('sandbox')}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer hidden sm:flex ${
                      heroMediaMode === 'sandbox'
                        ? 'bg-slate-950 text-white shadow-xs'
                        : 'text-slate-600 hover:text-slate-950 bg-slate-100/60'
                    }`}
                  >
                    <Code2 className="w-3.5 h-3.5 text-blue-400" />
                    <span>6-Lang Cloud IDE</span>
                  </button>

                  <button
                    onClick={() => setHeroMediaMode('placement')}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer hidden md:flex ${
                      heroMediaMode === 'placement'
                        ? 'bg-slate-950 text-white shadow-xs'
                        : 'text-slate-600 hover:text-slate-950 bg-slate-100/60'
                    }`}
                  >
                    <Award className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Placement Suite</span>
                  </button>
                </div>

                {/* Live Indicator Badge */}
                <div className="flex items-center gap-1.5 text-[10px] font-mono font-bold text-emerald-800 bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-300">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 animate-ping" />
                  <span>LIVE CAMPUS</span>
                </div>
              </div>

              {/* THE CINEMATIC HIGH-RESOLUTION STAGE */}
              <div className="relative rounded-2xl overflow-hidden aspect-[16/10] border border-slate-200/90 shadow-inner group bg-slate-900">
                
                {/* 1. CAMPUS INNOVATION HUB (VIBRANT & BEAUTIFUL) */}
                {heroMediaMode === 'campus' && (
                  <div className="relative w-full h-full animate-in fade-in duration-300">
                    <img
                      src="/images/campus_students_bright.jpg"
                      alt="Premier University Students Collaborating on Laptops"
                      className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-700"
                    />

                    {/* Top Left Floating Pill */}
                    <div className="absolute top-3.5 left-3.5 px-3 py-1.5 rounded-full bg-slate-950/75 backdrop-blur-md border border-white/20 text-white text-[11px] font-medium flex items-center gap-2 shadow-lg">
                      <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                      <span>Live Lecture: Distributed Microservices • Prof. K. Ramanathan (IIT Delhi)</span>
                    </div>

                    {/* Top Right Floating Pill */}
                    <div className="absolute top-3.5 right-3.5 p-2.5 sm:p-3 rounded-2xl bg-slate-950/80 backdrop-blur-xl border border-white/20 text-white shadow-2xl flex items-center gap-2.5">
                      <Users className="w-4 h-4 text-amber-400" />
                      <div className="text-left">
                        <div className="text-[10px] font-bold text-amber-300 uppercase tracking-wide">Campus Network</div>
                        <div className="text-xs font-black text-white">1,480 Students Live</div>
                      </div>
                    </div>

                    {/* Bottom Glass Overlay */}
                    <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-slate-950/90 via-slate-950/60 to-transparent p-4 text-white flex items-center justify-between">
                      <div>
                        <div className="text-xs sm:text-sm font-bold">Collaborative Smart Lecture & Code Sharing</div>
                        <div className="text-[11px] text-slate-300">Synchronized slides, automated attendance, and real-time student questions</div>
                      </div>
                      <Link
                        href="/register"
                        className="px-3.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs shadow-lg transition-all"
                      >
                        Join Fleet
                      </Link>
                    </div>
                  </div>
                )}

                {/* 2. VOICE AI INTERVIEW STUDENT */}
                {heroMediaMode === 'interview' && (
                  <div className="relative w-full h-full animate-in fade-in duration-300">
                    <img
                      src="/images/ai_interview_student.jpg"
                      alt="Student in Voice AI Mock Technical Interview"
                      className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-700"
                    />

                    {/* Top Left Animated Soundwave */}
                    <div className="absolute top-3.5 left-3.5 px-3 py-1.5 rounded-full bg-slate-950/75 backdrop-blur-md border border-white/20 text-white text-[11px] font-mono flex items-center gap-2 shadow-lg">
                      <div className="flex items-center gap-0.5 h-3">
                        <span className="w-1 h-2 bg-emerald-400 rounded-full animate-pulse" />
                        <span className="w-1 h-3.5 bg-emerald-400 rounded-full animate-bounce" />
                        <span className="w-1 h-2 bg-emerald-400 rounded-full animate-pulse" />
                        <span className="w-1 h-4 bg-emerald-400 rounded-full animate-bounce" />
                        <span className="w-1 h-1.5 bg-emerald-400 rounded-full animate-pulse" />
                      </div>
                      <span>Mic Active • Indian Technical Accent Calibrated</span>
                    </div>

                    {/* Top Right Floating Score Card */}
                    <div className="absolute top-3.5 right-3.5 p-2.5 sm:p-3 rounded-2xl bg-slate-950/85 backdrop-blur-xl border border-amber-400/40 text-white shadow-2xl flex items-center gap-3">
                      <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-amber-500 to-orange-600 flex items-center justify-center font-bold shadow-md">
                        <Bot className="w-5 h-5 text-white" />
                      </div>
                      <div className="text-left">
                        <div className="text-[10px] font-bold text-amber-300 uppercase tracking-wide">Speech AI Examiner</div>
                        <div className="text-xs font-black text-white">Score 94/100 • Strong Hire</div>
                      </div>
                    </div>

                    {/* Bottom Glass Overlay */}
                    <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-slate-950/90 via-slate-950/60 to-transparent p-4 text-white flex items-center justify-between">
                      <div>
                        <div className="text-xs sm:text-sm font-bold">Conversational Technical Interview Engine</div>
                        <div className="text-[11px] text-slate-300">Live vocal pitch analysis, dynamic algorithm follow-ups, and structured rubric</div>
                      </div>
                      <Link
                        href="/login?role=STUDENT"
                        className="px-3.5 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs shadow-lg transition-all"
                      >
                        Start Voice AI
                      </Link>
                    </div>
                  </div>
                )}

                {/* 3. CLOUD SANDBOX / TECH LAB */}
                {heroMediaMode === 'sandbox' && (
                  <div className="relative w-full h-full animate-in fade-in duration-300">
                    <img
                      src="/images/tech_lab_students.jpg"
                      alt="Modern University Engineering Lab"
                      className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-700"
                    />

                    {/* Top Left Floating Badge */}
                    <div className="absolute top-3.5 left-3.5 px-3 py-1.5 rounded-full bg-slate-950/75 backdrop-blur-md border border-white/20 text-white text-[11px] font-mono flex items-center gap-2 shadow-lg">
                      <Terminal className="w-3.5 h-3.5 text-blue-400" />
                      <span>Python 3.12 • Java 21 • C++ 20 • Go • Rust</span>
                    </div>

                    {/* Top Right Tests Passed Card */}
                    <div className="absolute top-3.5 right-3.5 p-2.5 sm:p-3 rounded-2xl bg-slate-950/85 backdrop-blur-xl border border-emerald-400/40 text-white shadow-2xl flex items-center gap-3">
                      <div className="w-9 h-9 rounded-xl bg-emerald-500 text-slate-950 flex items-center justify-center font-bold shadow-md">
                        <Check className="w-5 h-5 stroke-[3]" />
                      </div>
                      <div className="text-left">
                        <div className="text-[10px] font-bold text-emerald-400 uppercase tracking-wide">Cloud Compiler</div>
                        <div className="text-xs font-mono font-bold text-slate-100">14/14 Tests Passed (0.02ms)</div>
                      </div>
                    </div>

                    {/* Bottom Glass Overlay */}
                    <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-slate-950/90 via-slate-950/60 to-transparent p-4 text-white flex items-center justify-between">
                      <div>
                        <div className="text-xs sm:text-sm font-bold">Zero-Setup In-Browser Technical Sandbox</div>
                        <div className="text-[11px] text-slate-300">Run code directly against faculty unit test suites without local software setup</div>
                      </div>
                      <a
                        href="#sandbox"
                        className="px-3.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-lg transition-all"
                      >
                        Try Sandbox
                      </a>
                    </div>
                  </div>
                )}

                {/* 4. PLACEMENT & CAREER EXCELLENCE */}
                {heroMediaMode === 'placement' && (
                  <div className="relative w-full h-full animate-in fade-in duration-300">
                    <img
                      src="/images/group_study_success.jpg"
                      alt="Graduating Engineering Students Celebrating"
                      className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-700"
                    />

                    {/* Top Left Floating Badge */}
                    <div className="absolute top-3.5 left-3.5 px-3 py-1.5 rounded-full bg-slate-950/75 backdrop-blur-md border border-white/20 text-white text-[11px] font-medium flex items-center gap-2 shadow-lg">
                      <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                      <span>Top Recruiters: Google, Microsoft, Amazon, TCS Innovation</span>
                    </div>

                    {/* Top Right Placement Score Card */}
                    <div className="absolute top-3.5 right-3.5 p-2.5 sm:p-3 rounded-2xl bg-slate-950/85 backdrop-blur-xl border border-white/20 text-white shadow-2xl flex items-center gap-3">
                      <Award className="w-5 h-5 text-amber-400" />
                      <div className="text-left">
                        <div className="text-[10px] font-bold text-amber-300 uppercase tracking-wide">Campus Placement</div>
                        <div className="text-xs font-black text-white">96.8% Success Rate</div>
                      </div>
                    </div>

                    {/* Bottom Glass Overlay */}
                    <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-slate-950/90 via-slate-950/60 to-transparent p-4 text-white flex items-center justify-between">
                      <div>
                        <div className="text-xs sm:text-sm font-bold">Engineering Placement & Skill Benchmark</div>
                        <div className="text-[11px] text-slate-300">Institutional performance passports and automated technical hiring verifications</div>
                      </div>
                      <Link
                        href="/login"
                        className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-lg transition-all"
                      >
                        View Placements
                      </Link>
                    </div>
                  </div>
                )}

              </div>

            </div>

          </div>

        </div>
      </section>

      {/* ------------------------------------------------------------- */}
      {/* 3. LIVE INTERACTIVE CODE SANDBOX (RUN LIVE IN BROWSER) */}
      {/* ------------------------------------------------------------- */}
      <section className="py-16 px-6 lg:px-12 max-w-7xl mx-auto w-full border-t border-slate-200/80 space-y-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-1">
            <span className="text-xs font-mono uppercase tracking-widest text-amber-700 font-semibold">
              [ Interactive Development Environment ]
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-950 tracking-tight font-sans">
              Test the zero-setup cloud compiler right now.
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 max-w-xl">
              Select a programming language and click &quot;Run Code&quot; to experience our lightning-fast sandbox execution.
            </p>
          </div>

          {/* Language Selector */}
          <div className="flex items-center gap-2">
            <button
              onClick={() => { setActiveLang('python'); setCodeOutput(null); }}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                activeLang === 'python'
                  ? 'bg-amber-600 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              Python
            </button>
            <button
              onClick={() => { setActiveLang('java'); setCodeOutput(null); }}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                activeLang === 'java'
                  ? 'bg-amber-600 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              Java
            </button>
            <button
              onClick={() => { setActiveLang('javascript'); setCodeOutput(null); }}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                activeLang === 'javascript'
                  ? 'bg-amber-600 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              JavaScript
            </button>
          </div>
        </div>

        {/* The Live Interactive Terminal */}
        <div className="rounded-2xl border border-slate-800 bg-slate-950 text-white overflow-hidden shadow-xl">
          {/* Header */}
          <div className="px-5 py-3 bg-slate-900 border-b border-slate-800 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full bg-red-500 inline-block" />
              <span className="w-3 h-3 rounded-full bg-amber-500 inline-block" />
              <span className="w-3 h-3 rounded-full bg-emerald-500 inline-block" />
              <span className="font-mono text-xs text-slate-400 ml-2">
                sandbox://iit-bombay-cse/{activeLang}-runner
              </span>
            </div>

            <button
              onClick={handleRunCode}
              disabled={isRunningCode}
              className="px-4.5 py-1.5 rounded-lg bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-slate-950 font-extrabold text-xs flex items-center gap-1.5 transition-colors cursor-pointer shadow-sm disabled:opacity-50"
            >
              <Play className="w-3.5 h-3.5 fill-current text-slate-950" />
              <span>{isRunningCode ? 'Compiling...' : 'Run Code'}</span>
            </button>
          </div>

          {/* Split Code and Output */}
          <div className="grid grid-cols-1 lg:grid-cols-2 divide-y lg:divide-y-0 lg:divide-x divide-slate-800 font-mono text-xs">
            {/* Code editor view */}
            <div className="p-5 text-slate-200 overflow-x-auto">
              <pre className="leading-relaxed whitespace-pre font-mono">
                {codeSnippets[activeLang]}
              </pre>
            </div>

            {/* Terminal Output */}
            <div className="p-5 bg-slate-900/60 overflow-x-auto min-h-[200px]">
              <div className="text-slate-500 mb-2 font-bold uppercase text-[10px] tracking-wider">
                Console Execution Output
              </div>
              {isRunningCode ? (
                <div className="flex items-center gap-2 text-amber-400 animate-pulse">
                  <Activity className="w-4 h-4 animate-spin" />
                  <span>Connecting to cloud runner & compiling test suite...</span>
                </div>
              ) : codeOutput ? (
                <pre className="text-emerald-400 whitespace-pre leading-relaxed">
                  {codeOutput}
                </pre>
              ) : (
                <div className="text-slate-500 italic">
                  Click &quot;Run Code&quot; above to execute this code in the cloud sandbox.
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------- */}
      {/* 4. VISUAL PHOTO FEATURE CARDS */}
      {/* ------------------------------------------------------------- */}
      <section className="py-16 px-6 lg:px-12 max-w-7xl mx-auto w-full border-t border-slate-200/80 space-y-10">
        <div className="space-y-1">
          <span className="text-xs font-mono uppercase tracking-widest text-amber-700 font-semibold">
            [ Core Academic Capabilities ]
          </span>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-950 tracking-tight font-sans">
            Designed for high-performance university learning.
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          
          {/* Card 1: Students Coding */}
          <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-2xs hover:shadow-xl transition-all group flex flex-col justify-between">
            <div>
              <div className="relative aspect-video overflow-hidden bg-slate-100">
                <img
                  src="/images/students_coding.jpg"
                  alt="Students Coding Together"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
                <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-amber-600 text-white text-[10px] font-bold shadow-md">
                  Active Classrooms
                </span>
              </div>
              <div className="p-6 space-y-2">
                <h3 className="text-base font-bold text-slate-900">
                  Virtual Classrooms & Notes
                </h3>
                <p className="text-xs text-slate-500 leading-relaxed">
                  Live lecture video integration with Google Meet and Zoom. Students share code slides and access synchronized batch notes.
                </p>
              </div>
            </div>
            <div className="p-6 pt-0">
              <Link
                href="/login?role=STUDENT"
                className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-700 hover:text-amber-800"
              >
                <span>Experience Student Portal</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>

          {/* Card 2: LMS UI */}
          <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-2xs hover:shadow-xl transition-all group flex flex-col justify-between">
            <div>
              <div className="relative aspect-video overflow-hidden bg-slate-100">
                <img
                  src="/images/lms_dashboard.jpg"
                  alt="LMS Application Dashboard UI"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
                <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-emerald-600 text-white text-[10px] font-bold shadow-md">
                  Zero Setup Sandbox
                </span>
              </div>
              <div className="p-6 space-y-2">
                <h3 className="text-base font-bold text-slate-900">
                  Instant 6-Language Cloud Sandbox
                </h3>
                <p className="text-xs text-slate-500 leading-relaxed">
                  Execute Java, Python, C++, C, JavaScript, and SQL in the cloud. Run unit tests and benchmark algorithm performance with zero installation.
                </p>
              </div>
            </div>
            <div className="p-6 pt-0">
              <Link
                href="/login?role=STUDENT"
                className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 hover:text-emerald-800"
              >
                <span>Open Practice Sandbox</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>

          {/* Card 3: AI Interview Student */}
          <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-2xs hover:shadow-xl transition-all group flex flex-col justify-between">
            <div>
              <div className="relative aspect-video overflow-hidden bg-slate-100">
                <img
                  src="/images/ai_interview_student.jpg"
                  alt="Voice AI Interview Student"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
                <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-purple-600 text-white text-[10px] font-bold shadow-md">
                  Speech AI Evaluator 92/100
                </span>
              </div>
              <div className="p-6 space-y-2">
                <h3 className="text-base font-bold text-slate-900">
                  Real-Time Voice Mock Interviewer
                </h3>
                <p className="text-xs text-slate-500 leading-relaxed">
                  Speak directly into the microphone. The AI evaluates technical explanations, analyzes speech fluency, and delivers a placement scorecard.
                </p>
              </div>
            </div>
            <div className="p-6 pt-0">
              <Link
                href="/login?role=STUDENT"
                className="inline-flex items-center gap-1.5 text-xs font-bold text-purple-700 hover:text-purple-800"
              >
                <span>Try Voice AI Interview</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>

        </div>
      </section>

      {/* ------------------------------------------------------------- */}
      {/* 5. DEDICATED ROLE WORKSPACES */}
      {/* ------------------------------------------------------------- */}
      <section className="py-16 px-6 lg:px-12 max-w-7xl mx-auto w-full border-t border-slate-200/80 space-y-8">
        <div className="max-w-2xl space-y-1">
          <span className="text-xs font-mono uppercase tracking-widest text-amber-700 font-semibold">
            [ Architectural Roles ]
          </span>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-950 tracking-tight font-sans">
            Tailored workspaces for every academic stakeholder.
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-5 rounded-xl border border-slate-200 bg-white space-y-3 flex flex-col justify-between">
            <div>
              <div className="w-10 h-10 rounded-lg bg-purple-50 text-purple-700 flex items-center justify-center font-bold mb-3">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <h4 className="font-bold text-sm text-slate-900">1. Super Admin</h4>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                Institutional provisioning. Issue campus credentials and monitor cross-tenant data isolation.
              </p>
            </div>
            <Link
              href="/login?role=SUPER_ADMIN"
              className="text-xs font-bold text-purple-700 hover:text-purple-900 pt-2 flex items-center gap-1"
            >
              <span>Access Super Admin</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="p-5 rounded-xl border border-slate-200 bg-white space-y-3 flex flex-col justify-between">
            <div>
              <div className="w-10 h-10 rounded-lg bg-amber-50 text-amber-700 flex items-center justify-center font-bold mb-3">
                <Building2 className="w-5 h-5" />
              </div>
              <h4 className="font-bold text-sm text-slate-900">2. Campus Admin</h4>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                Faculty leadership. Inspect student rosters, organize course batches, and monitor overall pass rates.
              </p>
            </div>
            <Link
              href="/login?role=INSTITUTE_ADMIN"
              className="text-xs font-bold text-amber-700 hover:text-amber-900 pt-2 flex items-center gap-1"
            >
              <span>Access Campus Admin</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="p-5 rounded-xl border border-slate-200 bg-white space-y-3 flex flex-col justify-between">
            <div>
              <div className="w-10 h-10 rounded-lg bg-blue-50 text-blue-700 flex items-center justify-center font-bold mb-3">
                <Briefcase className="w-5 h-5" />
              </div>
              <h4 className="font-bold text-sm text-slate-900">3. Faculty Instruction</h4>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                Course delivery. Publish coding assignments, upload lecture slides, and grade student submissions.
              </p>
            </div>
            <Link
              href="/login?role=TUTOR"
              className="text-xs font-bold text-blue-700 hover:text-blue-900 pt-2 flex items-center gap-1"
            >
              <span>Access Faculty Portal</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="p-5 rounded-xl border border-slate-200 bg-white space-y-3 flex flex-col justify-between">
            <div>
              <div className="w-10 h-10 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center font-bold mb-3">
                <GraduationCap className="w-5 h-5" />
              </div>
              <h4 className="font-bold text-sm text-slate-900">4. Student Learners</h4>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                Hands-on practice. Solve coding algorithms in 6 languages and take speech AI mock interviews.
              </p>
            </div>
            <Link
              href="/login?role=STUDENT"
              className="text-xs font-bold text-emerald-700 hover:text-emerald-900 pt-2 flex items-center gap-1"
            >
              <span>Access Student Portal</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </section>

      {/* 6. PRESTIGIOUS INSTITUTIONAL FOOTER */}
      <PublicFooter />

    </div>
  );
}

