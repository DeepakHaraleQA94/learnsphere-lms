'use client';

import React, { useState } from 'react';
import type { Assignment, AssignmentSubmissionType, Batch, Course } from '@/types';
import { getLocalDateAfterDays, getLocalDateString } from '@/lib/dateUtils';
import {
  ASSIGNMENT_FILE_ACCEPT,
  deleteAssignmentFile,
  MAX_ASSIGNMENT_FILE_SIZE,
  saveAssignmentFile,
  validateAssignmentFile
} from '@/lib/assignmentFiles';

interface AssignmentComposerProps {
  courses: Course[];
  batches: Batch[];
  onCreate: (assignment: Partial<Assignment>) => Promise<Assignment>;
  onCreated: (assignment: Assignment) => void;
}

const submissionMethods: { value: AssignmentSubmissionType; label: string }[] = [
  { value: 'GITHUB_REPO', label: 'GitHub repository' },
  { value: 'GITHUB_PR', label: 'GitHub commit / pull request' },
  { value: 'ONLINE_CODE', label: 'Online code' },
  { value: 'FILE_UPLOAD', label: 'File upload' },
  { value: 'EXTERNAL_URL', label: 'External project URL' },
  { value: 'TEXT_ANSWER', label: 'Text answer' }
];
const latePolicies: NonNullable<Assignment['latePolicy']>[] = [
  'Allowed with 10% Penalty',
  'Strict Cutoff',
  'Grace Period (24h)'
];

