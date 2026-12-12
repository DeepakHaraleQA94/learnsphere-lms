'use client';

import React, { useState } from 'react';
import { useLMS } from '@/lib/store';
import {
  Building2,
  Users,
  Plus,
  CheckCircle2,
  GraduationCap,
  Cpu,
  Code2
} from 'lucide-react';
import { DashboardHero, DashboardMetricCard } from '@/components/shared/DashboardPrimitives';
import JobPostingManager from '@/components/shared/JobPostingManager';

interface SuperAdminDashboardProps {
  currentTab?: string;
  onNavigate?: (tabId: string) => void;
}

export default function SuperAdminDashboard({ currentTab = 'dashboard', onNavigate }: SuperAdminDashboardProps) {
  const {
    institutes,
    users,
    subscriptionPlans,
    supportTickets,
    auditLogs,
    problems,
    jobOpenings,
    jobApplications,
    provisionInstitute,
    approveOrRejectInstitute,
    verifyTutor,
    toggleUserStatus,
    updateTicketStatus,
    createJobOpening,
    toggleJobStatus,
    addPracticeProblem,
    deletePracticeProblem
  } = useLMS();

  const [notice, setNotice] = useState<string | null>(null);
  const [noticeType, setNoticeType] = useState<'success' | 'error'>('success');
  const [showInstModal, setShowInstModal] = useState(false);
  const [instName, setInstName] = useState('');
  const [instCode, setInstCode] = useState('');
  const [instCity, setInstCity] = useState('Bengaluru');
  const [adminName, setAdminName] = useState('');
  const [adminEmail, setAdminEmail] = useState('');
  const [plan, setPlan] = useState('Enterprise');
  const [savingInstitute, setSavingInstitute] = useState(false);
  const [instituteProvisionError, setInstituteProvisionError] = useState<string | null>(null);
  const [createdInstituteCredentials, setCreatedInstituteCredentials] = useState<{
    name: string;
    email: string;
    username: string;
    password: string;
  } | null>(null);
  const [challengeForm, setChallengeForm] = useState({
    title: '',
    category: '',
    language: 'java',
    difficulty: 'Easy',
    description: '',
    inputFormat: '',
    outputFormat: '',
    sampleInput: '',
    sampleOutput: '',
    starterCode: ''
  });
  const [challengeCases, setChallengeCases] = useState([{ input: '', expectedOutput: '', hidden: false }]);
  const [challengeError, setChallengeError] = useState<string | null>(null);
  const [savingChallenge, setSavingChallenge] = useState(false);

  // AI & Platform Settings state
  const [aiModelProvider, setAiModelProvider] = useState('Gemini 2.5 Enterprise');
  const [sandboxTimeout, setSandboxTimeout] = useState('1500 ms');

  const notify = (msg: string) => {
    setNoticeType('success');
    setNotice(msg);
    setTimeout(() => setNotice(null), 4000);
  };
  const notifyError = (msg: string) => {
    setNoticeType('error');
    setNotice(msg);
    setTimeout(() => setNotice(null), 5000);
  };

  const individualTutors = users.filter(u => u.role === 'TUTOR');
  const individualStudents = users.filter(u => u.role === 'STUDENT');
  const pendingInstitutes = institutes.filter(i => i.status === 'Pending');

  const handleCreateInstitute = async (e: React.FormEvent) => {
    e.preventDefault();
    setInstituteProvisionError(null);
    setSavingInstitute(true);
    try {
      const result = await provisionInstitute({
        name: instName,
        code: instCode || undefined,
        city: instCity,
        adminName,
        adminEmail,
        plan
      });
      if (!result.temporaryPassword) {
        throw new Error('The institute was created but initial administrator credentials were not returned.');
      }
      setCreatedInstituteCredentials({
        name: result.institute.name,
        email: result.admin.email,
        username: result.adminUsername,
        password: result.temporaryPassword
      });
      setShowInstModal(false);
      setInstName('');
      setInstCode('');
      setAdminName('');
      setAdminEmail('');
      notify(`Provisioned institute "${result.institute.name}" (${result.institute.code}).`);
    } catch (error) {
      setInstituteProvisionError(error instanceof Error ? error.message : 'Institute provisioning failed.');
    } finally {
      setSavingInstitute(false);
    }
  };

  const handleInstituteStatus = async (
    code: string,
    action: 'Approve' | 'Reject' | 'Suspend' | 'Activate'
  ) => {
    try {
      await approveOrRejectInstitute(code, action);
      notify(`Institute ${code} is now ${action === 'Reject' ? 'inactive' : action === 'Approve' || action === 'Activate' ? 'active' : 'suspended'}.`);
    } catch (error) {
      notifyError(error instanceof Error ? error.message : 'Institute status could not be updated.');
    }
  };

  const handleCreateChallenge = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setChallengeError(null);
    setSavingChallenge(true);
    try {
      await addPracticeProblem({
        id: '',
        title: challengeForm.title.trim(),
        category: challengeForm.category.trim(),
        language: challengeForm.language,
        difficulty: challengeForm.difficulty as 'Easy' | 'Medium' | 'Hard' | 'Interview Level',
        description: challengeForm.description.trim(),
        inputFormat: challengeForm.inputFormat.trim(),
        outputFormat: challengeForm.outputFormat.trim(),
        sampleInput: challengeForm.sampleInput,
        sampleOutput: challengeForm.sampleOutput,
        starterCodeTemplates: challengeForm.starterCode
          ? { [challengeForm.language]: challengeForm.starterCode }
          : {},
        testCases: challengeCases.map(testCase => ({ ...testCase, id: '' }))
      });
      setChallengeForm({
        title: '',
        category: '',
        language: 'java',
        difficulty: 'Easy',
        description: '',
        inputFormat: '',
        outputFormat: '',
        sampleInput: '',
        sampleOutput: '',
        starterCode: ''
      });
      setChallengeCases([{ input: '', expectedOutput: '', hidden: false }]);
      notify('Coding challenge saved to the platform database.');
    } catch (error) {
      setChallengeError(error instanceof Error ? error.message : 'Unable to save coding challenge.');
    } finally {
      setSavingChallenge(false);
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {notice && <div role={noticeType === 'error' ? 'alert' : 'status'} className={`rounded-xl border px-4 py-2 text-xs font-bold ${noticeType === 'error' ? 'border-rose-200 bg-rose-50 text-rose-800' : 'border-emerald-200 bg-emerald-50 text-emerald-700'}`}>{notice}</div>}
      {currentTab === 'dashboard' ? (
        <DashboardHero
          eyebrow="Platform governance"
          title="IntelSkill Platform Command Center"
          description="Monitor institute onboarding, independent learning accounts, subscriptions, and platform support from one control room."
          icon={Cpu}
          tone="copper"
          aside={
            <div className="space-y-3">
              <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-white/60">Governance queue</p>
              <div className="flex items-end justify-between gap-3">
                <span className="text-xs text-white/75">Institute approvals</span>
                <span className="text-3xl font-black text-white">{pendingInstitutes.length}</span>
              </div>
              <p className="border-t border-white/10 pt-3 text-xs leading-relaxed text-white/70">
                {supportTickets.length} support request{supportTickets.length === 1 ? '' : 's'} across the platform.
              </p>
              <button type="button" onClick={() => onNavigate?.('institutes')} className="w-full rounded-xl bg-white px-3 py-2 text-xs font-extrabold text-violet-950 transition-colors hover:bg-violet-50">
                Review institutes
              </button>
            </div>
          }
        />
      ) : (
        <div>
          <span className="rounded-full border border-violet-200 bg-violet-50 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-widest text-violet-800">Super Admin Governance</span>
          <h1 className="mt-2 text-2xl font-black text-slate-900">IntelSkill Platform Command Center</h1>
          <p className="text-xs text-slate-500">Manage registered institutes, independent learners, tutors, subscriptions, and AI services.</p>
        </div>
      )}

      {/* DASHBOARD */}
      {currentTab === 'dashboard' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[
              { label: 'Total Institutes', value: institutes.length, hint: `${pendingInstitutes.length} awaiting approval`, icon: Building2, tab: 'institutes', tone: 'violet' as const },
              { label: 'Individual Tutors', value: individualTutors.length, hint: `${individualTutors.filter(t => t.verified).length} verified profiles`, icon: Users, tab: 'individual-tutors', tone: 'blue' as const },
              { label: 'Individual Students', value: individualStudents.length, hint: `${individualStudents.filter(s => s.instituteId === 'INDEPENDENT').length} independent accounts`, icon: GraduationCap, tab: 'individual-students', tone: 'emerald' as const }
            ].map(metric => (
              <DashboardMetricCard
                key={metric.label}
                label={metric.label}
                value={metric.value}
                hint={metric.hint}
                icon={metric.icon}
                tone={metric.tone}
                onClick={() => onNavigate?.(metric.tab)}
              />
            ))}
          </div>

          {pendingInstitutes.length > 0 && (
            <div className="rounded-3xl border border-amber-200 bg-amber-50/70 p-5 space-y-3">
              <div className="text-xs font-black uppercase text-amber-800">Pending Institute Approvals ({pendingInstitutes.length})</div>
              {pendingInstitutes.map(inst => (
                <div key={inst.code} className="p-4 rounded-2xl bg-white border border-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                  <div>
                    <div className="font-bold text-slate-900">{inst.name} ({inst.code})</div>
                    <div className="text-slate-500">{inst.city}, {inst.state} · Admin: {inst.adminName} ({inst.adminEmail})</div>
                  </div>
                  <div className="flex gap-2">
                    <button onClick={() => void handleInstituteStatus(inst.code, 'Approve')} className="px-3 py-1.5 rounded-xl bg-emerald-600 text-white font-bold cursor-pointer">Approve</button>
                    <button onClick={() => void handleInstituteStatus(inst.code, 'Reject')} className="px-3 py-1.5 rounded-xl bg-rose-100 text-rose-700 font-bold cursor-pointer">Reject</button>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-black text-slate-900">Support Requests & Complaints ({supportTickets.length})</h2>
            </div>
            <div className="space-y-2">
              {supportTickets.map(tkt => (
                <div key={tkt.id} className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                  <div>
                    <div className="font-bold text-slate-900">{tkt.subject} <span className="text-slate-400 font-normal">({tkt.userName} · {tkt.category})</span></div>
                    <div className="text-slate-600 mt-0.5">{tkt.message}</div>
                  </div>
                  <select
                    value={tkt.status}
                    onChange={e => {
                      const status = e.target.value;
                      if (status === 'Open' || status === 'In Progress' || status === 'Resolved') {
                        updateTicketStatus(tkt.id, status);
                      }
                    }}
                    className="px-3 py-1.5 rounded-xl bg-white border border-slate-200 font-bold text-xs"
                  >
                    <option value="Open">Open</option>
                    <option value="In Progress">In Progress</option>
                    <option value="Resolved">Resolved</option>
                  </select>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* INSTITUTES */}
      {currentTab === 'institutes' && (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <h2 className="text-lg font-black text-slate-900">Registered Institutes ({institutes.length})</h2>
            <button onClick={() => setShowInstModal(true)} className="px-4 py-2 rounded-xl bg-purple-600 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer">
              <Plus className="w-4 h-4" /> Onboard Institute
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {institutes.map(inst => (
              <div key={inst.code} className="p-5 rounded-3xl bg-white border border-slate-200 shadow-xs space-y-3 text-xs">
                <div className="flex items-start justify-between">
                  <div>
                    <div className="font-black text-base text-slate-900">{inst.name}</div>
                    <div className="text-slate-500 font-mono">{inst.code} · {inst.city}, {inst.state} · Plan: {inst.plan}</div>
                  </div>
                  <span className={`px-2.5 py-0.5 rounded-full font-bold text-[10px] ${
                    inst.status === 'Active' ? 'bg-emerald-100 text-emerald-700' :
                    inst.status === 'Pending' ? 'bg-amber-100 text-amber-700' :
                    'bg-rose-100 text-rose-700'
                  }`}>
                    {inst.status}
                  </span>
                </div>
                <div className="text-slate-600">
                  Admin: <strong>{inst.adminName}</strong> ({inst.adminEmail}) · {inst.studentsCount} Students · {inst.tutorsCount} Tutors
                </div>
                <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-100">
                  {inst.status === 'Pending' && (
                    <button onClick={() => void handleInstituteStatus(inst.code, 'Approve')} className="px-3 py-1.5 rounded-xl bg-emerald-600 text-white font-bold cursor-pointer">Approve</button>
                  )}
                  {inst.status === 'Active' ? (
                    <button onClick={() => void handleInstituteStatus(inst.code, 'Suspend')} className="px-3 py-1.5 rounded-xl bg-rose-50 text-rose-700 border border-rose-200 font-bold cursor-pointer">Suspend Institute</button>
                  ) : (
                    <button onClick={() => void handleInstituteStatus(inst.code, 'Activate')} className="px-3 py-1.5 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200 font-bold cursor-pointer">Activate Institute</button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {currentTab === 'coding-challenges' && (
        <div className="grid gap-6 xl:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
          <form onSubmit={handleCreateChallenge} className="space-y-4 rounded-3xl border border-slate-200 bg-white p-6">
            <div className="flex items-center gap-3">
              <Code2 className="h-5 w-5 text-violet-600" />
              <div>
                <h2 className="text-lg font-black text-slate-900">Create coding challenge</h2>
                <p className="text-xs text-slate-500">Challenges and test cases are stored in MySQL.</p>
              </div>
            </div>
            {challengeError && <p role="alert" className="rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-700">{challengeError}</p>}
            <div className="grid gap-3 sm:grid-cols-2">
              <input required value={challengeForm.title} onChange={e => setChallengeForm(current => ({ ...current, title: e.target.value }))} placeholder="Challenge title" className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm" />
              <input value={challengeForm.category} onChange={e => setChallengeForm(current => ({ ...current, category: e.target.value }))} placeholder="Category (e.g. Arrays)" className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm" />
              <select value={challengeForm.language} onChange={e => setChallengeForm(current => ({ ...current, language: e.target.value }))} className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm">
                <option value="java">Java</option><option value="python">Python</option><option value="javascript">JavaScript</option><option value="cpp">C++</option><option value="c">C</option><option value="sql">SQL</option><option value="typescript">TypeScript</option><option value="php">PHP</option>
              </select>
              <select value={challengeForm.difficulty} onChange={e => setChallengeForm(current => ({ ...current, difficulty: e.target.value }))} className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm">
                <option>Easy</option><option>Medium</option><option>Hard</option><option>Interview Level</option>
              </select>
            </div>
            <textarea required value={challengeForm.description} onChange={e => setChallengeForm(current => ({ ...current, description: e.target.value }))} placeholder="Problem description" rows={3} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm" />
            <div className="grid gap-3 sm:grid-cols-2">
              <input value={challengeForm.inputFormat} onChange={e => setChallengeForm(current => ({ ...current, inputFormat: e.target.value }))} placeholder="Input format" className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm" />
              <input value={challengeForm.outputFormat} onChange={e => setChallengeForm(current => ({ ...current, outputFormat: e.target.value }))} placeholder="Output format" className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm" />
              <textarea value={challengeForm.sampleInput} onChange={e => setChallengeForm(current => ({ ...current, sampleInput: e.target.value }))} placeholder="Sample input" rows={2} className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-mono" />
              <textarea value={challengeForm.sampleOutput} onChange={e => setChallengeForm(current => ({ ...current, sampleOutput: e.target.value }))} placeholder="Sample output" rows={2} className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-mono" />
            </div>
            <textarea value={challengeForm.starterCode} onChange={e => setChallengeForm(current => ({ ...current, starterCode: e.target.value }))} placeholder="Starter code (optional)" rows={4} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-mono" />
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-800">Test cases</h3>
                <button type="button" onClick={() => setChallengeCases(current => [...current, { input: '', expectedOutput: '', hidden: false }])} className="text-xs font-bold text-violet-700">Add test case</button>
              </div>
              {challengeCases.map((testCase, index) => (
                <div key={index} className="grid gap-2 rounded-xl border border-slate-200 p-3 sm:grid-cols-[1fr_1fr_auto]">
                  <textarea required aria-label={`Test case ${index + 1} input`} value={testCase.input} onChange={e => setChallengeCases(current => current.map((item, itemIndex) => itemIndex === index ? { ...item, input: e.target.value } : item))} placeholder="Test input" rows={2} className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-1.5 text-xs font-mono" />
                  <textarea required aria-label={`Test case ${index + 1} expected output`} value={testCase.expectedOutput} onChange={e => setChallengeCases(current => current.map((item, itemIndex) => itemIndex === index ? { ...item, expectedOutput: e.target.value } : item))} placeholder="Expected output" rows={2} className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-1.5 text-xs font-mono" />
                  <div className="flex items-center gap-2 text-xs">
                    <label className="flex items-center gap-1"><input type="checkbox" checked={testCase.hidden} onChange={e => setChallengeCases(current => current.map((item, itemIndex) => itemIndex === index ? { ...item, hidden: e.target.checked } : item))} /> Hidden</label>
                    {challengeCases.length > 1 && <button type="button" onClick={() => setChallengeCases(current => current.filter((_, itemIndex) => itemIndex !== index))} className="font-bold text-rose-600">Remove</button>}
                  </div>
                </div>
              ))}
            </div>
            <button type="submit" disabled={savingChallenge} className="rounded-xl bg-violet-700 px-5 py-2.5 text-sm font-bold text-white disabled:opacity-60">
              {savingChallenge ? 'Saving...' : 'Save challenge'}
            </button>
          </form>

          <section className="space-y-3 rounded-3xl border border-slate-200 bg-white p-6">
            <h2 className="text-lg font-black text-slate-900">Platform challenges ({problems.length})</h2>
            {problems.length === 0 && <p className="text-sm text-slate-500">No coding challenges have been added yet.</p>}
            {problems.map(problem => (
              <article key={problem.id} className="flex items-start justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">{problem.title}</h3>
                  <p className="mt-1 text-xs text-slate-600">{problem.language} · {problem.difficulty} · {problem.category || 'General'} · {problem.testCases.length} test cases</p>
                </div>
                <button type="button" onClick={async () => {
                  if (!window.confirm(`Delete "${problem.title}"?`)) return;
                  setChallengeError(null);
                  try {
                    await deletePracticeProblem(problem.id);
                    notify('Coding challenge deleted.');
                  } catch (error) {
                    setChallengeError(error instanceof Error ? error.message : 'Unable to delete coding challenge.');
                  }
                }} className="shrink-0 rounded-lg border border-rose-200 bg-white px-3 py-1.5 text-xs font-bold text-rose-700">
                  Delete
                </button>
              </article>
            ))}
          </section>
        </div>
      )}

      {/* INDIVIDUAL TUTORS */}
      {currentTab === 'individual-tutors' && (
        <div className="rounded-3xl border border-slate-200 bg-white p-6 space-y-4">
          <h2 className="text-lg font-black text-slate-900">Registered Tutors (Independent & Institute-Linked)</h2>
          <div className="space-y-2.5">
            {individualTutors.map(t => (
              <div key={t.id} className="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                <div>
                  <div className="font-bold text-slate-900 flex items-center gap-2">
                    <span>{t.firstName} {t.lastName}</span>
                    <span className="px-2 py-0.5 rounded bg-blue-100 text-blue-700 font-mono text-[10px]">{t.instituteId}</span>
                    {t.verified ? (
                      <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-700 text-[10px] font-bold">Verified</span>
                    ) : (
                      <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-700 text-[10px] font-bold">Unverified</span>
                    )}
                  </div>
                  <div className="text-slate-500 mt-0.5">{t.email} · {t.specialization} · {t.experience}</div>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => { verifyTutor(t.id, !t.verified); notify(`Updated verification for ${t.firstName}`); }}
                    className={`px-3 py-1.5 rounded-xl font-bold cursor-pointer ${t.verified ? 'bg-slate-200 text-slate-700' : 'bg-emerald-600 text-white'}`}
                  >
                    {t.verified ? 'Revoke Verify' : 'Approve & Verify'}
                  </button>
                  <button
                    onClick={() => toggleUserStatus(t.id, t.status === 'Active' ? 'Inactive' : 'Active')}
                    className="px-3 py-1.5 rounded-xl bg-white border border-slate-200 font-bold text-slate-700 cursor-pointer"
                  >
                    {t.status === 'Active' ? 'Deactivate' : 'Activate'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* INDIVIDUAL STUDENTS */}
      {currentTab === 'individual-students' && (
        <div className="rounded-3xl border border-slate-200 bg-white p-6 space-y-4">
          <h2 className="text-lg font-black text-slate-900">Registered Students (Independent & Institute)</h2>
          <div className="space-y-2.5">
            {individualStudents.map(s => (
              <div key={s.id} className="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                <div>
                  <div className="font-bold text-slate-900 flex items-center gap-2">
                    <span>{s.firstName} {s.lastName}</span>
                    <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-700 font-mono text-[10px]">
                      {s.instituteId === 'INDEPENDENT' ? 'INDEPENDENT LEARNER' : s.instituteId}
                    </span>
                  </div>
                  <div className="text-slate-500 mt-0.5">{s.email} · {s.qualification} · Skills: {(s.skills || []).join(', ')}</div>
                </div>
                <button
                  onClick={() => toggleUserStatus(s.id, s.status === 'Active' ? 'Inactive' : 'Active')}
                  className="px-3 py-1.5 rounded-xl bg-white border border-slate-200 font-bold text-slate-700 cursor-pointer"
                >
                  {s.status === 'Active' ? 'Deactivate' : 'Activate'}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* SUBSCRIPTIONS */}
      {currentTab === 'subscriptions' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {subscriptionPlans.map(p => (
            <div key={p.id} className="p-6 rounded-3xl bg-white border border-slate-200 shadow-xs space-y-4">
              <div>
                <div className="text-xs font-extrabold uppercase text-purple-700">{p.name} Plan</div>
                <div className="text-2xl font-black text-slate-900 mt-1">₹{p.monthlyPriceInr.toLocaleString()}<span className="text-xs font-medium text-slate-500">/month</span></div>
              </div>
              <div className="text-xs text-slate-600 space-y-1">
                <div>Up to <strong>{p.studentLimit}</strong> Students</div>
                <div>Up to <strong>{p.tutorLimit}</strong> Tutors</div>
                <div><strong>{p.aiInterviewQuota}</strong> AI Interviews / month</div>
              </div>
              <ul className="space-y-1.5 text-xs text-slate-700 pt-2 border-t border-slate-100">
                {p.features.map(f => <li key={f} className="flex items-center gap-1.5"><CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> {f}</li>)}
              </ul>
            </div>
          ))}
        </div>
      )}

      {/* REPORTS */}
      {currentTab === 'jobs' && (
        <JobPostingManager
          jobs={jobOpenings}
          applications={jobApplications}
          onCreate={createJobOpening}
          onToggleStatus={toggleJobStatus}
          onNotice={notify}
        />
      )}

      {currentTab === 'reports' && (
        <div className="rounded-3xl border border-slate-200 bg-white p-6 space-y-4">
          <h2 className="text-lg font-black text-slate-900">Platform Usage & Placement Reports</h2>
          <div className="grid grid-cols-2 gap-4 text-xs">
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200"><div className="text-slate-500">Active Institutes</div><div className="text-2xl font-black mt-1">{institutes.filter(i => i.status === 'Active').length}</div></div>
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200"><div className="text-slate-500">Total Users</div><div className="text-2xl font-black mt-1">{users.length}</div></div>
          </div>
        </div>
      )}

      {/* SETTINGS */}
      {currentTab === 'settings' && (
        <div className="rounded-3xl border border-slate-200 bg-white p-6 space-y-4 max-w-2xl text-xs">
          <h2 className="text-lg font-black text-slate-900 flex items-center gap-2"><Cpu className="w-5 h-5 text-purple-600" /> AI Services & CodeLab Sandbox Configuration</h2>
          <div className="space-y-3">
            <div>
              <label className="font-bold text-slate-700 block mb-1">Primary AI Evaluation Engine</label>
              <select value={aiModelProvider} onChange={e => setAiModelProvider(e.target.value)} className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 font-semibold">
                <option>Gemini 2.5 Enterprise</option>
                <option>IntelSkill Rubric Evaluator v2</option>
              </select>
            </div>
            <div>
              <label className="font-bold text-slate-700 block mb-1">Isolated CodeLab Worker Timeout</label>
              <input value={sandboxTimeout} onChange={e => setSandboxTimeout(e.target.value)} className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 font-mono" />
            </div>
            <button onClick={() => notify('Platform & AI configuration saved.')} className="px-5 py-2.5 rounded-xl bg-purple-600 text-white font-bold cursor-pointer">
              Save Configurations
            </button>
          </div>
        </div>
      )}

      {/* AUDIT LOGS */}
      {currentTab === 'audit-logs' && (
        <div className="rounded-3xl border border-slate-200 bg-white p-6 space-y-3">
          <h2 className="text-lg font-black text-slate-900">Security & Administrative Audit Logs</h2>
          <div className="space-y-2 max-h-[520px] overflow-y-auto">
            {auditLogs.map(log => (
              <div key={log.id} className="p-3 rounded-2xl bg-slate-50 border border-slate-200 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <span className="font-mono font-bold text-purple-700 mr-2">[{log.action}]</span>
                  <strong className="text-slate-900">{log.target}</strong>
                  <div className="text-slate-500 mt-0.5">{log.details} · Actor: {log.actorName} ({log.actorRole})</div>
                </div>
                <span className="font-mono text-[10px] text-slate-400 shrink-0">{log.timestamp}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Modals */}
      {showInstModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60">
          <form onSubmit={handleCreateInstitute} className="w-full max-w-md rounded-3xl bg-white p-6 space-y-3 text-xs">
            <h3 className="text-base font-black text-slate-900">Onboard New Institute</h3>
            <input required placeholder="Institute Name" value={instName} onChange={e => setInstName(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200" />
            <input placeholder="Code (e.g., VIT004)" value={instCode} onChange={e => setInstCode(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200" />
            <input placeholder="City" value={instCity} onChange={e => setInstCity(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200" />
            <input required placeholder="Admin Full Name" value={adminName} onChange={e => setAdminName(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200" />
            <input required type="email" placeholder="Admin Email" value={adminEmail} onChange={e => setAdminEmail(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200" />
            <select value={plan} onChange={e => setPlan(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 font-bold">
              <option>Standard</option><option>Pro</option><option>Enterprise</option>
            </select>
            <p className="rounded-xl bg-blue-50 p-3 text-blue-800">A secure temporary password will be generated and shown once after provisioning. The institute admin can change it after signing in.</p>
            {instituteProvisionError && <p role="alert" className="rounded-xl bg-rose-50 p-3 text-rose-800">{instituteProvisionError}</p>}
            <div className="flex gap-2 pt-2">
              <button type="button" disabled={savingInstitute} onClick={() => setShowInstModal(false)} className="px-4 py-2 rounded-xl bg-slate-100 font-bold cursor-pointer disabled:opacity-60">Cancel</button>
              <button type="submit" disabled={savingInstitute} className="flex-1 py-2 rounded-xl bg-purple-600 text-white font-bold cursor-pointer disabled:opacity-60">{savingInstitute ? 'Provisioning...' : 'Provision Tenant'}</button>
            </div>
          </form>
        </div>
      )}

      {createdInstituteCredentials && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
          <div role="dialog" aria-modal="true" aria-labelledby="institute-admin-credentials-title" className="w-full max-w-md space-y-4 rounded-3xl border border-white/70 bg-white p-6 shadow-2xl">
            <div>
              <h3 id="institute-admin-credentials-title" className="text-lg font-black text-slate-900">Institute admin account is ready</h3>
              <p className="mt-2 text-xs leading-relaxed text-slate-600">Share these initial sign-in details securely with the administrator for {createdInstituteCredentials.name}. The temporary password is shown only in this dialog.</p>
            </div>
            <div className="space-y-3 rounded-2xl bg-slate-50 p-4 text-xs">
              <div><div className="font-bold text-slate-500">Username</div><div className="mt-1 break-all font-semibold text-slate-900">{createdInstituteCredentials.username}</div></div>
              <div><div className="font-bold text-slate-500">Email</div><div className="mt-1 break-all font-semibold text-slate-900">{createdInstituteCredentials.email}</div></div>
              <div><div className="font-bold text-slate-500">Temporary password</div><div className="mt-1 break-all font-mono font-semibold text-slate-900">{createdInstituteCredentials.password}</div></div>
            </div>
            <p className="rounded-xl bg-amber-50 p-3 text-xs text-amber-900">The administrator can sign in as Institute Admin and change this password from the account menu. Save or securely share it now; it cannot be viewed again.</p>
            <div className="flex justify-end">
              <button type="button" onClick={() => setCreatedInstituteCredentials(null)} className="rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-bold text-white">Done</button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
