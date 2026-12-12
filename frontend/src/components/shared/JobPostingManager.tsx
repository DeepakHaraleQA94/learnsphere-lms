'use client';

import React, { useState } from 'react';
import type { JobApplication, JobOpening } from '@/types';
import { getLocalDateAfterDays, getLocalDateString } from '@/lib/dateUtils';
import { BriefcaseBusiness, CalendarDays, MapPin, Plus, Users } from 'lucide-react';

type JobOpeningDraft = Pick<
  JobOpening,
  | 'companyName'
  | 'jobTitle'
  | 'description'
  | 'category'
  | 'location'
  | 'workMode'
  | 'employmentType'
  | 'experienceRequired'
  | 'qualification'
  | 'salaryRange'
  | 'vacancies'
  | 'deadline'
  | 'eligibilityCriteria'
  | 'applicationInstructions'
> & {
  requiredTechnologiesText: string;
  requiredSkillsText: string;
};

type NewJobOpening = Omit<
  JobOpening,
  'id' | 'postedAt' | 'status' | 'postedBy' | 'instituteId' | 'createdById'
>;

interface JobPostingManagerProps {
  jobs: JobOpening[];
  applications: JobApplication[];
  onCreate: (job: NewJobOpening) => JobOpening;
  onToggleStatus: (jobId: string) => void;
  onNotice: (message: string, type?: 'success' | 'error') => void;
  onNavigate?: (tabId: string) => void;
}

const initialDraft = (): JobOpeningDraft => ({
  companyName: '',
  jobTitle: '',
  description: '',
  category: '',
  location: '',
  workMode: 'Hybrid',
  employmentType: 'Full-Time',
  experienceRequired: '',
  qualification: '',
  requiredTechnologiesText: '',
  requiredSkillsText: '',
  salaryRange: '',
  vacancies: 1,
  deadline: getLocalDateAfterDays(30),
  eligibilityCriteria: '',
  applicationInstructions: ''
});

const splitList = (value: string) =>
  [...new Set(value.split(',').map(item => item.trim()).filter(Boolean))];

