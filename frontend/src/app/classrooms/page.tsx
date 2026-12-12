'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import PublicNavbar from '@/components/layout/PublicNavbar';
import PublicFooter from '@/components/layout/PublicFooter';
import {
  Video,
  Play,
  Calendar,
  Users,
  Clock,
  Sparkles,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Download,
  Share2,
  Mic,
  MessageSquare,
  ShieldCheck,
  Building2,
  Laptop
} from 'lucide-react';

export default function ClassroomsPage() {
  const [activeSubject, setActiveSubject] = useState<'all' | 'cse' | 'ai' | 'cloud'>('all');
  const [chatMessage, setChatMessage] = useState('');
  const [chatList, setChatList] = useState([
    { user: 'Rohan Sharma (IIT-B)', msg: 'Sir, what is the time complexity in worst-case bipartite graph matching?', time: '10:14 AM' },
    { user: 'Sneha Patel (BITS)', msg: 'Hopcroft-Karp algorithm achieves O(E * sqrt(V))!', time: '10:15 AM' },
    { user: 'Prof. Ramanathan', msg: 'Exactly Sneha. We will prove the augmenting path theorem now.', time: '10:15 AM' }
  ]);

  const liveLectures = [
    {
      id: 'lec-1',
      title: 'CS302: Advanced Graph Algorithms & Parallel Computing',
      faculty: 'Prof. K. Ramanathan',
      institute: 'IIT Delhi',
      category: 'cse',
      status: 'LIVE NOW',
      students: 1480,
      time: '10:00 AM - 11:30 AM',
      topic: 'Network Flow & Hopcroft-Karp Optimization',
      tag: 'B.Tech CSE Semester 6'
    },
    {
      id: 'lec-2',
      title: 'SWE401: Microservices Architecture & Event-Driven Systems',
      faculty: 'Prof. Anita Sen',
      institute: 'BITS Pilani',
      category: 'cloud',
      status: 'STARTING IN 15M',
      students: 840,
      time: '11:45 AM - 01:00 PM',
      topic: 'Kafka Message Bus & Distributed Saga Patterns',
      tag: 'Dual Degree Software Eng'
    },
    {
      id: 'lec-3',
      title: 'AI505: Large Language Models & Deep Transformers',
      faculty: 'Dr. M. R. Chandran',
      institute: 'IISc Bangalore',
      category: 'ai',
      status: 'TODAY 03:00 PM',
      students: 2100,
      time: '03:00 PM - 04:30 PM',
      topic: 'FlashAttention-2 & KV Cache Quantization',
      tag: 'M.Tech Artificial Intelligence'
    },
    {
      id: 'lec-4',
      title: 'CS210: Database Internals & High-Throughput Storage Engines',
      faculty: 'Dr. Ramesh Nair',
      institute: 'NIT Trichy',
      category: 'cse',
      status: 'TODAY 05:00 PM',
      students: 950,
      time: '05:00 PM - 06:30 PM',
      topic: 'B+ Tree Concurrency, WAL & ACID Recovery',
      tag: 'B.Tech Core Fundamentals'
    }
  ];

  const filteredLectures = activeSubject === 'all'
    ? liveLectures
    : liveLectures.filter(l => l.category === activeSubject);

  const handleSendChat = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatMessage.trim()) return;
    setChatList(prev => [...prev, { user: 'You (Student)', msg: chatMessage.trim(), time: 'Just now' }]);
    setChatMessage('');
  };

  return (
    <div className="min-h-screen bg-[#FDFDFE] text-slate-900 flex flex-col font-sans selection:bg-amber-600 selection:text-white relative overflow-x-hidden">
      
      {/* Background Glow */}
      <div className="absolute top-0 right-0 w-[600px] h-[600px] bg-gradient-to-bl from-amber-100/50 via-orange-100/30 to-transparent blur-3xl pointer-events-none -z-10" />
      <div className="absolute top-[500px] left-0 w-[550px] h-[550px] bg-gradient-to-tr from-blue-100/35 via-emerald-100/25 to-transparent blur-3xl pointer-events-none -z-10" />

      {/* Shared Executive Navbar */}
      <PublicNavbar />

      {/* HERO SECTION */}
      <section className="pt-10 sm:pt-14 pb-14 px-4 sm:px-6 lg:px-10 max-w-7xl mx-auto w-full">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          
          {/* Left Hero Content */}
          <div className="lg:col-span-6 space-y-6 text-left">
            <div className="inline-flex items-center gap-2 text-xs font-bold tracking-wide text-amber-900 bg-amber-50 px-3.5 py-1.5 rounded-full border border-amber-300 shadow-2xs">
              <span className="w-2 h-2 rounded-full bg-red-500 animate-ping" />
              <span>National Knowledge Network (NKN) 4K Classrooms</span>
            </div>

            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black text-slate-950 tracking-tight leading-[1.12]">
              Live Interactive{' '}
              <span className="bg-gradient-to-r from-amber-600 via-orange-600 to-amber-500 bg-clip-text text-transparent">
                Virtual Classrooms
              </span>{' '}
              & Faculty Streams.
            </h1>

            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
              Ultra-low latency, crystal-clear academic video streaming built for India&apos;s leading engineering institutions. Synchronized faculty slide decks, live in-stream code sandboxes, and automated attendance logging.
            </p>

            {/* Quick Metrics */}
            <div className="grid grid-cols-3 gap-3 pt-2">
              <div className="p-3.5 rounded-2xl bg-white border border-slate-200 shadow-2xs">
                <div className="text-xl font-black text-amber-600 font-mono">4K HD</div>
                <div className="text-[11px] text-slate-500 font-medium">Faculty Camera Stream</div>
              </div>
              <div className="p-3.5 rounded-2xl bg-white border border-slate-200 shadow-2xs">
                <div className="text-xl font-black text-[#000080] font-mono">&lt; 120ms</div>
                <div className="text-[11px] text-slate-500 font-medium">National Grid Latency</div>
              </div>
              <div className="p-3.5 rounded-2xl bg-white border border-slate-200 shadow-2xs">
                <div className="text-xl font-black text-emerald-600 font-mono">10,000+</div>
                <div className="text-[11px] text-slate-500 font-medium">Concurrent Students</div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Link
                href="/portal"
                className="px-6 py-3 rounded-xl bg-gradient-to-r from-amber-500 via-orange-500 to-amber-600 hover:from-amber-600 hover:to-orange-600 text-white font-bold text-xs sm:text-sm shadow-md shadow-amber-500/25 transition-all flex items-center gap-2 hover:scale-105"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>Join Active Classroom</span>
              </Link>
              <a
                href="#schedule"
                className="px-6 py-3 rounded-xl bg-white hover:bg-slate-50 text-slate-800 font-bold text-xs sm:text-sm border border-slate-300 transition-all shadow-2xs flex items-center gap-2 hover:border-amber-400"
              >
                <Calendar className="w-4 h-4 text-amber-600" />
                <span>View Today&apos;s Schedule</span>
              </a>
            </div>
          </div>

          {/* Right Hero Visual Stage */}
          <div className="lg:col-span-6 relative">
            <div className="relative rounded-3xl border border-slate-200/90 bg-white/80 backdrop-blur-xl p-3 sm:p-4 shadow-2xl shadow-slate-900/10">
              <div className="relative rounded-2xl overflow-hidden aspect-[16/10] bg-slate-950 border border-slate-800 shadow-inner group">
                <img
                  src="/images/campus_students_bright.jpg"
                  alt="High-tech university live classroom"
                  className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-700"
                />

                {/* Top Left Floating Status */}
                <div className="absolute top-3.5 left-3.5 px-3 py-1.5 rounded-full bg-slate-950/80 backdrop-blur-md border border-white/20 text-white text-[11px] font-medium flex items-center gap-2 shadow-lg">
                  <span className="w-2 h-2 rounded-full bg-red-500 animate-ping" />
                  <span className="font-bold text-amber-300">LIVE NOW:</span>
                  <span>CS302 Graph Theory • IIT Delhi</span>
                </div>

                {/* Top Right Attendance */}
                <div className="absolute top-3.5 right-3.5 px-3 py-1.5 rounded-full bg-slate-950/80 backdrop-blur-md border border-white/20 text-white text-[11px] font-mono flex items-center gap-2 shadow-lg">
                  <Users className="w-3.5 h-3.5 text-emerald-400" />
                  <span>1,480 Attending</span>
                </div>

                {/* Bottom Overlay Bar */}
                <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-slate-950/95 via-slate-950/70 to-transparent p-4 text-white flex items-center justify-between">
                  <div>
                    <div className="text-xs font-bold text-white">Interactive Auditorium Stage #4</div>
                    <div className="text-[11px] text-slate-300">Synchronized slides, live transcript & dual tutor audio channel</div>
                  </div>
                  <Link
                    href="/login?role=STUDENT"
                    className="px-3.5 py-1.5 rounded-lg bg-gradient-to-r from-red-600 to-orange-600 text-white font-bold text-xs shadow-md hover:scale-105 transition-all"
                  >
                    Enter Room
                  </Link>
                </div>
              </div>
            </div>
          </div>

        </div>
      </section>

      {/* SCHEDULE & ACTIVE SESSIONS SECTION */}
      <section id="schedule" className="py-16 px-4 sm:px-6 lg:px-10 max-w-7xl mx-auto w-full border-t border-slate-200/80 space-y-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <div className="text-xs font-mono uppercase tracking-widest text-amber-700 font-semibold">
              [ Fleet Masterclass Roster ]
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-950 tracking-tight">
              Today&apos;s Faculty Live Stream Schedule
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">
              Synchronized cross-campus lectures delivered by chair professors from premier Indian engineering institutions.
            </p>
          </div>

          {/* Filter Pills */}
          <div className="flex items-center gap-2 overflow-x-auto">
            <button
              onClick={() => setActiveSubject('all')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                activeSubject === 'all'
                  ? 'bg-slate-950 text-white shadow-xs'
                  : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
              }`}
            >
              All Lectures ({liveLectures.length})
            </button>
            <button
              onClick={() => setActiveSubject('cse')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                activeSubject === 'cse'
                  ? 'bg-slate-950 text-white shadow-xs'
                  : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
              }`}
            >
              Computer Science
            </button>
            <button
              onClick={() => setActiveSubject('cloud')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                activeSubject === 'cloud'
                  ? 'bg-slate-950 text-white shadow-xs'
                  : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
              }`}
            >
              Cloud & Systems
            </button>
            <button
              onClick={() => setActiveSubject('ai')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                activeSubject === 'ai'
                  ? 'bg-slate-950 text-white shadow-xs'
                  : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
              }`}
            >
              AI & Transformers
            </button>
          </div>
        </div>

        {/* Lecture Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {filteredLectures.map((lec) => (
            <div
              key={lec.id}
              className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs hover:shadow-xl transition-all space-y-4 flex flex-col justify-between"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-1 rounded-full text-[10px] font-mono font-bold bg-[#000080]/10 text-[#000080] border border-[#000080]/20">
                      {lec.institute}
                    </span>
                    <span className="text-xs text-slate-500 font-medium">
                      {lec.tag}
                    </span>
                  </div>

                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold tracking-wide ${
                      lec.status.includes('LIVE')
                        ? 'bg-red-50 text-red-700 border border-red-300 animate-pulse'
                        : 'bg-amber-50 text-amber-800 border border-amber-300'
                    }`}
                  >
                    {lec.status}
                  </span>
                </div>

                <h3 className="text-base sm:text-lg font-bold text-slate-950 leading-snug">
                  {lec.title}
                </h3>

                <p className="text-xs text-slate-600 leading-relaxed font-mono bg-slate-50 p-3 rounded-xl border border-slate-100">
                  <strong className="text-slate-900 font-sans">Current Topic:</strong> {lec.topic}
                </p>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                <div className="flex items-center gap-4 text-slate-500">
                  <div className="flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-amber-600" />
                    <span>{lec.time}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5 text-emerald-600" />
                    <span>{lec.students} Registered</span>
                  </div>
                </div>

                <Link
                  href="/login?role=STUDENT"
                  className="px-4 py-2 rounded-xl bg-slate-950 hover:bg-slate-800 text-white font-bold text-xs shadow-xs transition-all flex items-center gap-1.5"
                >
                  <span>Launch Stream</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* LIVE AUDITORIUM SIMULATOR PREVIEW */}
      <section className="py-16 px-4 sm:px-6 lg:px-10 max-w-7xl mx-auto w-full border-t border-slate-200/80 space-y-8">
        <div className="text-center max-w-2xl mx-auto space-y-2">
          <span className="text-xs font-mono uppercase tracking-widest text-amber-700 font-semibold">
            [ Interactive Virtual Classroom Simulator ]
          </span>
          <h2 className="text-2xl sm:text-3xl font-black text-slate-950 tracking-tight">
            How Live Lectures Operate Inside IntelSkill
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
            Experience the three-channel auditorium: synchronized high-definition slides, dual tutor voice channels, and real-time student Q&A chat.
          </p>
        </div>

        {/* The Simulator Frame */}
        <div className="rounded-3xl border border-slate-800 bg-slate-950 text-white overflow-hidden shadow-2xl">
          {/* Top Bar */}
          <div className="px-5 py-3.5 bg-slate-900 border-b border-slate-800 flex items-center justify-between text-xs">
            <div className="flex items-center gap-3">
              <span className="w-3 h-3 rounded-full bg-red-500" />
              <span className="w-3 h-3 rounded-full bg-amber-500" />
              <span className="w-3 h-3 rounded-full bg-emerald-500" />
              <span className="font-mono text-slate-300 font-bold ml-2">
                auditorium://iit-delhi-cse/live-stream-room-4
              </span>
            </div>

            <div className="flex items-center gap-3">
              <span className="px-2.5 py-0.5 rounded bg-red-500/20 text-red-300 font-mono text-[10px] font-bold border border-red-500/30 flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
                <span>ON AIR</span>
              </span>
              <span className="text-slate-400 font-mono text-[11px]">
                1,480 Connected
              </span>
            </div>
          </div>

          {/* Simulator Body: Video Stage + Chat */}
          <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-slate-800 min-h-[420px]">
            
            {/* Left Stage: Simulated Slides & Professor */}
            <div className="lg:col-span-8 p-6 flex flex-col justify-between relative bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950/40">
              
              {/* Slide Content */}
              <div className="space-y-4">
                <div className="flex items-center justify-between text-xs text-slate-400 border-b border-slate-800 pb-3 font-mono">
                  <span>Slide 18 of 42 • Network Flow Algorithms</span>
                  <span className="text-emerald-400 font-bold">Latency: 48ms (Bangalore Node)</span>
                </div>

                <div className="p-6 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-3 font-mono">
                  <div className="text-amber-400 font-bold text-sm">
                    Theorem 4.2: Maximum Bipartite Matching via Ford-Fulkerson
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    Given bipartite graph G = (L âˆª R, E), construct flow network G&apos; with source s, sink t, and unit capacity edges:
                  </p>
                  <pre className="text-[11px] text-emerald-300 bg-slate-950 p-3 rounded-lg border border-slate-800 overflow-x-auto">
{`c(s, u) = 1  âˆ€ u âˆˆ L
c(u, v) = 1  âˆ€ (u, v) âˆˆ E
c(v, t) = 1  âˆ€ v âˆˆ R
Max Flow value in G' = Cardinality of Maximum Matching in G.`}
                  </pre>
                </div>
              </div>

              {/* Faculty Audio Indicator */}
              <div className="pt-4 flex items-center justify-between text-xs">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-full bg-amber-500 flex items-center justify-center font-bold text-slate-950 text-xs">
                    KR
                  </div>
                  <div>
                    <div className="font-bold text-white">Prof. K. Ramanathan (IIT Delhi)</div>
                    <div className="text-[10px] text-slate-400 font-mono">Microphone Active • Studio Audio</div>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 text-xs text-slate-400 font-mono bg-slate-900 px-3 py-1.5 rounded-lg border border-slate-800">
                  <Download className="w-3.5 h-3.5 text-amber-400" />
                  <span>Download Slide PDF (3.2 MB)</span>
                </div>
              </div>
            </div>

            {/* Right Stage: Real-Time Classroom Chat */}
            <div className="lg:col-span-4 p-5 flex flex-col justify-between bg-slate-900/50">
              <div className="space-y-3">
                <div className="flex items-center justify-between text-xs pb-2 border-b border-slate-800">
                  <div className="flex items-center gap-1.5 font-bold text-slate-200">
                    <MessageSquare className="w-3.5 h-3.5 text-amber-400" />
                    <span>Auditorium Q&A (Live)</span>
                  </div>
                  <span className="text-[10px] font-mono text-emerald-400">Moderated</span>
                </div>

                {/* Messages */}
                <div className="space-y-3 max-h-[260px] overflow-y-auto pr-1">
                  {chatList.map((c, i) => (
                    <div key={i} className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 text-xs space-y-1">
                      <div className="flex items-center justify-between text-[10px] text-slate-400">
                        <span className="font-bold text-amber-400">{c.user}</span>
                        <span className="font-mono">{c.time}</span>
                      </div>
                      <p className="text-slate-200 leading-snug">{c.msg}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Chat Input */}
              <form onSubmit={handleSendChat} className="pt-3 border-t border-slate-800 flex gap-2">
                <input
                  type="text"
                  value={chatMessage}
                  onChange={(e) => setChatMessage(e.target.value)}
                  placeholder="Ask a technical question..."
                  className="flex-1 px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-400"
                />
                <button
                  type="submit"
                  className="px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-xs cursor-pointer transition-colors"
                >
                  Send
                </button>
              </form>
            </div>

          </div>
        </div>
      </section>

      {/* FOOTER */}
      <PublicFooter />

    </div>
  );
}

