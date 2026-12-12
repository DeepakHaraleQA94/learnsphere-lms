'use client';

import React, { useState, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useLMS } from '@/lib/store';
import { UserRole } from '@/types';
import Link from 'next/link';
import {
  GraduationCap,
  Briefcase,
  Building2,
  ShieldCheck,
  ArrowRight,
  Sparkles,
  Lock,
  Mail,
  CheckCircle2,
  AlertCircle,
  Eye,
  EyeOff,
  ChevronLeft,
  KeyRound,
  Loader2
} from 'lucide-react';

const loginRoles: { role: UserRole; label: string; icon: typeof GraduationCap }[] = [
  { role: 'STUDENT', label: 'Student', icon: GraduationCap },
  { role: 'TUTOR', label: 'Tutor / Faculty', icon: Briefcase },
  { role: 'INSTITUTE_ADMIN', label: 'Institute Admin', icon: Building2 },
  { role: 'SUPER_ADMIN', label: 'Super Admin', icon: ShieldCheck }
];

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { loginUser } = useLMS();
  const queryIdentifier = searchParams.get('username') || searchParams.get('email') || '';
  const queryRole = searchParams.get('role');
  const initialRole = queryRole && ['STUDENT', 'TUTOR', 'INSTITUTE_ADMIN', 'SUPER_ADMIN'].includes(queryRole)
    ? queryRole as UserRole
    : 'STUDENT';
  const isRegisteredQuery = searchParams.get('registered') === '1' || searchParams.get('registered') === 'true';

  const [loginIdentifier, setLoginIdentifier] = useState(queryIdentifier);
  const [password, setPassword] = useState('');
  const [selectedRole, setSelectedRole] = useState<UserRole>(initialRole);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const isRegisteredSuccess = isRegisteredQuery;
  const [showPassword, setShowPassword] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setIsLoading(true);

    const result = await loginUser(loginIdentifier, selectedRole, password);
    if (result.success) {
      router.push('/portal');
    } else {
      setIsLoading(false);
      setErrorMessage(result.message || 'Authentication failed. Please check your credentials.');
    }
  };

  return (
    <div className="w-full max-w-md rounded-3xl border border-slate-200/90 bg-white p-6 sm:p-8 shadow-2xl space-y-6">
      <div className="text-center space-y-1.5">
        <span className="text-[10px] font-extrabold uppercase tracking-widest px-3 py-1 rounded-full bg-blue-50 text-blue-700 border border-blue-200 inline-flex items-center gap-1.5">
          <Sparkles className="w-3 h-3 text-blue-600" />
          <span>Secure Multi-Tenant Gateway</span>
        </span>
        <h1 className="text-2xl font-black text-slate-900 tracking-tight">Sign In to Your Portal</h1>
        <p className="text-xs text-slate-500">
          Enter your authorized credentials to access your dashboard
        </p>
      </div>

      <div className="space-y-2">
        <div className="text-[11px] font-bold text-slate-500">Choose account role:</div>
        <div className="grid grid-cols-2 gap-2">
          {loginRoles.map(({ role, label, icon: Icon }) => {
            const isCurrent = selectedRole === role;
            return (
              <button
                key={role}
                type="button"
                aria-pressed={isCurrent}
                onClick={() => setSelectedRole(role)}
                className={`flex items-center gap-2 rounded-2xl border p-2.5 text-left text-xs transition-all ${
                  isCurrent
                    ? 'border-blue-300 bg-blue-50 text-blue-800 ring-2 ring-blue-500/15'
                    : 'border-slate-200 bg-slate-50/80 text-slate-700 hover:bg-slate-100'
                }`}
              >
                <Icon className={`h-4 w-4 shrink-0 ${isCurrent ? 'text-blue-700' : 'text-slate-500'}`} />
                <span className="font-bold">{label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Registration Success Notification */}
      {isRegisteredSuccess && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-start gap-3 animate-in fade-in">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
          <div className="space-y-0.5">
            <div className="font-bold text-emerald-950">Registration Complete!</div>
            <div className="text-emerald-700 text-[11px] leading-relaxed">
              Your profile has been provisioned on the campus network. Please enter your password to sign in.
            </div>
          </div>
        </div>
      )}

      {/* Error Message */}
      {errorMessage && (
        <div className="p-3.5 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-start gap-2.5 animate-in fade-in">
          <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
          <div className="leading-relaxed font-medium">{errorMessage}</div>
        </div>
      )}

      {/* Login Form */}
      <form onSubmit={handleLogin} className="space-y-4">
        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
            <Mail className="w-3.5 h-3.5 text-blue-600" />
            <span>Username or Email</span>
          </label>
          <input
            type="text"
            autoComplete="username"
            value={loginIdentifier}
            onChange={(e) => setLoginIdentifier(e.target.value)}
            required
            placeholder="username or your-email@domain.com"
            className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all font-medium"
          />
        </div>

        <div className="space-y-1.5">
          <div>
            <label className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
              <Lock className="w-3.5 h-3.5 text-blue-600" />
              <span>Password</span>
            </label>
          </div>
          <div className="relative">
            <input
              type={showPassword ? 'text' : 'password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              placeholder="••••••••"
              className="w-full px-3.5 py-2.5 pr-10 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all font-mono font-medium"
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600"
            >
              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Selected Role Indicator */}
        <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200 text-[11px] text-slate-700 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <KeyRound className="w-4 h-4 text-blue-600 shrink-0" />
            <span>Target Role: <strong className="text-slate-900">{selectedRole}</strong></span>
          </div>
          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-100 text-blue-700">
            Isolated Session
          </span>
        </div>

        <button
          type="submit"
          disabled={isLoading}
          className="w-full py-3 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-lg shadow-blue-600/25 transition-all flex items-center justify-center gap-2 group disabled:opacity-60 cursor-pointer"
        >
          {isLoading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Authenticating with Server...</span>
            </>
          ) : (
            <>
              <span>Sign In to Dashboard</span>
              <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
            </>
          )}
        </button>
      </form>

      <div className="pt-2 text-center text-xs text-slate-500 border-t border-slate-100 space-y-1">
        <div>
          Are you a Student or Faculty?{' '}
          <Link href="/register" className="font-bold text-blue-600 hover:underline">
            Register your account here
          </Link>
        </div>
        <p className="text-[11px] text-slate-400">
          Institutes are onboarded directly by the Super Admin governance team.
        </p>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col justify-between selection:bg-blue-600 selection:text-white relative overflow-hidden font-sans">
      {/* Background Soft Modern Lighting */}
      <div className="absolute top-0 left-1/4 -mt-32 w-96 h-96 bg-blue-100/60 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-0 right-1/4 -mb-32 w-96 h-96 bg-indigo-100/60 rounded-full blur-3xl pointer-events-none" />

      {/* Header */}
      <header className="px-6 py-5 flex items-center justify-between z-10 max-w-7xl mx-auto w-full">
        <Link href="/" className="flex items-center gap-2.5 group">
          <img
            src="/intelskill-logo.svg"
            alt="IntelSkill"
            className="h-11 w-11 drop-shadow-sm group-hover:scale-105 transition-transform duration-300"
          />
          <div className="flex flex-col leading-tight">
            <span className="font-black text-xl tracking-tight bg-gradient-to-r from-amber-500 via-slate-800 to-cyan-600 bg-clip-text text-transparent">
              IntelSkill
            </span>
            <span className="text-[9px] font-bold tracking-widest text-slate-400 uppercase">AI · LMS Platform</span>
          </div>
        </Link>

        <Link
          href="/"
          className="flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-blue-600 transition-colors"
        >
          <ChevronLeft className="w-4 h-4" />
          <span>Back to Home</span>
        </Link>
      </header>

      {/* Form Container */}
      <div className="flex-1 flex items-center justify-center p-4 z-10 my-4">
        <Suspense fallback={<div className="text-xs text-slate-500">Loading sign in form...</div>}>
          <LoginForm />
        </Suspense>
      </div>

      {/* Footer */}
      <footer className="py-4 text-center text-slate-400 text-xs z-10">
        © 2026 IntelSkill LMS • Enterprise Multi-Institute Architecture
      </footer>
    </div>
  );
}