export default function JobPostingManager({
  jobs,
  applications,
  onCreate,
  onToggleStatus,
  onNotice,
  onNavigate
}: JobPostingManagerProps) {
  const [draft, setDraft] = useState(initialDraft);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const update = <K extends keyof JobOpeningDraft>(key: K, value: JobOpeningDraft[K]) => {
    setDraft(current => ({ ...current, [key]: value }));
  };

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setIsSubmitting(true);
    try {
      onCreate({
        companyName: draft.companyName,
        jobTitle: draft.jobTitle,
        description: draft.description,
        category: draft.category,
        location: draft.location,
        workMode: draft.workMode,
        employmentType: draft.employmentType,
        experienceRequired: draft.experienceRequired,
        qualification: draft.qualification,
        requiredTechnologies: splitList(draft.requiredTechnologiesText),
        requiredSkills: splitList(draft.requiredSkillsText),
        salaryRange: draft.salaryRange,
        vacancies: draft.vacancies,
        deadline: draft.deadline,
        eligibilityCriteria: draft.eligibilityCriteria,
        applicationInstructions: draft.applicationInstructions
      });
      setDraft(initialDraft());
      onNotice('Job opening published to students in this workspace.');
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : 'Job opening could not be published.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleToggleStatus = (job: JobOpening) => {
    try {
      onToggleStatus(job.id);
      onNotice(job.status === 'Active' ? 'Job posting closed.' : 'Job posting reopened.');
    } catch (toggleError) {
      onNotice(toggleError instanceof Error ? toggleError.message : 'Job status could not be updated.', 'error');
    }
  };

  return (
    <div className="space-y-5">
      <form onSubmit={handleSubmit} className="space-y-4 rounded-3xl border border-slate-200 bg-white p-5 text-xs shadow-sm">
        <div className="flex items-start gap-3">
          <div className="rounded-2xl bg-violet-100 p-3 text-violet-700"><BriefcaseBusiness className="h-5 w-5" /></div>
          <div>
            <h2 className="text-base font-black text-slate-900">Publish a job opening</h2>
            <p className="mt-1 text-slate-500">Active postings are visible to students in this institute or independent workspace.</p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <label className="space-y-1">
            <span className="font-bold text-slate-700">Company</span>
            <input required maxLength={120} value={draft.companyName} onChange={event => update('companyName', event.target.value)} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2" />
          </label>
          <label className="space-y-1">
            <span className="font-bold text-slate-700">Job title</span>
            <input required maxLength={120} value={draft.jobTitle} onChange={event => update('jobTitle', event.target.value)} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2" />
          </label>
          <label className="space-y-1">
            <span className="font-bold text-slate-700">Category</span>
            <input required maxLength={80} placeholder="e.g. Software Engineering" value={draft.category} onChange={event => update('category', event.target.value)} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2" />
          </label>
          <label className="space-y-1">
            <span className="font-bold text-slate-700">Location</span>
            <input required maxLength={120} placeholder="City or region" value={draft.location} onChange={event => update('location', event.target.value)} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2" />
          </label>
          <label className="space-y-1">
            <span className="font-bold text-slate-700">Work mode</span>
            <select value={draft.workMode} onChange={event => update('workMode', event.target.value as JobOpeningDraft['workMode'])} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
              <option>Remote</option><option>Hybrid</option><option>On-Site</option>
            </select>
          </label>
          <label className="space-y-1">
            <span className="font-bold text-slate-700">Employment type</span>
            <select value={draft.employmentType} onChange={event => update('employmentType', event.target.value as JobOpeningDraft['employmentType'])} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
              <option>Full-Time</option><option>Internship</option><option>Contract</option>
            </select>
          </label>
          <label className="space-y-1">
            <span className="font-bold text-slate-700">Experience required</span>
            <input required maxLength={100} placeholder="e.g. Fresher or 1-3 years" value={draft.experienceRequired} onChange={event => update('experienceRequired', event.target.value)} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2" />
          </label>
          <label className="space-y-1">
            <span className="font-bold text-slate-700">Qualification</span>
            <input required maxLength={160} value={draft.qualification} onChange={event => update('qualification', event.target.value)} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2" />
          </label>
          <label className="space-y-1">
            <span className="font-bold text-slate-700">Required technologies (comma separated)</span>
            <input required value={draft.requiredTechnologiesText} onChange={event => update('requiredTechnologiesText', event.target.value)} placeholder="Java, Spring Boot, SQL" className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2" />
          </label>
          <label className="space-y-1">
            <span className="font-bold text-slate-700">Required skills (comma separated)</span>
            <input required value={draft.requiredSkillsText} onChange={event => update('requiredSkillsText', event.target.value)} placeholder="Communication, problem solving" className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2" />
          </label>
          <label className="space-y-1">
            <span className="font-bold text-slate-700">Salary / stipend</span>
            <input required maxLength={100} value={draft.salaryRange} onChange={event => update('salaryRange', event.target.value)} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2" />
          </label>
          <label className="space-y-1">
            <span className="font-bold text-slate-700">Vacancies</span>
            <input required type="number" min={1} max={100000} step={1} value={draft.vacancies} onChange={event => update('vacancies', Number(event.target.value))} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2" />
          </label>
          <label className="space-y-1">
            <span className="flex items-center gap-1 font-bold text-slate-700"><CalendarDays className="h-3.5 w-3.5" /> Application deadline</span>
            <input required type="date" min={getLocalDateString()} value={draft.deadline} onChange={event => update('deadline', event.target.value)} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2" />
          </label>
          <label className="space-y-1 md:col-span-2">
            <span className="font-bold text-slate-700">Job description</span>
            <textarea required maxLength={4000} rows={3} value={draft.description} onChange={event => update('description', event.target.value)} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2" />
          </label>
          <label className="space-y-1">
            <span className="font-bold text-slate-700">Eligibility criteria</span>
            <textarea required maxLength={1000} rows={2} value={draft.eligibilityCriteria} onChange={event => update('eligibilityCriteria', event.target.value)} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2" />
          </label>
          <label className="space-y-1">
            <span className="font-bold text-slate-700">Application instructions</span>
            <textarea required maxLength={1000} rows={2} value={draft.applicationInstructions} onChange={event => update('applicationInstructions', event.target.value)} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2" />
          </label>
        </div>

        {error && <p role="alert" className="rounded-xl bg-rose-50 p-3 text-rose-800">{error}</p>}
        <button type="submit" disabled={isSubmitting} className="inline-flex items-center gap-2 rounded-xl bg-violet-600 px-4 py-2.5 font-bold text-white disabled:opacity-60">
          <Plus className="h-4 w-4" /> {isSubmitting ? 'Publishing…' : 'Publish job'}
        </button>
      </form>

      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-black text-slate-900">Workspace postings ({jobs.length})</h2>
          {onNavigate && <button type="button" onClick={() => onNavigate('placements')} className="text-xs font-bold text-violet-700 hover:text-violet-900">Review applications</button>}
        </div>
        {jobs.length === 0 && <p className="rounded-2xl border border-slate-200 bg-white p-4 text-xs text-slate-500">No job postings in this workspace yet.</p>}
        {jobs.map(job => {
          const applicationCount = applications.filter(application => application.jobId === job.id).length;
          const expired = job.deadline < getLocalDateString();
          return (
            <article key={job.id} className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 text-xs sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <h3 className="font-black text-slate-900">{job.jobTitle} · {job.companyName}</h3>
                <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-slate-500">
                  <span className="inline-flex items-center gap-1"><MapPin className="h-3 w-3" />{job.location}</span>
                  <span>{job.workMode} · {job.employmentType}</span>
                  <span className="inline-flex items-center gap-1"><CalendarDays className="h-3 w-3" />Deadline {job.deadline}</span>
                  <span className="inline-flex items-center gap-1"><Users className="h-3 w-3" />{applicationCount} applications</span>
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <span className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${job.status === 'Active' && !expired ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'}`}>
                  {expired ? 'Expired' : job.status}
                </span>
                <button type="button" onClick={() => handleToggleStatus(job)} className="rounded-xl border border-slate-200 px-3 py-2 font-bold text-slate-700 hover:bg-slate-50">
                  {job.status === 'Active' ? 'Close posting' : 'Reopen'}
                </button>
              </div>
            </article>
          );
        })}
      </section>
    </div>
  );
}
