'use client';

import React, { useState } from 'react';
import { useLMS } from '@/lib/store';
import { Mail, Phone, BookOpen, Award, Shield, Building2, CheckCircle2, XCircle, Plus, FileText, GitBranch, Link2, Sparkles } from 'lucide-react';

export default function ProfileView() {
  const {
    currentUser,
    activeContextId,
    switchMembershipContext,
    respondToInvitation,
    updateUserProfile,
    addStudentResume
  } = useLMS();

  const [newSkill, setNewSkill] = useState('');
  const [newResumeTitle, setNewResumeTitle] = useState('');
  const [githubUrl, setGithubUrl] = useState(currentUser.githubUrl || '');
  const [linkedinUrl, setLinkedinUrl] = useState(currentUser.linkedinUrl || '');
  const [savedToast, setSavedToast] = useState(false);

  const memberships = currentUser.memberships || [];
  const pendingInvites = memberships.filter(m => m.status === 'Invited');
  const activeMemberships = memberships.filter(
    m => m.status === 'Active' && m.roleInInstitute === currentUser.role
  );
  const activeInstituteBatch =
    memberships.find(m => m.instituteId === activeContextId && m.status === 'Active' && m.roleInInstitute === currentUser.role)?.batch ||
    currentUser.batch;
  const canUseIndependentWorkspace = currentUser.role === 'STUDENT' || currentUser.role === 'TUTOR';

  const handleSaveLinks = () => {
    updateUserProfile({ githubUrl, linkedinUrl });
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 3000);
  };

  const handleAddSkill = () => {
    if (!newSkill.trim()) return;
    const next = Array.from(new Set([...(currentUser.skills || []), newSkill.trim()]));
    updateUserProfile({ skills: next });
    setNewSkill('');
  };

  const handleAddResume = () => {
    if (!newResumeTitle.trim()) return;
    addStudentResume({
      title: newResumeTitle.trim(),
      fileName: `${newResumeTitle.trim().replace(/\s+/g, '_')}.pdf`,
      skills: currentUser.skills || ['Java', 'SQL']
    });
    setNewResumeTitle('');
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">Unified Account & Multi-Institute Profile</h1>
          <p className="text-xs text-slate-500">
            One IntelSkill login works seamlessly across Independent Learning and all joined Institutes
          </p>
        </div>
        {savedToast && (
          <span className="px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-bold">
            Profile Saved
          </span>
        )}
      </div>

      {/* Pending Institute Invitations */}
      {pendingInvites.length > 0 && (
        <div className="rounded-3xl border border-amber-300 bg-amber-50/70 p-5 space-y-3">
          <div className="text-xs font-black uppercase tracking-wider text-amber-800 flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-amber-600" />
            <span>Pending Institute Invitations ({pendingInvites.length})</span>
          </div>
          {pendingInvites.map(inv => (
            <div key={inv.id} className="p-4 rounded-2xl bg-white border border-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="text-xs">
                <div className="font-bold text-slate-900">{inv.instituteName} ({inv.instituteId})</div>
                <div className="text-slate-500">
                  Role: <strong>{inv.roleInInstitute}</strong> · Link using your existing account
                </div>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => respondToInvitation(inv.id, true)}
                  className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" /> Accept & Link
                </button>
                <button
                  onClick={() => respondToInvitation(inv.id, false)}
                  className="px-3.5 py-1.5 rounded-xl bg-slate-100 hover:bg-rose-50 text-slate-700 hover:text-rose-700 text-xs font-bold flex items-center gap-1 cursor-pointer"
                >
                  <XCircle className="w-3.5 h-3.5" /> Decline
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Main Identity Card */}
      <div className="rounded-3xl border border-slate-200 bg-white p-6 md:p-8 shadow-sm space-y-6">
        <div className="flex flex-col sm:flex-row items-center gap-6 pb-6 border-b border-slate-100">
          <img
            src={currentUser.avatar || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150'}
            alt={currentUser.firstName}
            className="w-24 h-24 rounded-2xl object-cover ring-2 ring-blue-500/20 shadow-md"
          />
          <div className="text-center sm:text-left space-y-1 flex-1">
            <div className="flex items-center justify-center sm:justify-start gap-2 flex-wrap">
              <h2 className="text-2xl font-black text-slate-900">
                {currentUser.firstName} {currentUser.lastName}
              </h2>
              <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                {currentUser.status}
              </span>
              <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
                Unified Global Account
              </span>
            </div>
            <p className="text-xs text-slate-600 font-medium">
              Role: <strong className="text-blue-700">{currentUser.role.replace('_', ' ')}</strong> · Username: <span className="font-mono">@{currentUser.username}</span>
            </p>
            <div className="flex items-center justify-center sm:justify-start gap-2 text-xs text-slate-500 pt-1">
              <Shield className="w-3.5 h-3.5 text-blue-600" />
              <span>Active Workspace: <strong className="text-slate-800">{activeContextId}</strong></span>
            </div>
          </div>
        </div>

        {/* Unified Workspace Switcher (Independent + Joined Institutes) */}
        {currentUser.role !== 'SUPER_ADMIN' && (
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2.5">
            <div className="text-xs font-black text-slate-800 flex items-center gap-2">
              <Building2 className="w-4 h-4 text-blue-600" />
              <span>Switch Learning / Teaching Context (Single Account)</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {canUseIndependentWorkspace && (
                <button
                  onClick={() => switchMembershipContext('INDEPENDENT')}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold border cursor-pointer ${
                    activeContextId === 'INDEPENDENT'
                      ? 'bg-blue-600 text-white border-blue-600'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  Independent Workspace
                </button>
              )}
              {activeMemberships.map(m => (
                <button
                  key={m.id}
                  onClick={() => switchMembershipContext(m.instituteId)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold border cursor-pointer ${
                    activeContextId === m.instituteId
                      ? 'bg-blue-600 text-white border-blue-600'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {m.instituteName} ({m.instituteId})
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-1">
            <div className="text-slate-500 text-[11px] font-semibold flex items-center gap-1.5"><Mail className="w-3.5 h-3.5 text-blue-600" /> Email Address</div>
            <div className="text-slate-900 font-bold">{currentUser.email}</div>
          </div>
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-1">
            <div className="text-slate-500 text-[11px] font-semibold flex items-center gap-1.5"><Phone className="w-3.5 h-3.5 text-emerald-600" /> Mobile Number</div>
            <div className="text-slate-900 font-bold">{currentUser.mobile}</div>
          </div>
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-1">
            <div className="text-slate-500 text-[11px] font-semibold flex items-center gap-1.5"><BookOpen className="w-3.5 h-3.5 text-amber-600" /> Qualification</div>
            <div className="text-slate-900 font-bold">{currentUser.qualification || 'B.Tech Computer Science'}</div>
          </div>
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-1">
            <div className="text-slate-500 text-[11px] font-semibold flex items-center gap-1.5"><Award className="w-3.5 h-3.5 text-indigo-600" /> Batch</div>
            <div className="text-slate-900 font-bold">{activeInstituteBatch || 'Not assigned'}</div>
          </div>
        </div>

        {/* Skills & Portfolio Links */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-2 border-t border-slate-100 text-xs">
          <div className="space-y-2.5">
            <div className="font-bold text-slate-800">Skills & Technologies</div>
            <div className="flex flex-wrap gap-1.5">
              {(currentUser.skills || []).map(sk => (
                <span key={sk} className="px-2.5 py-1 rounded-full bg-blue-50 text-blue-700 border border-blue-200 font-bold text-[11px]">
                  {sk}
                </span>
              ))}
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="Add skill (e.g., Docker)"
                value={newSkill}
                onChange={e => setNewSkill(e.target.value)}
                className="flex-1 px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs"
              />
              <button onClick={handleAddSkill} className="px-3 py-2 rounded-xl bg-slate-900 text-white font-bold flex items-center gap-1 cursor-pointer">
                <Plus className="w-3.5 h-3.5" /> Add
              </button>
            </div>
          </div>

          <div className="space-y-2.5">
            <div className="font-bold text-slate-800">GitHub & LinkedIn Profiles</div>
            <div className="relative">
              <GitBranch className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-400" />
              <input
                type="url"
                placeholder="https://github.com/username"
                value={githubUrl}
                onChange={e => setGithubUrl(e.target.value)}
                className="w-full pl-8 pr-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs"
              />
            </div>
            <div className="relative">
              <Link2 className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-400" />
              <input
                type="url"
                placeholder="https://linkedin.com/in/username"
                value={linkedinUrl}
                onChange={e => setLinkedinUrl(e.target.value)}
                className="w-full pl-8 pr-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs"
              />
            </div>
            <button onClick={handleSaveLinks} className="px-4 py-2 rounded-xl bg-blue-600 text-white font-bold cursor-pointer">
              Save Profile Links
            </button>
          </div>
        </div>

        {/* Resume Vault */}
        <div className="pt-4 border-t border-slate-100 space-y-3 text-xs">
          <div className="font-bold text-slate-800 flex items-center gap-2">
            <FileText className="w-4 h-4 text-blue-600" />
            <span>Saved Resumes ({(currentUser.resumes || []).length})</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {(currentUser.resumes || []).map(res => (
              <div key={res.id} className="p-3 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between">
                <div>
                  <div className="font-bold text-slate-900">{res.title}</div>
                  <div className="text-[11px] text-slate-500 font-mono">{res.fileName} · {res.uploadedAt}</div>
                </div>
                {res.isDefault && <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-100 text-emerald-700">Default</span>}
              </div>
            ))}
          </div>
          <div className="flex gap-2 max-w-md">
            <input
              type="text"
              placeholder="New resume label (e.g., Full Stack Resume 2026)"
              value={newResumeTitle}
              onChange={e => setNewResumeTitle(e.target.value)}
              className="flex-1 px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs"
            />
            <button onClick={handleAddResume} className="px-3.5 py-2 rounded-xl bg-emerald-600 text-white font-bold cursor-pointer">
              Upload Resume
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
