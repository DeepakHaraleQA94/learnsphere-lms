'use client';

import React, { useState } from 'react';
import { useLMS } from '@/lib/store';
import { AssignmentSubmissionType } from '@/types';
import { getLocalDateString } from '@/lib/dateUtils';
import AssignmentFileLink from '@/components/shared/AssignmentFileLink';
import {
  ASSIGNMENT_FILE_ACCEPT,
  deleteAssignmentFile,
  MAX_ASSIGNMENT_FILE_SIZE,
  saveAssignmentFile,
  validateAssignmentFile
} from '@/lib/assignmentFiles';
import {
  Upload,
  Calendar,
  Award,
  CheckCircle2,
  Clock,
  Send,
  MessageSquare,
  GitBranch,
  Code2,
  Link2,
  FileText,
  Sparkles,
  AlertTriangle
} from 'lucide-react';

export default function AssignmentsView() {
  const { assignments, currentUser, submitAssignment } = useLMS();
  const [selectedAsgId, setSelectedAsgId] = useState<string | null>(null);
  const [submissionType, setSubmissionType] = useState<AssignmentSubmissionType>('GITHUB_REPO');
  const [submissionFile, setSubmissionFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [githubRepoUrl, setGithubRepoUrl] = useState('');
  const [githubCommitOrPrUrl, setGithubCommitOrPrUrl] = useState('');
  const [githubBranch, setGithubBranch] = useState('main');
  const [externalProjectUrl, setExternalProjectUrl] = useState('');
  const [codeLanguage, setCodeLanguage] = useState('java');
  const [codeContent, setCodeContent] = useState('');
  const [textAnswer, setTextAnswer] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedAlert, setSubmittedAlert] = useState(false);
  const [submissionError, setSubmissionError] = useState<string | null>(null);
  const today = getLocalDateString();

  const handleSubmissionFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] || null;
    const validationError = file ? validateAssignmentFile(file) : null;
    setFileError(validationError);
    setSubmissionFile(file && !validationError ? file : null);
    event.target.value = '';
  };

  const handleSubmit = async (asgId: string) => {
    if (
      (submissionType === 'FILE_UPLOAD' && !submissionFile) ||
      ((submissionType === 'GITHUB_REPO' || submissionType === 'GITHUB_PR') && !githubRepoUrl.trim()) ||
      (submissionType === 'EXTERNAL_URL' && !externalProjectUrl.trim()) ||
      (submissionType === 'ONLINE_CODE' && !codeContent.trim()) ||
      (submissionType === 'TEXT_ANSWER' && !textAnswer.trim())
    ) {
      alert('Please complete the selected submission input before submitting.');
      return;
    }

    setIsSubmitting(true);
    setSubmissionError(null);
    let fileUrl: string | undefined;
    try {
      if (submissionType === 'FILE_UPLOAD' && submissionFile) {
        fileUrl = await saveAssignmentFile(submissionFile);
      }
      await submitAssignment(
        asgId,
        submissionType === 'FILE_UPLOAD'
          ? submissionFile?.name || ''
          : githubRepoUrl
            ? `${githubRepoUrl.split('/').pop() || 'repo'}.git`
            : `${submissionType.toLowerCase()}.txt`,
        textAnswer,
        {
          submissionType,
          githubRepoUrl: githubRepoUrl || undefined,
          githubCommitOrPrUrl: githubCommitOrPrUrl || undefined,
          githubBranch: githubBranch || 'main',
          externalProjectUrl: externalProjectUrl || undefined,
          codeLanguage,
          codeContent: codeContent || undefined,
          fileUrl
        }
      );
      setSelectedAsgId(null);
      setSubmissionFile(null);
      setFileError(null);
      setGithubRepoUrl('');
      setGithubCommitOrPrUrl('');
      setExternalProjectUrl('');
      setCodeContent('');
      setTextAnswer('');
      setSubmittedAlert(true);
      setTimeout(() => setSubmittedAlert(false), 4500);
    } catch (error) {
      if (fileUrl) {
        try {
          await deleteAssignmentFile(fileUrl);
        } catch (cleanupError) {
          console.error('Could not clean up an unused student assignment file.', cleanupError);
        }
      }
      setSubmissionError(error instanceof Error ? error.message : 'The assignment submission could not be saved.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">Assignments & GitHub Project Submissions</h1>
          <p className="text-xs text-slate-500">
            Submit files, GitHub repositories, commits/PRs, external project URLs, or online code with AI advisory pre-checks
          </p>
        </div>
        {submittedAlert && (
          <div className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-bold">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <span>Submission Recorded & AI Advisory Analysis Completed!</span>
          </div>
        )}
        {submissionError && (
          <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-bold text-rose-700">
            {submissionError}
          </div>
        )}
      </div>

      <div className="space-y-4">
        {assignments.map(asg => {
          const userSub = asg.submissions.find(s => s.studentId === currentUser.id);
          const isSelected = selectedAsgId === asg.id;
          const isNotOpen = !!asg.startDate && today < asg.startDate;
          const isPastStrictCutoff = asg.latePolicy === 'Strict Cutoff' && today > asg.dueDate;

          return (
            <div key={asg.id} className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2 mb-1.5 flex-wrap">
                    <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200">
                      {asg.courseName}
                    </span>
                    {asg.batch && (
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-600">
                        {asg.batch}
                      </span>
                    )}
                    <span className="text-xs text-slate-500">• Topic: <strong className="text-slate-700">{asg.topic}</strong></span>
                  </div>
                  <h2 className="text-lg font-bold text-slate-900 leading-tight">{asg.title}</h2>
                  <p className="text-xs text-slate-600 mt-1.5 max-w-2xl">{asg.description}</p>
                  {asg.instructions && (
                    <p className="text-[11px] text-slate-500 mt-1">
                      <strong>Instructions:</strong> {asg.instructions} · <strong>Late Policy:</strong> {asg.latePolicy || 'Standard'}
                    </p>
                  )}
                  {asg.attachmentUrl && (
                    <div className="mt-3">
                      <AssignmentFileLink
                        fileUrl={asg.attachmentUrl}
                        fileName={asg.attachmentName}
                        label="Download assignment brief"
                      />
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-4 shrink-0">
                  <div className="text-left md:text-right">
                    <div className="text-[10px] uppercase font-bold text-slate-400">Due Date</div>
                    <div className="text-xs font-bold text-amber-700 flex items-center gap-1 mt-0.5">
                      <Calendar className="w-3.5 h-3.5" />
                      <span>{asg.dueDate}</span>
                    </div>
                    {asg.startDate && <div className="mt-1 text-[10px] text-slate-500">Opens {asg.startDate}</div>}
                  </div>

                  <div className="text-left md:text-right">
                    <div className="text-[10px] uppercase font-bold text-slate-400">Max Marks</div>
                    <div className="text-xs font-bold text-slate-900 font-mono mt-0.5">{asg.maxMarks} Pts</div>
                  </div>
                  <div className="text-left md:text-right">
                    <div className="text-[10px] uppercase font-bold text-slate-400">Preferred method</div>
                    <div className="text-xs font-bold text-slate-900 mt-0.5">{(asg.submissionType || 'GITHUB_REPO').replace(/_/g, ' ')}</div>
                  </div>

                  <div>
                    {userSub ? (
                      <span className={`text-xs font-bold px-3 py-1.5 rounded-xl border flex items-center gap-1.5 ${
                        userSub.status === 'Graded'
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : userSub.status === 'Resubmission Requested'
                          ? 'bg-amber-50 text-amber-700 border-amber-200'
                          : 'bg-blue-50 text-blue-700 border-blue-200'
                      }`}>
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>{userSub.status}</span>
                      </span>
                    ) : (
                      <span className="text-xs font-bold px-3 py-1.5 rounded-xl bg-amber-50 text-amber-700 border border-amber-200 flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5" />
                        <span>Pending</span>
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Submitted GitHub & AI Advisory Summary */}
              {userSub && (
                <div className="space-y-3">
                  {userSub.fileUrl && (
                    <AssignmentFileLink
                      fileUrl={userSub.fileUrl}
                      fileName={userSub.fileName}
                      label="Download your submitted document"
                    />
                  )}
                  {userSub.githubInspection && (
                    <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-xs space-y-2">
                      <div className="flex items-center justify-between flex-wrap gap-2">
                        <span className="font-bold text-slate-900 flex items-center gap-1.5">
                          <GitBranch className="w-4 h-4 text-blue-600" />
                          GitHub Repo Verified: {userSub.githubInspection.owner}/{userSub.githubInspection.repoName} ({userSub.githubInspection.branch})
                        </span>
                        <span className="text-[10px] font-mono text-slate-500">{userSub.githubInspection.repoUrl}</span>
                      </div>
                      <p className="text-slate-600">{userSub.githubInspection.readmeSummary}</p>
                    </div>
                  )}

                  {userSub.aiEvaluation && (
                    <div className="p-4 rounded-2xl bg-indigo-50/70 border border-indigo-200 text-xs space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-indigo-900 flex items-center gap-1.5">
                          <Sparkles className="w-4 h-4 text-indigo-600" /> AI Advisory Code Analysis (Tutor retains final grading)
                        </span>
                        <span className="font-black text-indigo-700">Advisory Score: {userSub.aiEvaluation.advisoryScore}/100</span>
                      </div>
                      <div className="text-slate-700">• <strong>Structure:</strong> {userSub.aiEvaluation.codeStructure}</div>
                      <div className="text-slate-700">• <strong>Suggestions:</strong> {userSub.aiEvaluation.suggestions.join(' · ')}</div>
                    </div>
                  )}

                  {userSub.status === 'Graded' && (
                    <div className="p-4 rounded-2xl bg-emerald-50/60 border border-emerald-200 text-xs space-y-1">
                      <div className="flex items-center justify-between">
                        <div className="font-bold text-emerald-800 flex items-center gap-1.5">
                          <Award className="w-4 h-4 text-emerald-600" />
                          <span>Final Tutor Evaluation</span>
                        </div>
                        <div className="font-black text-slate-900 text-sm font-mono">
                          Marks: <span className="text-emerald-700">{userSub.marks}</span> / {asg.maxMarks}
                        </div>
                      </div>
                      <div className="text-slate-700 flex items-start gap-1.5 pt-1">
                        <MessageSquare className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                        <span>Remarks: <em>“{userSub.remarks}”</em></span>
                      </div>
                    </div>
                  )}

                  {userSub.status === 'Resubmission Requested' && (
                    <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-center gap-2">
                      <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                      <span><strong>Resubmission Requested:</strong> {userSub.remarks}</span>
                    </div>
                  )}
                </div>
              )}

              {/* Submission Form */}
              {(!userSub || userSub.status === 'Resubmission Requested') && (
                <div>
                  {!isSelected ? (
                    <button
                      type="button"
                      disabled={isNotOpen || isPastStrictCutoff}
                      onClick={() => {
                        setSubmissionType(asg.submissionType || 'GITHUB_REPO');
                        setSubmissionError(null);
                        setSubmissionFile(null);
                        setFileError(null);
                        setSelectedAsgId(asg.id);
                      }}
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-bold shadow-xs hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>{isNotOpen ? `Opens ${asg.startDate}` : isPastStrictCutoff ? 'Submission closed' : userSub ? 'Resubmit Assignment' : 'Submit Assignment'}</span>
                    </button>
                  ) : (
                    <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-4">
                      <div className="flex items-center justify-between flex-wrap gap-2">
                        <span className="text-xs font-bold text-slate-900">Choose Submission Method</span>
                        <button
                          onClick={() => {
                            setSelectedAsgId(null);
                            setSubmissionFile(null);
                            setFileError(null);
                          }}
                          className="text-xs text-slate-500 hover:text-slate-800 cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>

                      <div className="flex flex-wrap gap-1.5">
                        {[
                          { id: 'GITHUB_REPO', label: 'GitHub Repository', icon: GitBranch },
                          { id: 'GITHUB_PR', label: 'GitHub Commit / PR', icon: GitBranch },
                          { id: 'ONLINE_CODE', label: 'Online Code Editor', icon: Code2 },
                          { id: 'FILE_UPLOAD', label: 'PDF / Word / Image / ZIP', icon: Upload },
                          { id: 'EXTERNAL_URL', label: 'External Project URL', icon: Link2 },
                          { id: 'TEXT_ANSWER', label: 'Text Answer', icon: FileText }
                        ].map(m => {
                          const Icon = m.icon;
                          return (
                            <button
                              key={m.id}
                              type="button"
                              onClick={() => setSubmissionType(m.id as AssignmentSubmissionType)}
                              className={`px-3 py-1.5 rounded-xl text-[11px] font-bold flex items-center gap-1.5 border cursor-pointer ${
                                submissionType === m.id ? 'bg-blue-600 text-white border-blue-600' : 'bg-white text-slate-700 border-slate-200'
                              }`}
                            >
                              <Icon className="w-3.5 h-3.5" />
                              <span>{m.label}</span>
                            </button>
                          );
                        })}
                      </div>

                      {(submissionType === 'GITHUB_REPO' || submissionType === 'GITHUB_PR') && (
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                          <div className="sm:col-span-2">
                            <label className="block text-[11px] font-bold text-slate-700 mb-1">GitHub Repository URL *</label>
                            <input
                              type="url"
                              placeholder="https://github.com/username/project-repo"
                              value={githubRepoUrl}
                              onChange={e => setGithubRepoUrl(e.target.value)}
                              className="w-full px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-bold text-slate-700 mb-1">Branch</label>
                            <input
                              type="text"
                              value={githubBranch}
                              onChange={e => setGithubBranch(e.target.value)}
                              className="w-full px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs"
                            />
                          </div>
                          {submissionType === 'GITHUB_PR' && (
                            <div className="sm:col-span-3">
                              <label className="block text-[11px] font-bold text-slate-700 mb-1">Commit or Pull Request URL</label>
                              <input
                                type="url"
                                placeholder="https://github.com/username/project-repo/pull/12"
                                value={githubCommitOrPrUrl}
                                onChange={e => setGithubCommitOrPrUrl(e.target.value)}
                                className="w-full px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs"
                              />
                            </div>
                          )}
                        </div>
                      )}

                      {submissionType === 'ONLINE_CODE' && (
                        <div className="space-y-2">
                          <div className="flex items-center justify-between">
                            <label className="text-[11px] font-bold text-slate-700">Code Solution</label>
                            <select
                              value={codeLanguage}
                              onChange={e => setCodeLanguage(e.target.value)}
                              className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-xs font-bold"
                            >
                              <option value="java">Java</option>
                              <option value="python">Python</option>
                              <option value="javascript">JavaScript</option>
                              <option value="typescript">TypeScript</option>
                              <option value="sql">SQL</option>
                            </select>
                          </div>
                          <textarea
                            rows={6}
                            placeholder="// Paste or write your assignment code here..."
                            value={codeContent}
                            onChange={e => setCodeContent(e.target.value)}
                            className="w-full p-3 rounded-xl bg-slate-950 text-slate-100 font-mono text-xs"
                          />
                        </div>
                      )}

                      {submissionType === 'FILE_UPLOAD' && (
                        <div className="space-y-2">
                          <label className="block text-[11px] font-bold text-slate-700">Upload your completed document</label>
                          <input
                            type="file"
                            accept={ASSIGNMENT_FILE_ACCEPT}
                            onChange={handleSubmissionFileChange}
                            className="block w-full text-xs text-slate-600 file:mr-3 file:py-1.5 file:px-3 file:rounded-xl file:border-0 file:bg-blue-50 file:text-blue-700 file:font-bold"
                          />
                          <p className="text-[10px] text-slate-500">
                            {submissionFile ? `${submissionFile.name} · ${(submissionFile.size / 1024 / 1024).toFixed(1)} MB` : `PDF, Word, text, image, or ZIP · max ${(MAX_ASSIGNMENT_FILE_SIZE / 1024 / 1024).toFixed(0)} MB`}
                          </p>
                          <p className="text-[10px] text-slate-500">Saved in this browser and available to your tutor on this device.</p>
                          {fileError && <p role="alert" className="text-[10px] text-rose-700">{fileError}</p>}
                        </div>
                      )}

                      {submissionType === 'EXTERNAL_URL' && (
                        <div>
                          <label className="block text-[11px] font-bold text-slate-700 mb-1">Deployed / External Project URL *</label>
                          <input
                            type="url"
                            placeholder="https://my-project.vercel.app"
                            value={externalProjectUrl}
                            onChange={e => setExternalProjectUrl(e.target.value)}
                            className="w-full px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs"
                          />
                        </div>
                      )}

                      <div>
                        <label className="block text-[11px] font-bold text-slate-700 mb-1">Notes / Text Explanation</label>
                        <textarea
                          rows={2}
                          placeholder="Describe your implementation approach..."
                          value={textAnswer}
                          onChange={e => setTextAnswer(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs"
                        />
                      </div>

                      <div className="flex justify-end">
                        <button
                          disabled={isSubmitting || (submissionType === 'FILE_UPLOAD' && (!submissionFile || !!fileError))}
                          onClick={() => handleSubmit(asg.id)}
                          className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
                        >
                          <Send className="w-3.5 h-3.5" />
                          <span>{isSubmitting ? 'Analyzing & Submitting...' : 'Submit Assignment'}</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
