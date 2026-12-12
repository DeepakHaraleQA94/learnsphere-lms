'use client';

import React, { useEffect, useState } from 'react';
import { useLMS } from '@/lib/store';
import { JobApplication, JobApplicationStatus } from '@/types';
import { communityRequest, getCommunityToken } from '@/lib/communityApi';
import { CommunityJobApplication } from '@/types/community';
import { Briefcase, Calendar, FileText, Sparkles, CheckCircle2, Clock, XCircle } from 'lucide-react';

const STATUS_BADGE: Record<JobApplicationStatus, string> = {
  APPLIED: 'bg-blue-50 text-blue-700 border-blue-200',
  UNDER_REVIEW: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  SHORTLISTED: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  INTERVIEW_SCHEDULED: 'bg-purple-50 text-purple-700 border-purple-200',
  SELECTED: 'bg-emerald-600 text-white border-emerald-600',
  REJECTED: 'bg-rose-50 text-rose-700 border-rose-200',
  WITHDRAWN: 'bg-slate-100 text-slate-500 border-slate-200',
  ON_HOLD: 'bg-amber-50 text-amber-700 border-amber-200'
};

const WORKFLOW_STEPS: JobApplicationStatus[] = [
  'APPLIED',
  'UNDER_REVIEW',
  'SHORTLISTED',
  'INTERVIEW_SCHEDULED',
  'SELECTED'
];

export default function MyApplicationsView() {
  const { jobApplications, currentUser, updateJobApplicationStatus } = useLMS();
  const [communityApps, setCommunityApps] = useState<JobApplication[]>([]);
  const [error, setError] = useState('');
  const communityAppIds = new Set(communityApps.map(application => application.id));
  const myApps = [...jobApplications.filter(a => a.studentId === currentUser.id), ...communityApps];

  useEffect(() => {
    if (!getCommunityToken()) return;
    let active = true;
    communityRequest<CommunityJobApplication[]>('/jobs/applications')
      .then(applications => {
        if (active) setCommunityApps(applications.map(toLocalApplication));
      })
      .catch(requestError => {
        console.error('Could not load persisted job applications.', requestError);
        if (active) setError(requestError instanceof Error ? requestError.message : 'Applications could not be loaded.');
      });
    return () => { active = false; };
  }, []);

  const withdraw = async (application: JobApplication) => {
    if (!communityAppIds.has(application.id)) {
      updateJobApplicationStatus(application.id, 'WITHDRAWN', 'Withdrawn by candidate');
      return;
    }
    try {
      const updated = await communityRequest<CommunityJobApplication>(`/jobs/applications/${application.id}/withdraw`, {
        method: 'POST'
      });
      setCommunityApps(current => current.map(item => item.id === updated.id ? toLocalApplication(updated) : item));
      setError('');
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Application could not be withdrawn.');
    }
  };

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      <div>
        <h1 className="text-2xl font-black text-slate-900 tracking-tight">My Job Applications — ATS Tracker</h1>
        <p className="text-xs text-slate-500">
          Real-time application pipeline tracking from submission to interview schedule and final selection
        </p>
      </div>

      {error && <div role="alert" className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-800">{error}</div>}

      {myApps.length === 0 ? (
        <div className="rounded-3xl border border-slate-200 bg-white p-12 text-center text-xs text-slate-500">
          You have not applied to any job openings yet. Visit <strong>Career Opportunities</strong> to apply.
        </div>
      ) : (
        <div className="space-y-4">
          {myApps.map(app => {
            const currentStageIdx = WORKFLOW_STEPS.indexOf(app.status);
            return (
              <div key={app.id} className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs font-bold text-blue-700">{app.companyName}</span>
                      {app.matchScore > 0 && (
                        <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 flex items-center gap-1">
                          <Sparkles className="w-3 h-3" /> {app.matchScore}% Skill Match
                        </span>
                      )}
                    </div>
                    <h2 className="text-lg font-black text-slate-900 mt-1">{app.jobTitle}</h2>
                    <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500 mt-1">
                      <span className="flex items-center gap-1"><Calendar className="w-3.5 h-3.5" /> Applied: {app.appliedAt}</span>
                      <span className="flex items-center gap-1"><FileText className="w-3.5 h-3.5" /> Resume: {app.resumeFileName}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5">
                    <span className={`text-xs font-extrabold px-3.5 py-1.5 rounded-xl border ${STATUS_BADGE[app.status]}`}>
                      {app.status.replace('_', ' ')}
                    </span>
                    {app.status !== 'WITHDRAWN' && app.status !== 'SELECTED' && (
                      <button
                        onClick={() => void withdraw(app)}
                        className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-rose-50 text-slate-600 hover:text-rose-700 text-xs font-bold cursor-pointer"
                      >
                        Withdraw
                      </button>
                    )}
                  </div>
                </div>

                {/* ATS Progress Pipeline */}
                <div className="grid grid-cols-5 gap-2 pt-2">
                  {WORKFLOW_STEPS.map((step, idx) => {
                    const reached = currentStageIdx >= idx;
                    return (
                      <div key={step} className="space-y-1">
                        <div className={`h-1.5 rounded-full ${reached ? 'bg-emerald-500' : 'bg-slate-200'}`} />
                        <div className={`text-[10px] font-bold truncate ${reached ? 'text-emerald-700' : 'text-slate-400'}`}>
                          {step.replace('_', ' ')}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {app.interviewDate && (
                  <div className="p-3 rounded-2xl bg-purple-50 border border-purple-200 text-xs text-purple-900 font-semibold flex items-center gap-2">
                    <Clock className="w-4 h-4 text-purple-600" />
                    <span>Scheduled Interview: <strong>{app.interviewDate}</strong></span>
                  </div>
                )}

                {app.recruiterFeedback && (
                  <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200 text-xs text-slate-700">
                    <strong>Recruiter Feedback:</strong> {app.recruiterFeedback}
                  </div>
                )}

                <div className="pt-2 border-t border-slate-100 space-y-1">
                  <div className="text-[10px] uppercase font-bold text-slate-400">Application Status Timeline</div>
                  <div className="flex flex-wrap gap-2">
                    {app.statusHistory.map((h, i) => (
                      <span key={i} className="text-[11px] px-2.5 py-1 rounded-xl bg-slate-50 border border-slate-200 text-slate-600">
                        <strong className="text-slate-800">{h.status}</strong> ({h.updatedAt})
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function toLocalApplication(application: CommunityJobApplication): JobApplication {
  const status = application.status === 'WITHDRAWN' ? 'WITHDRAWN' : 'APPLIED';
  return {
    id: application.id,
    jobId: application.jobId,
    companyName: application.companyName,
    jobTitle: application.jobTitle,
    studentId: application.studentId,
    studentName: application.studentName,
    studentEmail: application.studentEmail,
    instituteId: application.instituteId,
    appliedAt: application.appliedAt,
    resumeFileName: application.resumeFileName,
    coverNote: application.coverNote,
    matchScore: 0,
    status,
    statusHistory: [{ status, updatedAt: application.appliedAt }]
  };
}
