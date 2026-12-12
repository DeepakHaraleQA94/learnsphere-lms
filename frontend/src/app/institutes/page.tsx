'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import PublicNavbar from '@/components/layout/PublicNavbar';
import PublicFooter from '@/components/layout/PublicFooter';
import {
  Building2,
  ShieldCheck,
  Users,
  GraduationCap,
  Award,
  Sparkles,
  ArrowRight,
  CheckCircle2,
  Database,
  Lock,
  Globe,
  FileCheck,
  Server
} from 'lucide-react';

export default function InstitutesPage() {
  const [onboardSubmitted, setOnboardSubmitted] = useState(false);
  const [formData, setFormData] = useState({
    instituteName: '',
    adminName: '',
    email: '',
    phone: '',
    approxStudents: '5000+'
  });

  const instituteFleet = [
    {
      id: 'iit-bombay',
      name: 'Indian Institute of Technology Bombay',
      abbr: 'IIT Bombay',
      location: 'Powai, Mumbai, Maharashtra',
      established: '1958',
      nirfRank: '#1 Engineering',
      students: '4,850 B.Tech & M.Tech',
      facultyLead: 'Prof. Subhasis Chaudhuri',
      specialization: 'Advanced Computer Science, Distributed Systems & AI Research',
      badge: 'Tier-1 Lead Campus',
      color: 'from-amber-600 to-orange-600'
    },
    {
      id: 'iit-delhi',
      name: 'Indian Institute of Technology Delhi',
      abbr: 'IIT Delhi',
      location: 'Hauz Khas, New Delhi',
      established: '1961',
      nirfRank: '#2 Engineering',
      students: '4,200 Engineering Scholars',
      facultyLead: 'Prof. Rangan Banerjee',
      specialization: 'Yardi School of AI, Microservices & Quantum Computing',
      badge: 'National Innovation Hub',
      color: 'from-blue-600 to-indigo-600'
    },
    {
      id: 'bits-pilani',
      name: 'Birla Institute of Technology and Science',
      abbr: 'BITS Pilani',
      location: 'Pilani, Rajasthan & Goa Campuses',
      established: '1964',
      nirfRank: 'Top Private Tech',
      students: '5,600 Dual Degree Learners',
      facultyLead: 'Prof. V. Ramgopal Rao',
      specialization: 'Software Architecture, Cloud Scalability & Entrepreneurship Lab',
      badge: 'Premier Multi-Campus Fleet',
      color: 'from-purple-600 to-pink-600'
    },
    {
      id: 'iisc-bangalore',
      name: 'Indian Institute of Science Bangalore',
      abbr: 'IISc Bangalore',
      location: 'Bangalore, Karnataka',
      established: '1909',
      nirfRank: '#1 Overall University',
      students: '2,100 Research Scholars',
      facultyLead: 'Prof. Govindan Rangarajan',
      specialization: 'Computational Data Sciences, Neural Networks & Supercomputing',
      badge: 'Apex Science Institute',
      color: 'from-emerald-600 to-teal-600'
    },
    {
      id: 'nit-trichy',
      name: 'National Institute of Technology Tiruchirappalli',
      abbr: 'NIT Trichy',
      location: 'Tiruchirappalli, Tamil Nadu',
      established: '1964',
      nirfRank: '#1 NIT in India',
      students: '3,800 B.Tech & MCA Candidates',
      facultyLead: 'Dr. G. Aghila',
      specialization: 'Operating System Kernels, Database Engines & Network Security',
      badge: 'Top National Institute',
      color: 'from-cyan-600 to-blue-600'
    },
    {
      id: 'iiit-hyderabad',
      name: 'International Institute of Information Technology',
      abbr: 'IIIT Hyderabad',
      location: 'Gachibowli, Hyderabad, Telangana',
      established: '1998',
      nirfRank: 'Leading CS Research',
      students: '2,400 B.Tech & PhD Scholars',
      facultyLead: 'Prof. P. J. Narayanan',
      specialization: 'Kohli Center on Intelligent Systems, Computer Vision & Robotics',
      badge: 'AI Research Powerhouse',
      color: 'from-rose-600 to-red-600'
    }
  ];

  const handleOnboardSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setOnboardSubmitted(true);
  };

  return (
    <div className="min-h-screen bg-[#FDFDFE] text-slate-900 flex flex-col font-sans selection:bg-emerald-600 selection:text-white relative overflow-x-hidden">
      
      {/* Background Ambient Glow */}
      <div className="absolute top-0 right-0 w-[600px] h-[600px] bg-gradient-to-bl from-emerald-100/50 via-teal-100/30 to-transparent blur-3xl pointer-events-none -z-10" />
      <div className="absolute top-[500px] left-0 w-[550px] h-[550px] bg-gradient-to-tr from-amber-100/35 via-blue-100/25 to-transparent blur-3xl pointer-events-none -z-10" />

      {/* Shared Executive Navbar */}
      <PublicNavbar />

      {/* HERO SECTION */}
      <section className="pt-10 sm:pt-14 pb-14 px-4 sm:px-6 lg:px-10 max-w-7xl mx-auto w-full">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          
          {/* Left Hero Content */}
          <div className="lg:col-span-6 space-y-6 text-left">
            <div className="inline-flex items-center gap-2 text-xs font-bold tracking-wide text-emerald-950 bg-emerald-50 px-3.5 py-1.5 rounded-full border border-emerald-300 shadow-2xs">
              <Building2 className="w-3.5 h-3.5 text-emerald-600 animate-pulse" />
              <span>Multi-Tenant Sovereign Academic Fleet • NEP 2026</span>
            </div>

            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black text-slate-950 tracking-tight leading-[1.12]">
              Empowering India&apos;s{' '}
              <span className="bg-gradient-to-r from-emerald-600 via-teal-600 to-blue-600 bg-clip-text text-transparent">
                Premier Engineering
              </span>{' '}
              Institutions.
            </h1>

            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
              IntelSkill serves as the national academic OS for IITs, NITs, and premier state universities. Each institution operates in complete data sovereignty with zero cross-tenant leakage, customized curriculum tracks, and automated AICTE OBE compliance.
            </p>

            {/* Metrics */}
            <div className="grid grid-cols-3 gap-3 pt-2">
              <div className="p-3.5 rounded-2xl bg-white border border-slate-200 shadow-2xs">
                <div className="text-xl font-black text-emerald-700 font-mono">45+</div>
                <div className="text-[11px] text-slate-500 font-medium">Campuses Active</div>
              </div>
              <div className="p-3.5 rounded-2xl bg-white border border-slate-200 shadow-2xs">
                <div className="text-xl font-black text-[#000080] font-mono">100%</div>
                <div className="text-[11px] text-slate-500 font-medium">Data Sovereignty</div>
              </div>
              <div className="p-3.5 rounded-2xl bg-white border border-slate-200 shadow-2xs">
                <div className="text-xl font-black text-amber-700 font-mono">14,800+</div>
                <div className="text-[11px] text-slate-500 font-medium">B.Tech Learners</div>
              </div>
            </div>

            {/* CTAs */}
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <a
                href="#fleet"
                className="px-6 py-3 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white font-bold text-xs sm:text-sm shadow-md shadow-emerald-600/25 transition-all flex items-center gap-2 hover:scale-105"
              >
                <Building2 className="w-4 h-4" />
                <span>Explore Campus Fleet</span>
              </a>
              <a
                href="#onboard"
                className="px-6 py-3 rounded-xl bg-white hover:bg-slate-50 text-slate-800 font-bold text-xs sm:text-sm border border-slate-300 transition-all shadow-2xs flex items-center gap-2 hover:border-emerald-400"
              >
                <FileCheck className="w-4 h-4 text-emerald-600" />
                <span>Request Campus Onboarding</span>
              </a>
            </div>
          </div>

          {/* Right Hero Visual Stage */}
          <div className="lg:col-span-6 relative">
            <div className="relative rounded-3xl border border-emerald-200/80 bg-white/80 backdrop-blur-xl p-3 sm:p-4 shadow-2xl shadow-emerald-950/10">
              <div className="relative rounded-2xl overflow-hidden aspect-[16/10] bg-slate-950 border border-slate-800 shadow-inner group">
                <img
                  src="/images/students_coding.jpg"
                  alt="Students on university campus collaborating"
                  className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-700"
                />

                {/* Top Left Floating Status */}
                <div className="absolute top-3.5 left-3.5 px-3 py-1.5 rounded-full bg-slate-950/80 backdrop-blur-md border border-white/20 text-white text-[11px] font-mono flex items-center gap-2 shadow-lg">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                  <span>National Institutional Network • 100% Isolated</span>
                </div>

                {/* Top Right NIRF Badge */}
                <div className="absolute top-3.5 right-3.5 p-2.5 sm:p-3 rounded-2xl bg-slate-950/85 backdrop-blur-xl border border-emerald-400/40 text-white shadow-2xl flex items-center gap-2.5">
                  <Award className="w-4 h-4 text-amber-400" />
                  <div className="text-left">
                    <div className="text-[10px] font-bold text-amber-300 uppercase tracking-wide">AICTE Fleet</div>
                    <div className="text-xs font-black text-white">Tier-1 Accreditations</div>
                  </div>
                </div>

                {/* Bottom Overlay Bar */}
                <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-slate-950/95 via-slate-950/70 to-transparent p-4 text-white flex items-center justify-between">
                  <div>
                    <div className="text-xs font-bold">Multi-Tenant Database Row-Level Isolation (RLS)</div>
                    <div className="text-[11px] text-slate-300">Individual encryption keys per university tenant with zero data crossover</div>
                  </div>
                  <Link
                    href="/portal"
                    className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-md transition-all"
                  >
                    Campus Portal
                  </Link>
                </div>
              </div>
            </div>
          </div>

        </div>
      </section>

      {/* CAMPUS FLEET DIRECTORY SECTION */}
      <section id="fleet" className="py-16 px-4 sm:px-6 lg:px-10 max-w-7xl mx-auto w-full border-t border-slate-200/80 space-y-8">
        <div>
          <div className="text-xs font-mono uppercase tracking-widest text-emerald-700 font-semibold">
            [ Verified Partner Institutions ]
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-950 tracking-tight">
            Member Campus Fleet
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Top tier Indian technological institutes operating live courses, online code compilers, and voice AI interview evaluation on IntelSkill.
          </p>
        </div>

        {/* Directory Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {instituteFleet.map((inst) => (
            <div
              key={inst.id}
              className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs hover:shadow-xl transition-all space-y-4 flex flex-col justify-between"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold tracking-wide bg-emerald-50 text-emerald-800 border border-emerald-300">
                    {inst.badge}
                  </span>
                  <span className="font-mono text-xs text-amber-700 font-bold">
                    {inst.nirfRank}
                  </span>
                </div>

                <div className="space-y-1">
                  <h3 className="text-lg font-black text-slate-950 leading-snug">
                    {inst.name}
                  </h3>
                  <div className="text-xs text-slate-500 font-medium">
                    {inst.location} • Est. {inst.established}
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100 space-y-2 text-xs">
                  <div className="flex items-center justify-between text-slate-600">
                    <span className="font-bold text-slate-700">Learner Community:</span>
                    <span className="font-mono font-bold text-emerald-700">{inst.students}</span>
                  </div>
                  <div className="text-slate-600 leading-relaxed">
                    <strong className="text-slate-800">Key Lab:</strong> {inst.specialization}
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                <span className="text-slate-400 font-mono text-[11px]">
                  Tenant ID: ls-{inst.id}
                </span>

                <Link
                  href={`/login?role=STUDENT&institute=${inst.id}`}
                  className="px-4 py-2 rounded-xl bg-slate-950 hover:bg-slate-800 text-white font-bold text-xs shadow-xs transition-all flex items-center gap-1.5"
                >
                  <span>Enter Campus</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* MULTI-TENANT ISOLATION ARCHITECTURE */}
      <section className="py-16 px-4 sm:px-6 lg:px-10 max-w-7xl mx-auto w-full border-t border-slate-200/80 space-y-8">
        <div className="max-w-2xl space-y-2">
          <div className="text-xs font-mono uppercase tracking-widest text-emerald-700 font-semibold">
            [ Security & Data Sovereignty Architecture ]
          </div>
          <h2 className="text-2xl sm:text-3xl font-black text-slate-950 tracking-tight">
            100% Institutional Data Isolation
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
            Built to satisfy strict Indian sovereign cloud policies, AICTE accreditation protocols, and Digital Personal Data Protection (DPDP) regulations.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="p-6 rounded-2xl bg-white border border-slate-200 shadow-2xs space-y-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold">
              <Database className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-base text-slate-950">Tenant Row-Level Security (RLS)</h3>
            <p className="text-xs text-slate-500 leading-relaxed">
              Every database query strictly enforces <code className="bg-slate-100 px-1 py-0.5 rounded text-slate-800">tenant_id</code> isolation at the Postgres kernel level, making accidental cross-campus data leakage impossible.
            </p>
          </div>

          <div className="p-6 rounded-2xl bg-white border border-slate-200 shadow-2xs space-y-3">
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center font-bold">
              <Globe className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-base text-slate-950">Custom Campus Subdomains</h3>
            <p className="text-xs text-slate-500 leading-relaxed">
              Campuses can route student traffic through dedicated subdomains such as <code className="bg-slate-100 px-1 py-0.5 rounded text-slate-800">iitb.IntelSkill.in</code> with institutional branding and SAML SSO integration.
            </p>
          </div>

          <div className="p-6 rounded-2xl bg-white border border-slate-200 shadow-2xs space-y-3">
            <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center font-bold">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-base text-slate-950">NEP 2026 Outcome-Based Education</h3>
            <p className="text-xs text-slate-500 leading-relaxed">
              Automated course outcome (CO) and program outcome (PO) attainment calculation to streamline NBA/NAAC accreditation reports with zero manual overhead.
            </p>
          </div>
        </div>
      </section>

      {/* INSTITUTION ONBOARDING FORM */}
      <section id="onboard" className="py-16 px-4 sm:px-6 lg:px-10 max-w-7xl mx-auto w-full border-t border-slate-200/80 space-y-8">
        <div className="rounded-3xl border border-emerald-300/80 bg-gradient-to-br from-emerald-50 via-teal-50 to-white p-8 sm:p-12 shadow-xl">
          <div className="max-w-2xl mx-auto text-center space-y-3 mb-8">
            <span className="text-xs font-mono uppercase tracking-widest text-emerald-800 font-bold">
              [ Campus Administration Onboarding ]
            </span>
            <h2 className="text-2xl sm:text-3xl font-black text-slate-950 tracking-tight">
              Bring IntelSkill to Your University Campus
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              Deploy in-browser 6-language code compilers, voice AI placement interview suites, and virtual smart auditoriums throughout your institute.
            </p>
          </div>

          {onboardSubmitted ? (
            <div className="max-w-md mx-auto p-6 rounded-2xl bg-white border border-emerald-300 text-center space-y-3 shadow-md">
              <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <h3 className="font-bold text-lg text-slate-900">Onboarding Request Received</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Thank you, <strong className="text-slate-900">{formData.adminName}</strong>. Our institutional implementation team will contact you at <strong className="text-slate-900">{formData.email}</strong> within 24 business hours to set up your dedicated tenant node.
              </p>
              <button
                onClick={() => setOnboardSubmitted(false)}
                className="text-xs font-bold text-emerald-700 hover:text-emerald-800 underline pt-2"
              >
                Submit another inquiry
              </button>
            </div>
          ) : (
            <form onSubmit={handleOnboardSubmit} className="max-w-xl mx-auto space-y-4 bg-white p-6 sm:p-8 rounded-2xl border border-slate-200 shadow-md">
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">Institution / University Name</label>
                <input
                  type="text"
                  required
                  value={formData.instituteName}
                  onChange={(e) => setFormData({ ...formData, instituteName: e.target.value })}
                  placeholder="e.g. National Institute of Technology Calicut"
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-xs text-slate-900 focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">Dean / Administrator Name</label>
                  <input
                    type="text"
                    required
                    value={formData.adminName}
                    onChange={(e) => setFormData({ ...formData, adminName: e.target.value })}
                    placeholder="Prof. S. Narayanan"
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-xs text-slate-900 focus:outline-none focus:border-emerald-500"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">Official Campus Email</label>
                  <input
                    type="email"
                    required
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    placeholder="dean.academic@nitc.ac.in"
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-xs text-slate-900 focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">Contact Phone Number</label>
                  <input
                    type="tel"
                    required
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    placeholder="+91 98765 43210"
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-xs text-slate-900 focus:outline-none focus:border-emerald-500"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">Estimated Student Count</label>
                  <select
                    value={formData.approxStudents}
                    onChange={(e) => setFormData({ ...formData, approxStudents: e.target.value })}
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-xs text-slate-900 focus:outline-none focus:border-emerald-500 bg-white"
                  >
                    <option value="1000-3000">1,000 - 3,000 Students</option>
                    <option value="3000-7000">3,000 - 7,000 Students</option>
                    <option value="7000+">7,000+ Students (State University)</option>
                  </select>
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-3 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white font-bold text-xs sm:text-sm shadow-md shadow-emerald-600/25 transition-all flex items-center justify-center gap-2 cursor-pointer hover:scale-[1.01]"
              >
                <span>Submit Campus Provisioning Request</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          )}
        </div>
      </section>

      {/* FOOTER */}
      <PublicFooter />

    </div>
  );
}

