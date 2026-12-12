'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useLMS } from '@/lib/store';
import Link from 'next/link';
import confetti from 'canvas-confetti';
import {
  GraduationCap,
  Briefcase,
  Building2,
  Sparkles,
  ArrowRight,
  CheckCircle2,
  Mail,
  Phone,
  User,
  Lock,
  Eye,
  EyeOff,
  AlertCircle,
  Loader2,
  Globe
} from 'lucide-react';

export default function RegisterPage() {
  const router = useRouter();
  const { registerStudent, registerTutor, registerInstitute, institutes } = useLMS();

  const [roleType, setRoleType] = useState<'STUDENT' | 'TUTOR' | 'INSTITUTE'>('STUDENT');
  const [learningMode, setLearningMode] = useState<'INDEPENDENT' | 'INSTITUTE'>('INDEPENDENT');
  const [selectedInstitute, setSelectedInstitute] = useState(institutes.find(i => i.status === 'Active')?.code || 'ABC001');

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [mobile, setMobile] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Student
  const [qualification, setQualification] = useState('B.Tech Computer Science');
  const [skillsInput, setSkillsInput] = useState('Java, Python, SQL');

  // Tutor
  const [specialization, setSpecialization] = useState('Java & Spring Boot Microservices');
  const [experience, setExperience] = useState('5+ Years');
  const [githubUrl, setGithubUrl] = useState('');
  const [linkedinUrl, setLinkedinUrl] = useState('');

  // Institute registration
  const [instName, setInstName] = useState('');
  const [instCode, setInstCode] = useState('');
  const [instCity, setInstCity] = useState('');
  const [instState, setInstState] = useState('');

  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successNotice, setSuccessNotice] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (password.trim().length < 8) {
      setErrorMessage('Password must be at least 8 characters long.');
      return;
    }
    if (password !== confirmPassword) {
      setErrorMessage('Passwords do not match.');
      return;
    }

    setIsLoading(true);

    if (roleType === 'INSTITUTE') {
      try {
        const created = await registerInstitute({
          name: instName,
          code: instCode || undefined,
          city: instCity || 'Bengaluru',
          state: instState || 'Karnataka',
          adminName: `${firstName} ${lastName}`.trim(),
          adminEmail: email,
          adminPassword: password,
          mobile,
          pendingApproval: true
        });
        setSuccessNotice(`Institute "${created.name}" (${created.code}) submitted for Super Admin approval!`);
        try { confetti({ particleCount: 90, spread: 70, origin: { y: 0.6 } }); } catch {}
        setTimeout(() => router.push('/login'), 2200);
      } catch (error) {
        setErrorMessage(error instanceof Error ? error.message : 'Institute registration failed. Please try again.');
        setIsLoading(false);
      }
      return;
    }

    const skills = skillsInput.split(',').map(s => s.trim()).filter(Boolean);
    const isInd = learningMode === 'INDEPENDENT';

    const res =
      roleType === 'STUDENT'
        ? await registerStudent({
            firstName,
            lastName,
            email,
            password,
            mobile,
            qualification,
            skills,
            isIndependent: isInd,
            instituteCode: isInd ? 'INDEPENDENT' : selectedInstitute
          })
        : await registerTutor({
            firstName,
            lastName,
            email,
            password,
            mobile,
            qualification,
            specialization,
            experience,
            skills,
            githubUrl,
            linkedinUrl,
            isIndependent: isInd,
            instituteCode: isInd ? 'INDEPENDENT' : selectedInstitute
          });

    setIsLoading(false);

    if (res.success) {
      setSuccessNotice(`Unified IntelSkill account created for ${email}! Redirecting to sign in...`);
      try { confetti({ particleCount: 100, spread: 80, origin: { y: 0.6 } }); } catch {}
      setTimeout(() => {
        router.push(`/login?registered=1&email=${encodeURIComponent(email)}&role=${roleType}`);
      }, 1800);
    } else {
      setErrorMessage(res.message || 'Registration failed.');
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col justify-between font-sans">
      <header className="px-6 py-5 flex items-center justify-between max-w-7xl mx-auto w-full">
        <Link href="/" className="flex items-center gap-3">
          <img src="/intelskill-logo.svg" alt="IntelSkill" className="h-10 w-10" />
          <div>
            <span className="font-extrabold text-lg text-slate-900">IntelSkill</span>
            <span className="text-[10px] ml-2 uppercase font-bold px-1.5 py-0.5 rounded bg-blue-100 text-blue-700">Unified Account</span>
          </div>
        </Link>
        <Link href="/login" className="text-xs font-semibold text-slate-600 hover:text-blue-600">
          Already registered? <span className="text-blue-600 font-bold underline">Sign In</span>
        </Link>
      </header>

      <div className="flex-1 flex items-center justify-center p-4 my-4">
        <div className="w-full max-w-2xl rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 shadow-xl space-y-5">
          <div className="text-center space-y-1.5">
            <span className="text-[10px] font-extrabold uppercase tracking-widest px-3 py-1 rounded-full bg-blue-50 text-blue-700 border border-blue-200 inline-flex items-center gap-1.5">
              <Sparkles className="w-3 h-3 text-blue-600" />
              <span>One Account · Independent & Institute Learning</span>
            </span>
            <h1 className="text-2xl font-black text-slate-900">Create Your IntelSkill Account</h1>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              Register independently or link with an institute. You never need a second account when invited by an institute.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-2 p-1.5 rounded-2xl bg-slate-100 border border-slate-200">
            {[
              { id: 'STUDENT', label: 'Student', icon: GraduationCap },
              { id: 'TUTOR', label: 'Tutor', icon: Briefcase },
              { id: 'INSTITUTE', label: 'Institute', icon: Building2 }
            ].map(tab => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setRoleType(tab.id as 'STUDENT' | 'TUTOR' | 'INSTITUTE')}
                  className={`py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer ${
                    roleType === tab.id ? 'bg-white text-blue-700 shadow-sm border border-slate-200' : 'text-slate-600'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {successNotice && (
            <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center gap-2.5">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
              <span>{successNotice}</span>
            </div>
          )}

          {errorMessage && (
            <div className="p-3.5 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-xs font-medium flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3.5 text-xs">
            {roleType !== 'INSTITUTE' && (
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-2.5">
                <div className="font-bold text-slate-700">Learning / Teaching Mode</div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setLearningMode('INDEPENDENT')}
                    className={`p-2.5 rounded-xl border font-bold flex items-center justify-center gap-1.5 cursor-pointer ${
                      learningMode === 'INDEPENDENT' ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-white text-slate-700 border-slate-200'
                    }`}
                  >
                    <Globe className="w-3.5 h-3.5" />
                    <span>Independent (No Institute)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setLearningMode('INSTITUTE')}
                    className={`p-2.5 rounded-xl border font-bold flex items-center justify-center gap-1.5 cursor-pointer ${
                      learningMode === 'INSTITUTE' ? 'bg-blue-600 text-white border-blue-600' : 'bg-white text-slate-700 border-slate-200'
                    }`}
                  >
                    <Building2 className="w-3.5 h-3.5" />
                    <span>Join an Institute</span>
                  </button>
                </div>

                {learningMode === 'INSTITUTE' && (
                  <select
                    value={selectedInstitute}
                    onChange={e => setSelectedInstitute(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl bg-white border border-slate-200 font-semibold"
                  >
                    {institutes.filter(i => i.status === 'Active').map(inst => (
                      <option key={inst.code} value={inst.code}>
                        {inst.name} ({inst.code}) — {inst.city}
                      </option>
                    ))}
                  </select>
                )}
              </div>
            )}

            {roleType === 'INSTITUTE' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3.5 rounded-2xl bg-purple-50/60 border border-purple-200">
                <input
                  required
                  placeholder="Institute Name (e.g., Horizon Tech University)"
                  value={instName}
                  onChange={e => setInstName(e.target.value)}
                  className="px-3 py-2.5 rounded-xl bg-white border border-purple-200"
                />
                <input
                  placeholder="Preferred Code (e.g., HTU005)"
                  value={instCode}
                  onChange={e => setInstCode(e.target.value)}
                  className="px-3 py-2.5 rounded-xl bg-white border border-purple-200"
                />
                <input
                  placeholder="City"
                  value={instCity}
                  onChange={e => setInstCity(e.target.value)}
                  className="px-3 py-2.5 rounded-xl bg-white border border-purple-200"
                />
                <input
                  placeholder="State"
                  value={instState}
                  onChange={e => setInstState(e.target.value)}
                  className="px-3 py-2.5 rounded-xl bg-white border border-purple-200"
                />
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="relative">
                <User className="w-3.5 h-3.5 absolute left-3 top-3 text-slate-400" />
                <input required placeholder="First Name *" value={firstName} onChange={e => setFirstName(e.target.value)} className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200" />
              </div>
              <input required placeholder="Last Name *" value={lastName} onChange={e => setLastName(e.target.value)} className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200" />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="relative">
                <Mail className="w-3.5 h-3.5 absolute left-3 top-3 text-slate-400" />
                <input type="email" required placeholder="Email Address *" value={email} onChange={e => setEmail(e.target.value)} className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200" />
              </div>
              <div className="relative">
                <Phone className="w-3.5 h-3.5 absolute left-3 top-3 text-slate-400" />
                <input placeholder="Mobile Number" value={mobile} onChange={e => setMobile(e.target.value)} className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200" />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="relative">
                <Lock className="w-3.5 h-3.5 absolute left-3 top-3 text-slate-400" />
                <input type={showPassword ? 'text' : 'password'} required minLength={8} placeholder="Password (min 8 chars) *" autoComplete="new-password" value={password} onChange={e => setPassword(e.target.value)} className="w-full pl-9 pr-9 py-2.5 rounded-xl bg-slate-50 border border-slate-200" />
                <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-2.5 text-slate-400 cursor-pointer">
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              <input type="password" required placeholder="Confirm Password *" value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200" />
            </div>

            {roleType === 'STUDENT' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input placeholder="Qualification (e.g., B.Tech CSE)" value={qualification} onChange={e => setQualification(e.target.value)} className="px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200" />
                <input placeholder="Skills (comma separated)" value={skillsInput} onChange={e => setSkillsInput(e.target.value)} className="px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200" />
              </div>
            )}

            {roleType === 'TUTOR' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input placeholder="Specialization (e.g., Spring Boot & Microservices)" value={specialization} onChange={e => setSpecialization(e.target.value)} className="px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200" />
                <input placeholder="Experience (e.g., 5+ Years)" value={experience} onChange={e => setExperience(e.target.value)} className="px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200" />
                <input placeholder="GitHub Profile URL" value={githubUrl} onChange={e => setGithubUrl(e.target.value)} className="px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200" />
                <input placeholder="LinkedIn Profile URL" value={linkedinUrl} onChange={e => setLinkedinUrl(e.target.value)} className="px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200" />
              </div>
            )}

            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-3 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white font-extrabold text-xs shadow-lg flex items-center justify-center gap-2 cursor-pointer"
            >
              {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <><span>Create Account</span><ArrowRight className="w-4 h-4" /></>}
            </button>
          </form>
        </div>
      </div>

      <footer className="py-4 text-center text-slate-400 text-xs">© 2026 IntelSkill — From Learning to Placement</footer>
    </div>
  );
}