export default function AssignmentComposer({ courses, batches, onCreate, onCreated }: AssignmentComposerProps) {
  const [title, setTitle] = useState('');
  const [courseName, setCourseName] = useState('');
  const [batchName, setBatchName] = useState('');
  const [topic, setTopic] = useState('');
  const [description, setDescription] = useState('');
  const [instructions, setInstructions] = useState('');
  const [startDate, setStartDate] = useState(() => getLocalDateString());
  const [dueDate, setDueDate] = useState(() => getLocalDateAfterDays(7));
  const [maxMarks, setMaxMarks] = useState(25);
  const [submissionType, setSubmissionType] = useState<AssignmentSubmissionType>('GITHUB_REPO');
  const [latePolicy, setLatePolicy] = useState<NonNullable<Assignment['latePolicy']>>('Allowed with 10% Penalty');
  const [attachmentFile, setAttachmentFile] = useState<File | null>(null);
  const [attachmentError, setAttachmentError] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const setSubmissionMethod = (value: string) => {
    const method = submissionMethods.find(item => item.value === value);
    if (method) setSubmissionType(method.value);
  };
  const setLateSubmissionPolicy = (value: string) => {
    const policy = latePolicies.find(item => item === value);
    if (policy) setLatePolicy(policy);
  };
  const handleAttachmentChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] || null;
    const validationError = file ? validateAssignmentFile(file) : null;
    setAttachmentError(validationError);
    setAttachmentFile(file && !validationError ? file : null);
    event.target.value = '';
  };

  const availableBatches = batches.filter(batch =>
    batch.status === 'Active' &&
    (batch.assignedCourse === courseName ||
      courses.some(course => course.name === courseName && batch.assignedCourse === course.id))
  );

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorMessage(null);
    setIsSubmitting(true);
    let attachmentUrl: string | undefined;
    let assignmentCreated = false;
    try {
      if (attachmentFile) attachmentUrl = await saveAssignmentFile(attachmentFile);
      const created = await onCreate({
        title,
        courseName,
        batch: batchName,
        topic,
        description,
        instructions,
        startDate,
        dueDate,
        maxMarks,
        submissionType,
        evaluationMethod: 'AI-Assisted + Manual',
        latePolicy,
        attachmentUrl,
        attachmentName: attachmentFile?.name
      });
      assignmentCreated = true;
      onCreated(created);
      setTitle('');
      setCourseName('');
      setBatchName('');
      setTopic('');
      setDescription('');
      setInstructions('');
      setStartDate(getLocalDateString());
      setDueDate(getLocalDateAfterDays(7));
      setMaxMarks(25);
      setSubmissionType('GITHUB_REPO');
      setLatePolicy('Allowed with 10% Penalty');
      setAttachmentFile(null);
      setAttachmentError(null);
    } catch (error) {
      if (attachmentUrl && !assignmentCreated) {
        try {
          await deleteAssignmentFile(attachmentUrl);
        } catch (cleanupError) {
          console.error('Could not clean up an unused assignment brief.', cleanupError);
        }
      }
      setErrorMessage(error instanceof Error ? error.message : 'Assignment could not be created.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4 rounded-3xl border border-slate-200 bg-white p-5 text-xs shadow-sm">
      <div>
        <h2 className="text-base font-black text-slate-900">Create assignment</h2>
        <p className="mt-1 text-slate-500">Choose the course and batch so the right students receive this work.</p>
      </div>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        <label className="space-y-1">
          <span className="font-bold text-slate-700">Assignment title</span>
          <input required maxLength={120} value={title} onChange={event => setTitle(event.target.value)} placeholder="e.g. Build a REST API" className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2" />
        </label>
        <label className="space-y-1">
          <span className="font-bold text-slate-700">Course</span>
          <select required value={courseName} onChange={event => { setCourseName(event.target.value); setBatchName(''); }} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
            <option value="">Select an active course</option>
            {courses.filter(course => course.status === 'Active').map(course => (
              <option key={course.id} value={course.name}>{course.name}</option>
            ))}
          </select>
        </label>
        <label className="space-y-1">
          <span className="font-bold text-slate-700">Batch</span>
          <select required value={batchName} onChange={event => setBatchName(event.target.value)} disabled={!courseName} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 disabled:opacity-60">
            <option value="">Select a batch</option>
            {availableBatches.map(batch => (
              <option key={batch.id} value={batch.name}>{batch.name} · {batch.studentCount} students</option>
            ))}
          </select>
          {courseName && availableBatches.length === 0 && <span className="block text-amber-700">No active batch is assigned to this course.</span>}
        </label>
        <label className="space-y-1">
          <span className="font-bold text-slate-700">Topic</span>
          <input required maxLength={120} value={topic} onChange={event => setTopic(event.target.value)} placeholder="e.g. REST API and validation" className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2" />
        </label>
        <label className="space-y-1">
          <span className="font-bold text-slate-700">Start date</span>
          <input required type="date" value={startDate} onChange={event => setStartDate(event.target.value)} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2" />
        </label>
        <label className="space-y-1">
          <span className="font-bold text-slate-700">Due date</span>
          <input required type="date" min={startDate} value={dueDate} onChange={event => setDueDate(event.target.value)} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2" />
        </label>
        <label className="space-y-1">
          <span className="font-bold text-slate-700">Maximum marks</span>
          <input required type="number" min={1} max={10000} step={1} value={maxMarks} onChange={event => setMaxMarks(Number(event.target.value))} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2" />
        </label>
        <label className="space-y-1">
          <span className="font-bold text-slate-700">Preferred submission method</span>
          <select value={submissionType} onChange={event => setSubmissionMethod(event.target.value)} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
            {submissionMethods.map(method => <option key={method.value} value={method.value}>{method.label}</option>)}
          </select>
        </label>
        <label className="space-y-1 md:col-span-2">
          <span className="font-bold text-slate-700">Description</span>
          <textarea required maxLength={4000} rows={3} value={description} onChange={event => setDescription(event.target.value)} placeholder="Explain the task and expected outcome." className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2" />
        </label>
        <label className="space-y-1">
          <span className="font-bold text-slate-700">Instructions (optional)</span>
          <textarea maxLength={4000} rows={2} value={instructions} onChange={event => setInstructions(event.target.value)} placeholder="Submission checklist or formatting guidance." className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2" />
        </label>
        <label className="space-y-1">
          <span className="font-bold text-slate-700">Assignment brief / reference document (optional)</span>
          <input
            type="file"
            accept={ASSIGNMENT_FILE_ACCEPT}
            onChange={handleAttachmentChange}
            className="block w-full text-xs text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-blue-50 file:px-3 file:py-2 file:font-bold file:text-blue-700"
          />
          <span className="block text-[10px] text-slate-500">
          {attachmentFile ? `${attachmentFile.name} · ${(attachmentFile.size / 1024 / 1024).toFixed(1)} MB` : `PDF, Word, text, image, or ZIP · max ${(MAX_ASSIGNMENT_FILE_SIZE / 1024 / 1024).toFixed(0)} MB`}
          </span>
          <span className="block text-[10px] text-slate-500">Saved in this browser and available to accounts using this device.</span>
          {attachmentError && <span role="alert" className="block text-[10px] text-rose-700">{attachmentError}</span>}
        </label>
        <label className="space-y-1">
          <span className="font-bold text-slate-700">Late submission policy</span>
          <select value={latePolicy} onChange={event => setLateSubmissionPolicy(event.target.value)} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
            {latePolicies.map(policy => <option key={policy}>{policy}</option>)}
          </select>
        </label>
      </div>

      {courses.filter(course => course.status === 'Active').length === 0 && (
        <p className="rounded-xl bg-amber-50 p-3 text-amber-800">Publish or assign an active course before creating an assignment.</p>
      )}
      {batches.filter(batch => batch.status === 'Active').length === 0 && (
        <p className="rounded-xl bg-amber-50 p-3 text-amber-800">An active batch with enrolled students is required before creating an assignment.</p>
      )}
      {errorMessage && <p role="alert" className="rounded-xl bg-rose-50 p-3 text-rose-800">{errorMessage}</p>}
      <button
        type="submit"
        disabled={isSubmitting || !availableBatches.length || !!attachmentError}
        className="rounded-xl bg-blue-600 px-4 py-2.5 font-bold text-white disabled:cursor-not-allowed disabled:opacity-50"
      >
        {isSubmitting ? 'Creating assignment...' : 'Create assignment'}
      </button>
    </form>
  );
}
