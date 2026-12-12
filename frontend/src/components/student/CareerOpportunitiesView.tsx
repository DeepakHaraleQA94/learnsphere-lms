'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useLMS } from '@/lib/store';
import { JobApplication, JobOpening } from '@/types';
import { communityRequest, getCommunityToken } from '@/lib/communityApi';
import { CommunityJob, CommunityJobApplication } from '@/types/community';
import {
  Briefcase,
  Search,
  MapPin,
  Building2,
  CheckCircle2,
  Sparkles,
  Upload,
  X,
  Clock,
  Users,
  Send
} from 'lucide-react';

export default function CareerOpportunitiesView({ onNavigate }: { onNavigate?: (tab: string) => void }) {
  const { jobOpenings, jobApplications, currentUser, activeContextId, applyForJob, addStudentResume } = useLMS();
  const [communityJobs, setCommunityJobs] = useState<JobOpening[]>([]);
  const [communityApplications, setCommunityApplications] = useState<JobApplication[]>([]);
  const [communityJobIds, setCommunityJobIds] = useState<Set<string>>(new Set());
  const [communityError, setCommunityError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [techFilter, setTechFilter] = useState('All');
  const [locationFilter, setLocationFilter] = useState('All');
  const [workModeFilter, setWorkModeFilter] = useState('All');
  const [typeFilter, setTypeFilter] = useState('All');

  const [selectedJob, setSelectedJob] = useState<JobOpening | null>(null);
  const [selectedResume, setSelectedResume] = useState(
    currentUser.resumes?.[0]?.fileName || currentUser.resumeFileName || 'Student_Resume_2026.pdf'
  );
  const [newResumeName, setNewResumeName] = useState('');
  const [coverNote, setCoverNote] = useState('');
  const [bannerMessage, setBannerMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!getCommunityToken()) return;
    let active = true;
    Promise.all([
      communityRequest<CommunityJob[]>('/jobs', { instituteId: activeContextId }),
      communityRequest<CommunityJobApplication[]>('/jobs/applications')
    ]).then(([jobs, applications]) => {
      if (!active) return;
      setCommunityJobs(jobs.map(job => ({
        id: job.id,
        companyName: job.companyName,
        jobTitle: job.jobTitle,
        description: job.description,
        category: 'Community',
        location: job.location,
        workMode: job.workMode === 'ON_SITE' ? 'On-Site' : job.workMode === 'HYBRID' ? 'Hybrid' : 'Remote',
        employmentType: job.employmentType === 'FULL_TIME' ? 'Full-Time' : job.employmentType === 'INTERNSHIP' ? 'Internship' : 'Contract',
        experienceRequired: job.experienceRequired,
        qualification: job.eligibilityCriteria,
        requiredTechnologies: job.requiredTechnologies,
        requiredSkills: job.requiredTechnologies,
        salaryRange: job.salaryRange,
        vacancies: job.vacancies,
        deadline: job.deadline,
        eligibilityCriteria: job.eligibilityCriteria,
        applicationInstructions: job.applicationInstructions,
        status: 'Active',
        postedBy: job.postedByName,
        postedAt: job.postedAt
      })));
      setCommunityJobIds(new Set(jobs.map(job => job.id)));
      setCommunityApplications(applications.map(toLocalApplication));
      setCommunityError('');
    }).catch(error => {
      console.error('Could not load approved community job openings.', error);
      if (active) setCommunityError(error instanceof Error ? error.message : 'Community job openings could not be loaded.');
    });
    return () => { active = false; };
  }, [activeContextId]);

  const allJobs = useMemo(() => {
    const workspaceJobs = jobOpenings.filter(job => !job.instituteId || job.instituteId === activeContextId);
    const localIds = new Set(workspaceJobs.map(job => job.id));
    return [...workspaceJobs, ...communityJobs.filter(job => !localIds.has(job.id))];
  }, [activeContextId, communityJobs, jobOpenings]);
  const allApplications = [...jobApplications, ...communityApplications];
  const allTechs = ['All', ...Array.from(new Set(allJobs.flatMap(j => j.requiredTechnologies)))];
  const allLocations = ['All', ...Array.from(new Set(allJobs.map(j => j.location)))];

  const filteredJobs = allJobs.filter(job => {
    if (job.status !== 'Active') return false;
    const q = searchQuery.toLowerCase();
    const matchesSearch =
      !q || job.jobTitle.toLowerCase().includes(q) || job.companyName.toLowerCase().includes(q) || job.description.toLowerCase().includes(q);
    const matchesTech = techFilter === 'All' || job.requiredTechnologies.includes(techFilter);
    const matchesLoc = locationFilter === 'All' || job.location === locationFilter;
    const matchesMode = workModeFilter === 'All' || job.workMode === workModeFilter;
    const matchesType = typeFilter === 'All' || job.employmentType === typeFilter;
    return matchesSearch && matchesTech && matchesLoc && matchesMode && matchesType;
  });

  const computeSkillMatch = (job: JobOpening) => {
    const userSkills = (currentUser.skills || []).map(s => s.toLowerCase());
    const matched = job.requiredSkills.filter(rs => userSkills.some(us => us.includes(rs.toLowerCase()) || rs.toLowerCase().includes(us)));
    return job.requiredSkills.length > 0 ? Math.max(55, Math.min(98, Math.round((matched.length / job.requiredSkills.length) * 100))) : 80;
  };

  const handleUploadNewResume = () => {
    if (!newResumeName.trim()) return;
    addStudentResume({
      title: newResumeName.trim(),
      fileName: newResumeName.trim().endsWith('.pdf') ? newResumeName.trim() : `${newResumeName.trim()}.pdf`,
      skills: currentUser.skills || ['Java', 'SQL']
    });
    setSelectedResume(newResumeName.trim().endsWith('.pdf') ? newResumeName.trim() : `${newResumeName.trim()}.pdf`);
    setNewResumeName('');
  };

  const handleApply = async () => {
    if (!selectedJob) return;
    if (communityJobIds.has(selectedJob.id)) {
      setSubmitting(true);
      setCommunityError('');
      try {
        const application = await communityRequest<CommunityJobApplication>(`/jobs/${selectedJob.id}/applications`, {
          method: 'POST',
          instituteId: activeContextId,
          body: JSON.stringify({ resumeFileName: selectedResume, coverNote })
        });
        setCommunityApplications(current => [...current, toLocalApplication(application)]);
        setBannerMessage('Your application was submitted successfully.');
        setSelectedJob(null);
        setCoverNote('');
        setTimeout(() => setBannerMessage(null), 5000);
      } catch (error) {
        setCommunityError(error instanceof Error ? error.message : 'Your application could not be submitted.');
      } finally {
        setSubmitting(false);
      }
      return;
    }
    const result = applyForJob(selectedJob.id, selectedResume, coverNote);
    setBannerMessage(result.message);
    setSelectedJob(null);
    setCoverNote('');
    setTimeout(() => setBannerMessage(null), 5000);
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            <span>Career Opportunities & Placement Portal</span>
            <span className="text-xs px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-700 border border-emerald-200 font-bold">
              Institute + Independent Access
            </span>
          </h1>
          <p className="text-xs text-slate-500">
            Browse verified openings, check AI skill match scores, manage resumes, and apply directly
          </p>
        </div>
        {onNavigate && (
          <button
            onClick={() => onNavigate('my-applications')}
            className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold cursor-pointer"
          >
            View My ATS Applications ({allApplications.filter(a => a.studentId === currentUser.id).length})
          </button>
        )}
      </div>

      {bannerMessage && (
        <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          <span>{bannerMessage}</span>
        </div>
      )}
      {communityError && (
        <div role="alert" className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-800">
          {communityError}
        </div>
      )}

      {/* Search & Multi-Filter Bar */}
      <div className="p-4 rounded-3xl bg-white border border-slate-200 shadow-xs grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="relative lg:col-span-2">
          <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
          <input
            type="text"
            placeholder="Search job title, company, or tech..."
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs"
          />
        </div>
        <select value={techFilter} onChange={e => setTechFilter(e.target.value)} className="px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold">
          {allTechs.map(t => <option key={t} value={t}>{t === 'All' ? 'All Technologies' : t}</option>)}
        </select>
        <select value={locationFilter} onChange={e => setLocationFilter(e.target.value)} className="px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold">
          {allLocations.map(l => <option key={l} value={l}>{l === 'All' ? 'All Locations' : l}</option>)}
        </select>
        <div className="flex gap-2">
          <select value={workModeFilter} onChange={e => setWorkModeFilter(e.target.value)} className="flex-1 px-2.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold">
            {['All', 'Remote', 'Hybrid', 'On-Site'].map(m => <option key={m} value={m}>{m === 'All' ? 'Mode' : m}</option>)}
          </select>
          <select value={typeFilter} onChange={e => setTypeFilter(e.target.value)} className="flex-1 px-2.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold">
            {['All', 'Full-Time', 'Internship', 'Contract'].map(t => <option key={t} value={t}>{t === 'All' ? 'Type' : t}</option>)}
          </select>
        </div>
      </div>

      {/* Job Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {filteredJobs.map(job => {
          const alreadyApplied = allApplications.some(a => a.jobId === job.id && a.studentId === currentUser.id && a.status !== 'WITHDRAWN');
          const matchScore = computeSkillMatch(job);
          return (
            <div key={job.id} className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs flex flex-col justify-between space-y-4 hover:shadow-md transition-all">
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2 text-xs font-bold text-blue-700">
                      <Building2 className="w-4 h-4" />
                      <span>{job.companyName}</span>
                    </div>
                    <h2 className="text-lg font-black text-slate-900 mt-1">{job.jobTitle}</h2>
                  </div>
                  <span className="text-[11px] font-extrabold px-2.5 py-1 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 flex items-center gap-1 shrink-0">
                    <Sparkles className="w-3 h-3" /> {matchScore}% Match
                  </span>
                </div>

                <p className="text-xs text-slate-600 leading-relaxed line-clamp-2">{job.description}</p>

                <div className="flex flex-wrap gap-1.5">
                  {job.requiredTechnologies.map(tech => (
                    <span key={tech} className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700">
                      {tech}
                    </span>
                  ))}
                </div>

                <div className="grid grid-cols-2 gap-2 text-[11px] text-slate-600 pt-2 border-t border-slate-100">
                  <div className="flex items-center gap-1.5"><MapPin className="w-3.5 h-3.5 text-slate-400" /> {job.location} ({job.workMode})</div>
                  <div className="flex items-center gap-1.5 font-bold text-emerald-700"><Briefcase className="w-3.5 h-3.5" /> {job.salaryRange}</div>
                  <div className="flex items-center gap-1.5"><Users className="w-3.5 h-3.5 text-slate-400" /> {job.vacancies} Vacancies · {job.experienceRequired}</div>
                  <div className="flex items-center gap-1.5"><Clock className="w-3.5 h-3.5 text-amber-500" /> Deadline: {job.deadline}</div>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-3">
                <span className="text-[11px] text-slate-500 truncate">{job.eligibilityCriteria}</span>
                {alreadyApplied ? (
                  <span className="px-4 py-2 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-bold shrink-0 flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Applied
                  </span>
                ) : (
                  <button
                    onClick={() => setSelectedJob(job)}
                    className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shrink-0 cursor-pointer"
                  >
                    View & Apply
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Apply Modal */}
      {selectedJob && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm">
          <div className="w-full max-w-xl rounded-3xl bg-white border border-slate-200 p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between border-b border-slate-100 pb-3">
              <div>
                <div className="text-xs font-bold text-blue-600">{selectedJob.companyName}</div>
                <h2 className="text-lg font-black text-slate-900">{selectedJob.jobTitle}</h2>
              </div>
              <button onClick={() => setSelectedJob(null)} className="p-1.5 rounded-xl hover:bg-slate-100 cursor-pointer">
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>

            <div className="space-y-2 text-xs text-slate-700">
              <p>{selectedJob.description}</p>
              <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200 space-y-1">
                <div><strong>Eligibility:</strong> {selectedJob.eligibilityCriteria}</div>
                <div><strong>Qualification:</strong> {selectedJob.qualification}</div>
                <div><strong>Instructions:</strong> {selectedJob.applicationInstructions}</div>
              </div>
            </div>

            <div className="space-y-2 text-xs">
              <label className="font-bold text-slate-700 block">Select Resume</label>
              <select
                value={selectedResume}
                onChange={e => setSelectedResume(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 font-semibold"
              >
                {(currentUser.resumes || []).map(r => (
                  <option key={r.id} value={r.fileName}>{r.title} ({r.fileName})</option>
                ))}
                <option value="Student_Resume_2026.pdf">Student_Resume_2026.pdf</option>
              </select>

              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="Or add new resume file (e.g., Rahul_Java_CV.pdf)"
                  value={newResumeName}
                  onChange={e => setNewResumeName(e.target.value)}
                  className="flex-1 px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs"
                />
                <button
                  type="button"
                  onClick={handleUploadNewResume}
                  className="px-3 py-2 rounded-xl bg-slate-800 text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" /> Save
                </button>
              </div>
            </div>

            <div className="space-y-1 text-xs">
              <label className="font-bold text-slate-700 block">Cover Note (Optional)</label>
              <textarea
                rows={3}
                placeholder="Highlight your CodeLab rank, GitHub projects, or availability..."
                value={coverNote}
                onChange={e => setCoverNote(e.target.value)}
                className="w-full p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs"
              />
            </div>

            <button
              onClick={handleApply}
              disabled={submitting}
              className="w-full py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              <Send className="w-4 h-4" /> {submitting ? 'Submitting...' : 'Submit Application'}
            </button>
          </div>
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
