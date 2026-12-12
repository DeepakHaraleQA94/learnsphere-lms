'use client';

import React, { useState } from 'react';
import { useLMS } from '@/lib/store';
import AssignmentComposer from '@/components/shared/AssignmentComposer';
import AssignmentFileLink from '@/components/shared/AssignmentFileLink';
import ExamComposer from '@/components/shared/ExamComposer';
import QuestionBankManager from '@/components/shared/QuestionBankManager';
import ClassRecordingManager from '@/components/shared/ClassRecordingManager';
import StudyMaterialManager from '@/components/shared/StudyMaterialManager';
import JobPostingManager from '@/components/shared/JobPostingManager';
import { DashboardHero, DashboardMetricCard } from '@/components/shared/DashboardPrimitives';
import { getLocalDateString } from '@/lib/dateUtils';
import {
  BookOpen,
  Video,
  GraduationCap,
  Database,
  GitBranch,
  Sparkles,
  RefreshCw,
  XCircle,
  ExternalLink,
  Layers,
  UserPlus
} from 'lucide-react';
import ProfileView from '@/components/student/ProfileView';

interface TutorDashboardProps {
  currentTab?: string;
  onNavigate?: (tabId: string) => void;
}

export default function TutorDashboard({ currentTab = 'dashboard', onNavigate }: TutorDashboardProps) {
  const {
    currentUser,
    currentInstitute,
    activeContextId,
    users,
    batches,
    courses,
    classes,
    assignments,
    materials,
    tests,
    questionBank,
    testResults,
    jobOpenings,
    jobApplications,
    addCourse,
    addBatch,
    registerStudent,
    scheduleClass,
    updateClassStatus,
    publishClassRecording,
    markClassAttendance,
    uploadMaterial,
    createAssignment,
    gradeAssignment,
    createTest,
    publishTestResults,
    addQuestionToBank,
    deleteQuestionFromBank,
    createJobOpening,
    toggleJobStatus
  } = useLMS();

  const [notice, setNotice] = useState<string | null>(null);
  const [noticeType, setNoticeType] = useState<'success' | 'error'>('success');
  const notify = (msg: string, type: 'success' | 'error' = 'success') => {
    setNoticeType(type);
    setNotice(msg);
    setTimeout(() => setNotice(null), 4000);
  };

  // Class scheduling
  const [clsTopic, setClsTopic] = useState('');
  const [clsCourseId, setClsCourseId] = useState('');
  const [clsBatch, setClsBatch] = useState('');
  const [clsPlatform, setClsPlatform] = useState<'Google Meet' | 'Zoom' | 'Microsoft Teams' | 'Custom URL' | 'LearnSphere Live'>('Google Meet');
  const [clsDate, setClsDate] = useState(new Date().toISOString().slice(0, 10));
  const [clsTime, setClsTime] = useState('16:00');
  const [clsEndTime, setClsEndTime] = useState('17:00');
  const [clsMeetingLink, setClsMeetingLink] = useState('');
  const [reschedulingClassId, setReschedulingClassId] = useState<string | null>(null);
  const [rescheduleDate, setRescheduleDate] = useState('');
  const [rescheduleStartTime, setRescheduleStartTime] = useState('');
  const [rescheduleEndTime, setRescheduleEndTime] = useState('');

  // Course creation (respects institute permission when institute-linked)
  const [cName, setCName] = useState('');
  const [cCode, setCCode] = useState('');
  const canCreateCourse = currentUser.instituteId === 'INDEPENDENT' && activeContextId === 'INDEPENDENT';
  const isIndividualTutor = currentUser.role === 'TUTOR' &&
    currentUser.instituteId === 'INDEPENDENT' &&
    activeContextId === 'INDEPENDENT';
  const [studentFirstName, setStudentFirstName] = useState('');
  const [studentLastName, setStudentLastName] = useState('');
  const [studentEmail, setStudentEmail] = useState('');
  const [studentPassword, setStudentPassword] = useState('');
  const [batchName, setBatchName] = useState('');
  const [batchAcademicYear, setBatchAcademicYear] = useState(String(new Date().getFullYear()));
  const [batchCourseId, setBatchCourseId] = useState('');
  const [batchStudentIds, setBatchStudentIds] = useState<string[]>([]);

  // Assignment creation & grading
  const [gradingMarks, setGradingMarks] = useState<Record<string, number>>({});
  const [gradingRemarks, setGradingRemarks] = useState<Record<string, string>>({});

  const tutorName = `${currentUser.firstName} ${currentUser.lastName}`.trim();
  const tutorBatches = batches.filter(batch =>
    batch.instituteId === activeContextId &&
    batch.status === 'Active' &&
    (batch.assignedTutor === currentUser.id || batch.assignedTutor === tutorName) &&
    users.some(student =>
      student.role === 'STUDENT' &&
      student.status === 'Active' &&
      ((student.instituteId === activeContextId && student.batch === batch.name) ||
        student.memberships?.some(membership =>
          membership.instituteId === activeContextId &&
          membership.roleInInstitute === 'STUDENT' &&
          membership.status === 'Active' &&
          membership.batch === batch.name
        ))
    )
  );
  const tutorCourses = courses.filter(course =>
    course.instituteId === activeContextId &&
    course.status === 'Active' &&
    (
      tutorBatches.some(batch => batch.assignedCourse === course.name || batch.assignedCourse === course.id) ||
      course.tutorId === currentUser.id ||
      (!course.tutorId && course.tutorName === tutorName)
    )
  );
  const selectedClassCourse = courses.find(course => course.id === clsCourseId);
  const availableClassBatches = tutorBatches.filter(batch =>
    !selectedClassCourse || !batch.assignedCourse ||
    batch.assignedCourse === selectedClassCourse.name || batch.assignedCourse === selectedClassCourse.id
  );
  const assignedStudents = users.filter(user => {
    if (user.role !== 'STUDENT' || user.status !== 'Active') return false;
    const membership = user.memberships?.find(item =>
      item.instituteId === activeContextId &&
      item.roleInInstitute === 'STUDENT' &&
      item.status === 'Active'
    );
    const belongsToContext = activeContextId === 'INDEPENDENT'
      ? user.instituteId === 'INDEPENDENT'
      : user.instituteId === activeContextId || !!membership;
    if (!belongsToContext) return false;

    const studentBatch = membership?.batch ||
      (user.instituteId === activeContextId ? user.batch : undefined);
    const assignedToBatch = !!studentBatch && tutorBatches.some(batch => batch.name === studentBatch);
    const enrolledInTutorCourse = !!user.courseEnrolled && tutorCourses.some(course =>
      course.id === user.courseEnrolled || course.name === user.courseEnrolled
    );
    return assignedToBatch || enrolledInTutorCourse;
  });
  const managedStudents = isIndividualTutor
    ? users.filter(user =>
        user.role === 'STUDENT' &&
        user.status === 'Active' &&
        user.instituteId === 'INDEPENDENT'
      )
    : assignedStudents;
  const myClasses = classes.filter(cls => cls.tutorId === currentUser.id && cls.instituteId === activeContextId);
  const scheduledClasses = myClasses.filter(cls => cls.status === 'Scheduled' || cls.status === 'Rescheduled' || cls.status === 'Live');
  const tutorJobOpenings = jobOpenings.filter(job => job.instituteId === activeContextId);
  const tutorJobApplications = jobApplications.filter(application =>
    application.instituteId === activeContextId && tutorJobOpenings.some(job => job.id === application.jobId)
  );

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {notice && (
        <div className={`rounded-xl border px-4 py-2 text-xs font-bold ${noticeType === 'error' ? 'bg-rose-50 border-rose-200 text-rose-700' : 'bg-emerald-50 border-emerald-200 text-emerald-700'}`}>
          {notice}
        </div>
      )}
      {currentTab === 'dashboard' ? (
        <DashboardHero
          eyebrow={`Faculty workspace · ${activeContextId}`}
          title={`Welcome, ${currentUser.firstName} ${currentUser.lastName}`}
          description="Manage your teaching schedule, learning resources, assignments, question banks, and student outcomes."
          icon={BookOpen}
          tone="cobalt"
          aside={
            <div className="space-y-3">
              <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-white/60">Teaching at a glance</p>
              <div className="flex items-end justify-between gap-3">
                <span className="text-xs text-white/75">Scheduled and live classes</span>
                <span className="text-3xl font-black text-white">{scheduledClasses.length}</span>
              </div>
              <div className="flex items-center justify-between border-t border-white/10 pt-3">
                <span className="text-xs text-white/75">Assigned learners</span>
                <span className="text-lg font-black text-white">{assignedStudents.length}</span>
              </div>
              <button type="button" onClick={() => onNavigate?.('live-classes')} className="w-full rounded-xl bg-white px-3 py-2 text-xs font-extrabold text-emerald-950 transition-colors hover:bg-emerald-50">
                Open teaching schedule
              </button>
            </div>
          }
        />
      ) : (
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-widest text-emerald-800">
              Faculty Workspace · {activeContextId}
            </span>
            <h1 className="mt-2 text-2xl font-black text-slate-900">Welcome, {currentUser.firstName} {currentUser.lastName}</h1>
            <p className="text-xs text-slate-500">Manage courses, classes, materials, assessments, and students.</p>
          </div>
        </div>
      )}

      {/* DASHBOARD */}
      {currentTab === 'dashboard' && (
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {[
            { label: 'My Courses', value: tutorCourses.length, hint: 'Assigned to this workspace', icon: BookOpen, tab: 'courses', tone: 'blue' as const },
            { label: 'Scheduled Classes', value: scheduledClasses.length, hint: 'Open your teaching schedule', icon: Video, tab: 'live-classes', tone: 'emerald' as const },
            { label: 'Assigned Students', value: assignedStudents.length, hint: 'Learners in your classes', icon: GraduationCap, tab: 'students', tone: 'amber' as const },
            { label: 'Question Bank', value: questionBank.length, hint: 'Reusable assessment questions', icon: Database, tab: 'question-bank', tone: 'violet' as const }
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
      )}

      {/* COURSES */}
      {currentTab === 'courses' && (
        <div className="space-y-4">
          {canCreateCourse ? (
            <form
              onSubmit={async e => {
                e.preventDefault();
                await addCourse({ name: cName, code: cCode || undefined });
                setCName(''); setCCode('');
                notify('Course published.');
              }}
              className="p-5 rounded-3xl bg-white border border-slate-200 flex flex-wrap gap-2.5 text-xs"
            >
              <input required placeholder="Course Title" value={cName} onChange={e => setCName(e.target.value)} className="flex-1 min-w-[200px] px-3 py-2 rounded-xl bg-slate-50 border border-slate-200" />
              <input placeholder="Code" value={cCode} onChange={e => setCCode(e.target.value)} className="px-3 py-2 rounded-xl bg-slate-50 border border-slate-200" />
              <button type="submit" className="px-4 py-2 rounded-xl bg-blue-600 text-white font-bold cursor-pointer">Publish Course</button>
            </form>
          ) : (
            <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-800 font-semibold">
              Only independent tutors can publish courses. Ask {currentInstitute.name || 'your institute administrator'} to add or assign courses for you.
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {tutorCourses.map(c => (
              <div key={c.id} className="p-5 rounded-3xl bg-white border border-slate-200 text-xs space-y-1.5">
                <div className="font-mono text-blue-700 font-bold">{c.code} · {c.instituteId}</div>
                <div className="font-black text-sm text-slate-900">{c.name}</div>
                <div className="text-slate-600">{c.modules.length} Modules · {c.enrolledStudentsCount} Enrolled Students</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* MY CLASSES */}
      {currentTab === 'live-classes' && (
        <div className="space-y-4">
          {(tutorCourses.length === 0 || tutorBatches.length === 0) && activeContextId !== 'INDEPENDENT' && (
            <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-800">
              Ask your institute administrator to assign you an active course and batch before scheduling a class.
            </div>
          )}
          <form
            onSubmit={async e => {
              e.preventDefault();
              const result = await scheduleClass({
                topic: clsTopic,
                courseId: clsCourseId,
                batch: clsBatch,
                tutorId: currentUser.id,
                meetingPlatform: clsPlatform,
                date: clsDate,
                time: clsTime,
                endTime: clsEndTime,
                meetingLink: clsMeetingLink
              });
              if (!result.success) {
                notify(result.message, 'error');
                return;
              }
              setClsTopic('');
              setClsMeetingLink('');
              notify(result.message);
            }}
            className="p-5 rounded-3xl bg-white border border-slate-200 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 text-xs"
          >
            <input required placeholder="Session topic" value={clsTopic} onChange={e => setClsTopic(e.target.value)} className="px-3 py-2 rounded-xl bg-slate-50 border border-slate-200" />
            <select required value={clsCourseId} onChange={e => { setClsCourseId(e.target.value); setClsBatch(''); }} className="px-3 py-2 rounded-xl bg-slate-50 border border-slate-200">
              <option value="">Select assigned course</option>
              {tutorCourses.map(course => <option key={course.id} value={course.id}>{course.name}</option>)}
            </select>
            <select required value={clsBatch} onChange={e => setClsBatch(e.target.value)} className="px-3 py-2 rounded-xl bg-slate-50 border border-slate-200">
              <option value="">{activeContextId === 'INDEPENDENT' ? 'Select audience' : 'Select your batch'}</option>
              {activeContextId === 'INDEPENDENT'
                ? <option value="All">All independent learners</option>
                : availableClassBatches.map(batch => <option key={batch.id} value={batch.name}>{batch.name}</option>)}
            </select>
            <select value={clsPlatform} onChange={e => setClsPlatform(e.target.value as typeof clsPlatform)} className="px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 font-bold">
              <option>Google Meet</option><option>Zoom</option><option>Microsoft Teams</option><option>Custom URL</option><option>LearnSphere Live</option>
            </select>
            <input required type="date" value={clsDate} onChange={e => setClsDate(e.target.value)} className="px-3 py-2 rounded-xl bg-slate-50 border border-slate-200" />
            <input required type="time" value={clsTime} onChange={e => setClsTime(e.target.value)} className="px-3 py-2 rounded-xl bg-slate-50 border border-slate-200" aria-label="Session start time" />
            <input required type="time" value={clsEndTime} onChange={e => setClsEndTime(e.target.value)} className="px-3 py-2 rounded-xl bg-slate-50 border border-slate-200" aria-label="Session end time" />
            <input required={clsPlatform !== 'LearnSphere Live'} disabled={clsPlatform === 'LearnSphere Live'} type="url" pattern="https://.*" placeholder={clsPlatform === 'LearnSphere Live' ? 'No external link needed' : 'HTTPS meeting URL from provider'} value={clsMeetingLink} onChange={e => setClsMeetingLink(e.target.value)} className="lg:col-span-3 px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 disabled:opacity-50" />
            <p className="lg:col-span-3 text-slate-500">
              {clsPlatform === 'LearnSphere Live'
                ? 'A private in-app classroom with audio, video, screen sharing, and instructor-controlled cloud recording.'
                : `Create the meeting in ${clsPlatform}, then paste its real HTTPS join link. Automatic provider link creation is not configured.`}
            </p>
            <p className="lg:col-span-3 text-slate-500">
              Scheduling publishes this class to students in the selected course and batch in their Live Classroom Hub and dashboard. It does not send an email.
            </p>
            <button type="submit" className="px-4 py-2 rounded-xl bg-blue-600 text-white font-bold cursor-pointer">Schedule Session</button>
          </form>

          <div className="space-y-3">
            {myClasses.map(cls => {
              const classStudents = assignedStudents.filter(student => {
                const membership = student.memberships?.find(item =>
                  item.instituteId === activeContextId && item.roleInInstitute === 'STUDENT' && item.status === 'Active'
                );
                const batch = membership?.batch || student.batch;
                return !cls.batch || cls.batch === 'All' || cls.batch === batch;
              });
              const attendanceRecords = cls.attendance || [];
              return (
              <div key={cls.id} className="p-5 rounded-3xl bg-white border border-slate-200 text-xs space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <div className="font-black text-sm text-slate-900">{cls.topic}</div>
                    <div className="text-slate-500">{cls.courseName} · {cls.batch || 'All batches'} · {cls.date} {cls.time}-{cls.endTime} · {cls.meetingPlatform} · Status: <strong>{cls.status}</strong></div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {cls.meetingLink && cls.status !== 'Cancelled' && cls.status !== 'Completed' && (
                      <a href={cls.meetingLink} target={cls.meetingPlatform === 'LearnSphere Live' ? undefined : '_blank'} rel="noopener noreferrer" onClick={() => {
                        if (cls.meetingPlatform !== 'LearnSphere Live') void updateClassStatus(cls.id, { status: 'Live' });
                      }} className="px-3 py-1.5 rounded-xl bg-emerald-600 text-white font-bold flex items-center gap-1">
                        <ExternalLink className="w-3 h-3" /> Start / Open
                      </a>
                    )}
                    {!cls.meetingLink && cls.status !== 'Cancelled' && <span className="text-[10px] font-semibold text-amber-700">Meeting link pending</span>}
                    {cls.status === 'Live' && (
                      <button
                        type="button"
                        onClick={async () => {
                          const result = await updateClassStatus(cls.id, { status: 'Completed' });
                          notify(result.success ? 'Class marked as completed.' : result.message, result.success ? 'success' : 'error');
                        }}
                        className="px-3 py-1.5 rounded-xl bg-slate-800 text-white font-bold"
                      >
                        Complete Session
                      </button>
                    )}
                    {(cls.status === 'Scheduled' || cls.status === 'Rescheduled') && (
                      <button
                        type="button"
                        onClick={() => {
                          setReschedulingClassId(cls.id);
                          setRescheduleDate(cls.date || getLocalDateString());
                          setRescheduleStartTime(cls.time || '16:00');
                          setRescheduleEndTime(cls.endTime || '17:00');
                        }}
                        className="px-3 py-1.5 rounded-xl bg-amber-50 text-amber-700 border border-amber-200 font-bold flex items-center gap-1 cursor-pointer"
                      >
                        <RefreshCw className="w-3 h-3" /> Reschedule
                      </button>
                    )}
                    {(cls.status === 'Scheduled' || cls.status === 'Rescheduled' || cls.status === 'Live') && (
                      <button
                        type="button"
                        onClick={async () => {
                          const result = await updateClassStatus(cls.id, { status: 'Cancelled' });
                          if (!result.success) {
                            notify(result.message, 'error');
                            return;
                          }
                          setReschedulingClassId(null);
                          notify('Class cancelled.');
                        }}
                        className="px-3 py-1.5 rounded-xl bg-rose-50 text-rose-700 border border-rose-200 font-bold flex items-center gap-1 cursor-pointer"
                      >
                        <XCircle className="w-3 h-3" /> Cancel
                      </button>
                    )}
                  </div>
                </div>
                {reschedulingClassId === cls.id && (
                  <form
                    onSubmit={async event => {
                      event.preventDefault();
                      const timeToMinutes = (value: string) => {
                        const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(value);
                        return match ? Number(match[1]) * 60 + Number(match[2]) : null;
                      };
                      const startMinutes = timeToMinutes(rescheduleStartTime);
                      const endMinutes = timeToMinutes(rescheduleEndTime);
                      if (rescheduleDate < getLocalDateString()) {
                        notify('Choose today or a future date for the rescheduled class.', 'error');
                        return;
                      }
                      if (startMinutes === null || endMinutes === null || endMinutes <= startMinutes) {
                        notify('Session end time must be later than its start time.', 'error');
                        return;
                      }
                      const result = await updateClassStatus(cls.id, {
                        status: 'Rescheduled',
                        date: rescheduleDate,
                        time: rescheduleStartTime,
                        endTime: rescheduleEndTime,
                        durationMinutes: endMinutes - startMinutes
                      });
                      if (!result.success) {
                        notify(result.message, 'error');
                        return;
                      }
                      setReschedulingClassId(null);
                      notify('Class time updated and students will see the new schedule.');
                    }}
                    className="grid grid-cols-1 gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 sm:grid-cols-[1fr_1fr_1fr_auto_auto] sm:items-end"
                  >
                    <label className="space-y-1">
                      <span className="block font-bold text-slate-700">New date</span>
                      <input required type="date" min={getLocalDateString()} value={rescheduleDate} onChange={event => setRescheduleDate(event.target.value)} className="w-full rounded-lg border border-slate-200 bg-white px-2 py-1.5" />
                    </label>
                    <label className="space-y-1">
                      <span className="block font-bold text-slate-700">Start time</span>
                      <input required type="time" value={rescheduleStartTime} onChange={event => setRescheduleStartTime(event.target.value)} className="w-full rounded-lg border border-slate-200 bg-white px-2 py-1.5" />
                    </label>
                    <label className="space-y-1">
                      <span className="block font-bold text-slate-700">End time</span>
                      <input required type="time" value={rescheduleEndTime} onChange={event => setRescheduleEndTime(event.target.value)} className="w-full rounded-lg border border-slate-200 bg-white px-2 py-1.5" />
                    </label>
                    <button type="submit" className="rounded-lg bg-amber-600 px-3 py-2 font-bold text-white">Save time</button>
                    <button type="button" onClick={() => setReschedulingClassId(null)} className="rounded-lg bg-white px-3 py-2 font-bold text-slate-700">Cancel</button>
                  </form>
                )}
                {cls.meetingPlatform === 'LearnSphere Live' ? (
                  <div className="rounded-2xl border border-indigo-200 bg-indigo-50 p-3 text-xs text-indigo-900">
                    Cloud recordings are managed inside the classroom.
                    <a href={`/classroom/${cls.id}`} className="ml-2 font-bold underline">Open classroom / recording</a>
                  </div>
                ) : (
                  <ClassRecordingManager
                    key={`${cls.id}:${cls.recordingUrl || ''}`}
                    liveClass={cls}
                    onSave={publishClassRecording}
                    onNotice={notify}
                  />
                )}
                <section aria-label={`Attendance for ${cls.topic}`} className="rounded-2xl border border-slate-200 bg-slate-50 p-3 space-y-2">
                  <h3 className="font-bold text-slate-800">Student attendance</h3>
                  {classStudents.length === 0 ? (
                    <p className="text-slate-500">No active students are assigned to this class batch.</p>
                  ) : classStudents.map(student => {
                    const record = attendanceRecords.find(item => item.studentId === student.id);
                    const status = record?.status || 'Not marked';
                    const statusClass = status === 'Present'
                      ? 'bg-emerald-50 text-emerald-700'
                      : status === 'Absent'
                        ? 'bg-rose-50 text-rose-700'
                        : status === 'Joined'
                          ? 'bg-blue-50 text-blue-700'
                          : 'bg-slate-200 text-slate-600';
                    const studentName = `${student.firstName} ${student.lastName}`;
                    return (
                      <div key={student.id} className="flex flex-col gap-2 rounded-xl border border-slate-200 bg-white p-3 sm:flex-row sm:items-center sm:justify-between">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-slate-900">{studentName}</span>
                          <span aria-live="polite" className={`rounded-full px-2 py-1 text-[10px] font-bold ${statusClass}`}>{status}</span>
                        </div>
                        <div className="flex gap-2">
                          <button
                            type="button"
                            aria-label={`Mark ${studentName} present`}
                            disabled={status === 'Present'}
                            onClick={() => {
                              const updated = markClassAttendance(cls.id, student.id, studentName, 'Present');
                              notify(updated ? `Marked ${studentName} present.` : `Could not update attendance for ${studentName}.`, updated ? 'success' : 'error');
                            }}
                            className="rounded-lg bg-emerald-600 px-3 py-1.5 font-bold text-white disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            Mark Present
                          </button>
                          <button
                            type="button"
                            aria-label={`Mark ${studentName} absent`}
                            disabled={status === 'Absent'}
                            onClick={() => {
                              const updated = markClassAttendance(cls.id, student.id, studentName, 'Absent');
                              notify(updated ? `Marked ${studentName} absent.` : `Could not update attendance for ${studentName}.`, updated ? 'success' : 'error');
                            }}
                            className="rounded-lg bg-rose-600 px-3 py-1.5 font-bold text-white disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            Mark Absent
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </section>
              </div>
              );
            })}
          </div>
        </div>
      )}

      {/* STUDENTS */}
      {currentTab === 'students' && (
        <div className="space-y-4">
          {isIndividualTutor && (
            <form
              onSubmit={async event => {
                event.preventDefault();
                try {
                  const result = await registerStudent({
                    firstName: studentFirstName,
                    lastName: studentLastName,
                    email: studentEmail,
                    password: studentPassword,
                    instituteCode: 'INDEPENDENT',
                    isIndependent: true
                  });
                  if (!result.success) {
                    notify(result.message || 'The student account could not be created.', 'error');
                    return;
                  }
                  setStudentFirstName('');
                  setStudentLastName('');
                  setStudentEmail('');
                  setStudentPassword('');
                  notify('Student account created. Add them to a batch from My Batches.');
                } catch (error) {
                  notify(error instanceof Error ? error.message : 'The student account could not be created.', 'error');
                }
              }}
              className="rounded-3xl border border-slate-200 bg-white p-6"
            >
              <div className="mb-4 flex items-center gap-2">
                <UserPlus size={18} className="text-blue-600" />
                <h2 className="text-lg font-black text-slate-900">Create a student account</h2>
              </div>
              <p className="mb-4 text-xs text-slate-500">This student will be visible only to you until you assign them to one of your batches.</p>
              <div className="flex flex-wrap gap-2.5 text-xs">
                <input required placeholder="First name" value={studentFirstName} onChange={event => setStudentFirstName(event.target.value)} className="min-w-[150px] flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2" />
                <input placeholder="Last name" value={studentLastName} onChange={event => setStudentLastName(event.target.value)} className="min-w-[150px] flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2" />
                <input required type="email" placeholder="Student email" value={studentEmail} onChange={event => setStudentEmail(event.target.value)} className="min-w-[200px] flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2" />
                <input required type="password" minLength={8} placeholder="Temporary password (8+ characters)" value={studentPassword} onChange={event => setStudentPassword(event.target.value)} className="min-w-[220px] flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2" />
                <button type="submit" className="rounded-xl bg-blue-600 px-4 py-2 font-bold text-white">Create student</button>
              </div>
            </form>
          )}
          <div className="rounded-3xl border border-slate-200 bg-white p-6 space-y-3 text-xs">
            <h2 className="text-lg font-black text-slate-900">{isIndividualTutor ? 'My Students' : 'Assigned Students'} ({managedStudents.length})</h2>
            {managedStudents.length === 0 && (
              <p className="rounded-xl bg-slate-50 p-4 text-slate-500">
                {isIndividualTutor ? 'Create a student account above, then assign them to a batch.' : 'No students have been assigned to your classes yet.'}
              </p>
            )}
            {managedStudents.map(st => (
              <div key={st.id} className="flex items-center justify-between rounded-2xl border border-slate-200 bg-slate-50 p-4">
                <div>
                  <div className="font-bold text-slate-900">{st.firstName} {st.lastName}</div>
                  <div className="text-slate-500">{st.email} · {st.batch || 'Not assigned to a batch'}{st.courseEnrolled ? ` · ${st.courseEnrolled}` : ''}</div>
                </div>
                <span className="rounded-full bg-emerald-100 px-3 py-1 text-[10px] font-bold text-emerald-700">{st.status}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {currentTab === 'batches' && isIndividualTutor && (
        <div className="space-y-4">
          <form
            onSubmit={async event => {
              event.preventDefault();
              const course = courses.find(item => item.id === batchCourseId);
              if (!course) {
                notify('Choose one of your active courses first.', 'error');
                return;
              }
              try {
                const result = await addBatch({
                  instituteId: 'INDEPENDENT',
                  name: batchName,
                  academicYear: batchAcademicYear,
                  assignedCourse: course.name,
                  assignedTutor: currentUser.id,
                  status: 'Active'
                }, batchStudentIds);
                if (!result.success) {
                  notify(result.message, 'error');
                  return;
                }
                setBatchName('');
                setBatchCourseId('');
                setBatchStudentIds([]);
                notify(result.message);
              } catch (error) {
                notify(error instanceof Error ? error.message : 'The batch could not be created.', 'error');
              }
            }}
            className="rounded-3xl border border-slate-200 bg-white p-6"
          >
            <div className="mb-4 flex items-center gap-2">
              <Layers size={18} className="text-blue-600" />
              <h2 className="text-lg font-black text-slate-900">Create a batch</h2>
            </div>
            <p className="mb-4 text-xs text-slate-500">Choose your course and select the students to assign. Only your student accounts and batches are visible to you.</p>
            <div className="grid gap-3 md:grid-cols-2">
              <input required placeholder="Batch name" value={batchName} onChange={event => setBatchName(event.target.value)} className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs" />
              <input placeholder="Academic year" value={batchAcademicYear} onChange={event => setBatchAcademicYear(event.target.value)} className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs" />
              <select required value={batchCourseId} onChange={event => setBatchCourseId(event.target.value)} className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs">
                <option value="">Choose your active course</option>
                {courses.filter(course => course.instituteId === 'INDEPENDENT' && course.status === 'Active' && course.tutorId === currentUser.id).map(course => (
                  <option key={course.id} value={course.id}>{course.name}</option>
                ))}
              </select>
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                <p className="mb-2 font-bold text-slate-700">Assign students</p>
                {managedStudents.length === 0 ? (
                  <button type="button" onClick={() => onNavigate?.('students')} className="font-bold text-blue-700 hover:underline">Create a student account first</button>
                ) : (
                  <div className="max-h-36 space-y-2 overflow-y-auto">
                    {managedStudents.map(student => (
                      <label key={student.id} className="flex items-center gap-2 text-slate-700">
                        <input
                          type="checkbox"
                          checked={batchStudentIds.includes(student.id)}
                          onChange={event => setBatchStudentIds(current =>
                            event.target.checked
                              ? [...new Set([...current, student.id])]
                              : current.filter(id => id !== student.id)
                          )}
                        />
                        {student.firstName} {student.lastName} · {student.email}
                      </label>
                    ))}
                  </div>
                )}
              </div>
            </div>
            {courses.filter(course => course.instituteId === 'INDEPENDENT' && course.status === 'Active' && course.tutorId === currentUser.id).length === 0 && (
              <p className="mt-3 text-xs text-amber-700">Create your course first in <button type="button" onClick={() => onNavigate?.('courses')} className="font-bold underline">My Courses</button>.</p>
            )}
            <button type="submit" disabled={managedStudents.length === 0} className="mt-4 rounded-xl bg-blue-600 px-4 py-2 text-xs font-bold text-white disabled:cursor-not-allowed disabled:opacity-50">Create batch and assign students</button>
          </form>
          <div className="rounded-3xl border border-slate-200 bg-white p-6">
            <h2 className="mb-3 text-lg font-black text-slate-900">My Batches ({tutorBatches.length})</h2>
            {tutorBatches.length === 0 ? (
              <p className="text-xs text-slate-500">You have not created a batch yet.</p>
            ) : tutorBatches.map(batch => (
              <div key={batch.id} className="mb-2 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-slate-50 p-4 text-xs">
                <div>
                  <div className="font-bold text-slate-900">{batch.name}</div>
                  <div className="text-slate-500">{batch.assignedCourse} · {batch.academicYear || 'No academic year set'}</div>
                </div>
                <span className="rounded-full bg-blue-100 px-3 py-1 font-bold text-blue-700">{batch.studentCount} students</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ASSIGNMENTS (GitHub + AI Advisory Grading + Final Tutor Authority) */}
      {currentTab === 'assignments' && (
        <div className="space-y-4">
          <AssignmentComposer
            courses={tutorCourses}
            batches={tutorBatches}
            onCreate={createAssignment}
            onCreated={assignment => notify(`Assignment published for ${assignment.batch}.`)}
          />

          {assignments.length === 0 && <p className="rounded-2xl bg-slate-50 p-4 text-xs text-slate-500">No assignments are assigned to your active institute and batches yet.</p>}
          {assignments.map(asg => (
            <div key={asg.id} className="p-6 rounded-3xl bg-white border border-slate-200 space-y-4 text-xs">
              <div className="flex justify-between items-center">
                <div>
                  <div className="font-black text-base text-slate-900">{asg.title}</div>
                  <div className="text-slate-500">{asg.courseName} · {asg.batch || 'All batches'} · Max {asg.maxMarks} Pts · Due: {asg.dueDate}</div>
                  <div className="mt-1 text-slate-500">{asg.topic} · Preferred: {(asg.submissionType || 'GITHUB_REPO').replace(/_/g, ' ')}</div>
                  {asg.attachmentUrl && (
                    <div className="mt-2">
                      <AssignmentFileLink fileUrl={asg.attachmentUrl} fileName={asg.attachmentName} label="Download assignment brief" />
                    </div>
                  )}
                </div>
                <span className="font-bold text-blue-700">{asg.submissions.length} Submissions</span>
              </div>

              {asg.submissions.length === 0 && <p className="rounded-xl bg-slate-50 p-3 text-slate-500">No student submissions yet.</p>}
              {asg.submissions.map(sub => (
                <div key={sub.id} className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                  <div className="flex justify-between items-center flex-wrap gap-2">
                    <div className="font-bold text-slate-900">{sub.studentName} · {sub.fileName}</div>
                    <span className="px-2.5 py-0.5 rounded-full bg-blue-100 text-blue-700 font-bold text-[10px]">{sub.status}</span>
                  </div>
                  {sub.fileUrl && (
                    <AssignmentFileLink fileUrl={sub.fileUrl} fileName={sub.fileName} label="Download student document" />
                  )}

                  {sub.githubInspection && (
                    <div className="p-3 rounded-xl bg-white border border-slate-200 space-y-1">
                      <div className="font-bold text-slate-800 flex items-center gap-1.5">
                        <GitBranch className="w-3.5 h-3.5 text-blue-600" />
                        GitHub Repo: {sub.githubInspection.owner}/{sub.githubInspection.repoName} ({sub.githubInspection.branch})
                      </div>
                      <div className="text-slate-600">{sub.githubInspection.readmeSummary}</div>
                    </div>
                  )}

                  {sub.aiEvaluation && (
                    <div className="p-3 rounded-xl bg-indigo-50 border border-indigo-200 space-y-1">
                      <div className="font-bold text-indigo-900 flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
                        AI Advisory Score: {sub.aiEvaluation.advisoryScore}/100 (Advisory Only)
                      </div>
                      <div className="text-indigo-800">{sub.aiEvaluation.logicAnalysis} · {sub.aiEvaluation.suggestions[0]}</div>
                    </div>
                  )}

                  <div className="flex flex-wrap gap-2 items-center">
                    <input
                      type="number"
                      placeholder={`Marks / ${asg.maxMarks}`}
                      value={gradingMarks[sub.id] ?? sub.marks ?? ''}
                      onChange={e => setGradingMarks(prev => ({ ...prev, [sub.id]: Number(e.target.value) }))}
                      className="w-28 px-3 py-2 rounded-xl bg-white border border-slate-200"
                    />
                    <input
                      placeholder="Tutor feedback remarks..."
                      value={gradingRemarks[sub.id] ?? sub.remarks ?? ''}
                      onChange={e => setGradingRemarks(prev => ({ ...prev, [sub.id]: e.target.value }))}
                      className="flex-1 min-w-[200px] px-3 py-2 rounded-xl bg-white border border-slate-200"
                    />
                    <button
                      onClick={() => {
                        gradeAssignment(asg.id, sub.id, gradingMarks[sub.id] ?? asg.maxMarks, gradingRemarks[sub.id] || 'Good work!', 'Graded');
                        notify(`Final grade saved for ${sub.studentName}`);
                      }}
                      className="px-3.5 py-2 rounded-xl bg-emerald-600 text-white font-bold cursor-pointer"
                    >
                      Award Marks
                    </button>
                    <button
                      onClick={() => {
                        gradeAssignment(asg.id, sub.id, 0, gradingRemarks[sub.id] || 'Please address missing test cases and resubmit.', 'Resubmission Requested');
                        notify(`Resubmission requested from ${sub.studentName}`);
                      }}
                      className="px-3.5 py-2 rounded-xl bg-amber-500 text-white font-bold cursor-pointer"
                    >
                      Request Resubmission
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ))}
        </div>
      )}

      {/* EXAMINATIONS */}
      {(currentTab === 'tests' || currentTab === 'mock-tests') && (
        <div className="space-y-4">
          <ExamComposer
            courses={tutorCourses}
            batches={tutorBatches}
            questions={questionBank}
            category={currentTab === 'mock-tests' ? 'Mock Test' : 'Exam'}
            onCreate={createTest}
            onCreated={test => notify(`${test.category === 'Mock Test' ? 'Mock test' : 'Examination'} scheduled for ${test.batch}.`)}
          />
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {tests.filter(test => (test.category || 'Exam') === (currentTab === 'mock-tests' ? 'Mock Test' : 'Exam')).map(test => (
              <article key={test.id} className="rounded-3xl border border-slate-200 bg-white p-5 text-xs shadow-xs">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-black text-slate-900">{test.testName}</h3>
                    <p className="mt-1 text-slate-500">{test.courseName} · {test.batch || 'All batches'}</p>
                  </div>
                  <span className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${test.publishedResults ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}`}>
                    {test.publishedResults ? 'Released' : 'Private'}
                  </span>
                </div>
                <div className="mt-3 grid grid-cols-3 gap-2 rounded-xl bg-slate-50 p-3 text-center">
                  <div><strong className="block text-sm">{test.questions.length}</strong><span className="text-slate-500">Questions</span></div>
                  <div><strong className="block text-sm">{test.durationMinutes}m</strong><span className="text-slate-500">Duration</span></div>
                  <div><strong className="block text-sm">{test.maximumMarks}</strong><span className="text-slate-500">Max marks</span></div>
                </div>
                <p className="mt-2 text-slate-500">Available {test.startDate} through {test.endDate} · {testResults.filter(result => result.testId === test.id).length} attempt(s)</p>
              </article>
            ))}
          </div>
        </div>
      )}

      {/* QUESTION BANK */}
      {currentTab === 'question-bank' && (
        <QuestionBankManager
          courses={tutorCourses}
          questions={questionBank}
          onAdd={addQuestionToBank}
          onDelete={deleteQuestionFromBank}
        />
      )}

      {/* RESULTS */}
      {currentTab === 'results' && (
        <div className="rounded-3xl border border-slate-200 bg-white p-6 space-y-4 text-xs">
          <h2 className="text-lg font-black text-slate-900">Publish Results & Performance</h2>
          {tests.map(test => {
            const attempts = testResults.filter(result => result.testId === test.id);
            return (
              <div key={test.id} className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <div className="font-bold text-slate-900">{test.testName}</div>
                    <div className="mt-1 text-slate-500">{test.courseName} · {test.batch || 'All batches'} · {attempts.length} attempt(s)</div>
                    <div className="mt-1 text-slate-500">{test.publishedResults ? 'Results released' : 'Results private'}</div>
                  </div>
                  {!test.publishedResults && (
                    <button
                      disabled={attempts.length === 0}
                      onClick={() => {
                        try {
                          publishTestResults(test.id);
                          notify('Results published');
                        } catch (error) {
                          notify(error instanceof Error ? error.message : 'Results could not be published.', 'error');
                        }
                      }}
                      className="rounded-xl bg-emerald-600 px-3.5 py-2 font-bold text-white disabled:cursor-not-allowed disabled:opacity-50"
                    >{attempts.length ? 'Publish Results' : 'Awaiting Attempts'}</button>
                  )}
                </div>
                {attempts.map(result => (
                  <div key={result.id} className="mt-2 flex justify-between gap-2 rounded-xl bg-white p-3">
                    <span className="font-semibold text-slate-700">{result.studentName}</span>
                    <strong className="text-emerald-700">{result.score}/{result.maximumMarks} ({result.percentage}%) · {result.status}</strong>
                  </div>
                ))}
              </div>
            );
          })}
          {testResults.length > 0 && <p className="text-[11px] text-slate-500">Students see marks and answer explanations only after results are published.</p>}
        </div>
      )}

      {/* MATERIALS */}
      {currentTab === 'materials' && (
        <StudyMaterialManager
          courses={tutorCourses}
          batches={tutorBatches}
          materials={materials}
          onPublish={uploadMaterial}
        />
      )}

      {currentTab === 'jobs' && (
        <JobPostingManager
          jobs={tutorJobOpenings}
          applications={tutorJobApplications}
          onCreate={createJobOpening}
          onToggleStatus={toggleJobStatus}
          onNotice={notify}
        />
      )}

      {/* PROFILE */}
      {currentTab === 'profile' && <ProfileView />}
    </div>
  );
}
