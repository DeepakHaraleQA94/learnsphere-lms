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
import {
  Building2,
  GraduationCap,
  Users,
  BookOpen,
  Plus,
  Briefcase,
  Upload,
  UserPlus,
  Trash2,
  X,
  ExternalLink
} from 'lucide-react';

interface InstituteAdminDashboardProps {
  currentTab?: string;
  onNavigate?: (tabId: string) => void;
}

interface PendingMemberRemoval {
  userIds: string[];
  role: 'STUDENT' | 'TUTOR';
  names: string[];
}

export default function InstituteAdminDashboard({ currentTab = 'dashboard', onNavigate }: InstituteAdminDashboardProps) {
  const {
    currentUser,
    institutes,
    currentInstitute,
    users,
    batches,
    courses,
    classes,
    materials,
    assignments,
    questionBank,
    tests,
    testResults,
    jobOpenings,
    jobApplications,
    registerStudent,
    registerTutor,
    inviteUserToInstitute,
    bulkImportStudents,
    addBatch,
    addCourse,
    scheduleClass,
    updateClassStatus,
    publishClassRecording,
    uploadMaterial,
    assignStudentToBatch,
    createAssignment,
    createTest,
    publishTestResults,
    addQuestionToBank,
    deleteQuestionFromBank,
    createJobOpening,
    toggleJobStatus,
    toggleUserStatus,
    resetUserPassword,
    removeUsersFromInstitute
  } = useLMS();
  const memberInstituteCode = currentUser.role === 'INSTITUTE_ADMIN' && currentUser.instituteId
    ? currentUser.instituteId
    : currentInstitute.code;
  const memberInstitute = institutes.find(institute => institute.code === memberInstituteCode) ||
    (currentInstitute.code === memberInstituteCode ? currentInstitute : undefined);
  const memberInstituteLabel = memberInstitute
    ? `${memberInstitute.name} (${memberInstitute.code})`
    : memberInstituteCode || 'No institute selected';

  const [notice, setNotice] = useState<string | null>(null);
  const [noticeType, setNoticeType] = useState<'success' | 'error'>('success');
  const notify = (msg: string) => {
    setNoticeType('success');
    setNotice(msg);
    setTimeout(() => setNotice(null), 4500);
  };
  const resetMemberPassword = async (member: { id: string; firstName: string; lastName: string }) => {
    setResettingUserId(member.id);
    try {
      const credentials = await resetUserPassword(member.id);
      setResetCredentials({
        name: `${member.firstName} ${member.lastName}`.trim(),
        email: credentials.email,
        username: credentials.username,
        password: credentials.temporaryPassword
      });
    } catch (error) {
      notifyError(error instanceof Error ? error.message : 'Password reset failed.');
    } finally {
      setResettingUserId(null);
    }
  };
  const notifyError = (msg: string) => {
    setNoticeType('error');
    setNotice(msg);
    setTimeout(() => setNotice(null), 4500);
  };

  // Invite existing user state
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState<'STUDENT' | 'TUTOR'>('TUTOR');
  const [inviteBatch, setInviteBatch] = useState('');

  // Bulk CSV student import state
  const [csvText, setCsvText] = useState('');
  const [showBulkModal, setShowBulkModal] = useState(false);
  const [isBulkImporting, setIsBulkImporting] = useState(false);
  const [bulkCreatedCredentials, setBulkCreatedCredentials] = useState<{ name: string; email: string; username: string; password: string }[]>([]);
  const [bulkImportErrors, setBulkImportErrors] = useState<string[]>([]);

  // Quick Add Student
  const [showAddStudent, setShowAddStudent] = useState(false);
  const [sFirst, setSFirst] = useState('');
  const [sLast, setSLast] = useState('');
  const [sEmail, setSEmail] = useState('');
  const [sUsername, setSUsername] = useState('');
  const [sPassword, setSPassword] = useState('');
  const [studentFormError, setStudentFormError] = useState<string | null>(null);
  const [createdStudentCredentials, setCreatedStudentCredentials] = useState<{ name: string; email: string; username: string; password: string } | null>(null);
  const [isRegisteringStudent, setIsRegisteringStudent] = useState(false);
  const [placementStudent, setPlacementStudent] = useState<string | null>(null);
  const [placementBatch, setPlacementBatch] = useState('');
  const [managingBatchId, setManagingBatchId] = useState<string | null>(null);

  // Quick Add Tutor
  const [showAddTutor, setShowAddTutor] = useState(false);
  const [tFirst, setTFirst] = useState('');
  const [tLast, setTLast] = useState('');
  const [tEmail, setTEmail] = useState('');
  const [tPassword, setTPassword] = useState('');
  const [tSpec, setTSpec] = useState('Spring Boot & Microservices');
  const [tutorFormError, setTutorFormError] = useState<string | null>(null);
  const [createdTutorCredentials, setCreatedTutorCredentials] = useState<{ name: string; email: string; username: string; password: string } | null>(null);
  const [isRegisteringTutor, setIsRegisteringTutor] = useState(false);
  const [selectedStudentsByInstitute, setSelectedStudentsByInstitute] = useState<Record<string, string[]>>({});
  const [selectedTutorsByInstitute, setSelectedTutorsByInstitute] = useState<Record<string, string[]>>({});
  const [pendingMemberRemoval, setPendingMemberRemoval] = useState<PendingMemberRemoval | null>(null);
  const [resetCredentials, setResetCredentials] = useState<{ name: string; email: string; username: string; password: string } | null>(null);
  const [resettingUserId, setResettingUserId] = useState<string | null>(null);

  // Batch form
  const [batchName, setBatchName] = useState('');
  const [batchCourse, setBatchCourse] = useState('');
  const [batchTutor, setBatchTutor] = useState('');
  const [batchStudentIds, setBatchStudentIds] = useState<string[]>([]);

  // Course / Class / Assignment / Exam forms
  const [cName, setCName] = useState('');
  const [cCode, setCCode] = useState('');
  const [clsTopic, setClsTopic] = useState('');
  const [clsCourseId, setClsCourseId] = useState('');
  const [clsBatch, setClsBatch] = useState('');
  const [clsTutorId, setClsTutorId] = useState('');
  const [clsProvider, setClsProvider] = useState<'Google Meet' | 'Zoom' | 'Microsoft Teams' | 'Custom URL' | 'LearnSphere Live'>('Google Meet');
  const [clsDate, setClsDate] = useState(new Date().toISOString().slice(0, 10));
  const [clsTime, setClsTime] = useState('11:00');
  const [clsEndTime, setClsEndTime] = useState('12:00');
  const [clsMeetingLink, setClsMeetingLink] = useState('');

  // Institute-scoped records
  const instStudents = users.filter(
    u =>
      u.role === 'STUDENT' &&
      (u.instituteId === memberInstituteCode || (u.memberships || []).some(m => m.instituteId === memberInstituteCode))
  );
  const instTutors = users.filter(
    u =>
      u.role === 'TUTOR' &&
      (u.instituteId === memberInstituteCode || (u.memberships || []).some(m => m.instituteId === memberInstituteCode))
  );
  const selectedStudentIds = (selectedStudentsByInstitute[memberInstituteCode] || []).filter(id =>
    instStudents.some(student => student.id === id)
  );
  const selectedTutorIds = (selectedTutorsByInstitute[memberInstituteCode] || []).filter(id =>
    instTutors.some(tutor => tutor.id === id)
  );
  const instPlacements = jobApplications.filter(a => a.instituteId === memberInstituteCode);
  const instituteJobOpenings = jobOpenings.filter(job => job.instituteId === memberInstituteCode);
  const getStudentMembership = (student: (typeof instStudents)[number]) =>
    student.memberships?.find(membership =>
      membership.instituteId === memberInstituteCode &&
      membership.roleInInstitute === 'STUDENT' &&
      membership.status === 'Active'
    );
  const getStudentBatch = (student: (typeof instStudents)[number]) =>
    getStudentMembership(student)?.batch || (student.instituteId === memberInstituteCode ? student.batch : undefined) || '';
  const isActiveInstituteStudent = (student: (typeof instStudents)[number]) => {
    const hasInstituteMembership = student.memberships?.some(membership =>
      membership.instituteId === memberInstituteCode && membership.roleInInstitute === 'STUDENT'
    );
    return student.status === 'Active' && (
      hasInstituteMembership
        ? !!getStudentMembership(student)
        : student.instituteId === memberInstituteCode
    );
  };
  const instituteBatches = batches.filter(batch => batch.instituteId === memberInstituteCode);
  const placementBatches = instituteBatches.filter(batch => batch.status === 'Active');
  const invitationBatches = placementBatches;
  const instituteClasses = classes.filter(liveClass => liveClass.instituteId === memberInstituteCode);
  const availableBatchStudents = instStudents.filter(isActiveInstituteStudent);
  const availableBatchTutors = instTutors.filter(tutor => tutor.status === 'Active');
  const assignmentBatches = instituteBatches.filter(batch =>
    batch.status === 'Active' &&
    availableBatchStudents.some(student => getStudentBatch(student) === batch.name)
  );
  const selectedBatchStudentIds = batchStudentIds.filter(id => availableBatchStudents.some(student => student.id === id));
  const selectedBatchStudents = availableBatchStudents.filter(student => selectedBatchStudentIds.includes(student.id));
  const selectedBatchStudentMoves = selectedBatchStudents.filter(student => !!getStudentBatch(student));
  const unassignedBatchStudents = availableBatchStudents.filter(student => !getStudentBatch(student));
  const instituteCourses = courses.filter(course => course.instituteId === memberInstituteCode);
  const selectedClassCourse = instituteCourses.find(course => course.id === clsCourseId);
  const classBatches = instituteBatches.filter(batch =>
    batch.status === 'Active' &&
    instStudents.some(student => isActiveInstituteStudent(student) && getStudentBatch(student) === batch.name) &&
    (!selectedClassCourse || !batch.assignedCourse ||
      batch.assignedCourse === selectedClassCourse.name || batch.assignedCourse === selectedClassCourse.id)
  );

  const requestMemberRemoval = (userIds: string[], role: 'STUDENT' | 'TUTOR') => {
    if (userIds.length === 0) return;
    const requestedIds = new Set(userIds);
    const members = role === 'STUDENT' ? instStudents : instTutors;
    const selectedMembers = members.filter(member => requestedIds.has(member.id));
    if (selectedMembers.length === 0) {
      notifyError(`No matching ${role.toLowerCase()} memberships were found.`);
      return;
    }

    setPendingMemberRemoval({
      userIds: selectedMembers.map(member => member.id),
      role,
      names: selectedMembers.map(member => `${member.firstName} ${member.lastName}`)
    });
  };

  const confirmMemberRemoval = () => {
    if (!pendingMemberRemoval) return;
    const { userIds, role } = pendingMemberRemoval;
    const memberType = role === 'STUDENT' ? 'student' : 'tutor';
    const result = removeUsersFromInstitute(userIds, memberInstituteCode, role);
    if (result.removed === 0) {
      setPendingMemberRemoval(null);
      notifyError(result.message);
      return;
    }
    if (role === 'STUDENT') {
      setSelectedStudentsByInstitute(prev => ({ ...prev, [memberInstituteCode]: [] }));
    } else {
      setSelectedTutorsByInstitute(prev => ({ ...prev, [memberInstituteCode]: [] }));
    }
    setPendingMemberRemoval(null);
    notify(`Removed ${result.removed} ${memberType}${result.removed === 1 ? '' : 's'} from this institute. Their accounts remain active.`);
  };

  const openStudentPlacement = (student: (typeof instStudents)[number]) => {
    setPlacementStudent(student.id);
    setPlacementBatch(getStudentBatch(student));
  };

  const saveStudentPlacement = async () => {
    if (!placementStudent) return;
    const result = await assignStudentToBatch(
      placementStudent,
      memberInstituteCode,
      placementBatch
    );
    if (!result.success) {
      notifyError(result.message);
      return;
    }
    setPlacementStudent(null);
    notify(result.message);
  };

  const handleInviteExisting = (e: React.FormEvent) => {
    e.preventDefault();
    const res = inviteUserToInstitute({
      email: inviteEmail,
      instituteCode: memberInstituteCode,
      roleInInstitute: inviteRole,
      batch: inviteRole === 'STUDENT' ? inviteBatch : undefined
    });
    notify(res.message);
    if (res.success) {
      setInviteEmail('');
      setInviteBatch('');
    }
  };

  const handleBulkImport = async () => {
    const lines = csvText.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
    const rows = lines.map(line => {
      const [firstName, lastName, email, mobile] = line.split(',').map(c => c?.trim() || '');
      return { firstName, lastName, email, mobile };
    });
    setIsBulkImporting(true);
    try {
      const res = await bulkImportStudents(rows, memberInstituteCode);
      setShowBulkModal(false);
      setCsvText('');
      setBulkCreatedCredentials(res.credentials);
      setBulkImportErrors(res.errors);
      setNoticeType(res.errors.length ? 'error' : 'success');
      setNotice(`Bulk import complete: ${res.added} accounts created, ${res.skipped} duplicate/existing rows skipped, ${res.errors.length} failed.`);
    } catch (error) {
      notifyError(error instanceof Error ? error.message : 'Bulk student import failed.');
    } finally {
      setIsBulkImporting(false);
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {notice && (
        <div className={`rounded-xl border px-4 py-2 text-xs font-bold ${noticeType === 'error' ? 'bg-rose-50 border-rose-200 text-rose-800' : 'bg-emerald-50 border-emerald-200 text-emerald-800'}`}>
          {notice}
        </div>
      )}
      {currentTab === 'dashboard' ? (
        <DashboardHero
          eyebrow={`Institute operations · ${memberInstituteCode}`}
          title={memberInstitute?.name || currentInstitute.name}
          description="A clear view of your institute's people, courses, classes, assessments, and placement activity."
          icon={Building2}
          tone="rose"
          aside={
            <div className="space-y-3">
              <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-white/60">Institute workspace</p>
              <div>
                <p className="text-2xl font-black text-white">{memberInstituteCode}</p>
                <p className="mt-1 text-xs text-white/70">{memberInstitute?.city || currentInstitute.city}, {memberInstitute?.state || currentInstitute.state}</p>
              </div>
              <div className="flex items-center justify-between border-t border-white/10 pt-3">
                <span className="text-xs text-white/70">Account status</span>
                <span className="rounded-full bg-white/10 px-2.5 py-1 text-[10px] font-extrabold uppercase text-white">{memberInstitute?.status || currentInstitute.status}</span>
              </div>
            </div>
          }
        />
      ) : (
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <span className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-widest text-amber-800">
              Institute Operations · {memberInstituteCode}
            </span>
            <h1 className="mt-2 text-2xl font-black text-slate-900">{memberInstitute?.name || currentInstitute.name}</h1>
            <p className="text-xs text-slate-500">Manage people, learning, and placements within this institute.</p>
          </div>
        </div>
      )}

      {/* DASHBOARD */}
      {currentTab === 'dashboard' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {[
              { label: 'Institute Students', value: instStudents.length, hint: 'Manage enrollment and batches', icon: GraduationCap, tab: 'students', tone: 'emerald' as const },
              { label: 'Faculty Tutors', value: instTutors.length, hint: 'Manage institute teaching staff', icon: Users, tab: 'tutors', tone: 'blue' as const },
              { label: 'Active Courses', value: courses.length, hint: 'Review your course catalog', icon: BookOpen, tab: 'courses', tone: 'amber' as const },
              { label: 'Placement Applications', value: instPlacements.length, hint: 'Review candidate progress', icon: Briefcase, tab: 'placements', tone: 'violet' as const }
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

          {/* Invite Existing IntelSkill User Card (PRD Rule #6) */}
          <form onSubmit={handleInviteExisting} className="space-y-4 rounded-3xl border border-slate-200 bg-white p-5 text-xs shadow-sm">
            <div className="flex items-start gap-3">
              <span className="rounded-2xl bg-blue-50 p-3 text-blue-700"><UserPlus className="h-5 w-5" /></span>
              <div>
                <div className="font-black text-slate-900">Invite an existing IntelSkill user</div>
                <p className="mt-1 text-slate-500">Link their current account to this institute instead of creating a duplicate.</p>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
              <input
                type="email"
                required
                placeholder="Existing user email (e.g., ananya.tutor@intelskill.com)"
                value={inviteEmail}
                onChange={e => setInviteEmail(e.target.value)}
                className="sm:col-span-2 px-3 py-2 rounded-xl bg-white border border-slate-200"
              />
              <select value={inviteRole} onChange={e => setInviteRole(e.target.value as 'STUDENT' | 'TUTOR')} className="px-3 py-2 rounded-xl bg-white border border-slate-200 font-bold">
                <option value="TUTOR">Invite as Tutor</option>
                <option value="STUDENT">Invite as Student</option>
              </select>
              <button type="submit" className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold cursor-pointer">
                Send Invitation
              </button>
              {inviteRole === 'STUDENT' && (
                <select value={inviteBatch} onChange={e => setInviteBatch(e.target.value)} className="sm:col-span-2 px-3 py-2 rounded-xl bg-white border border-slate-200">
                  <option value="">Choose a batch (optional)</option>
                  {invitationBatches.map(batch => <option key={batch.id} value={batch.name}>{batch.name}</option>)}
                </select>
              )}
            </div>
          </form>
        </div>
      )}

      {/* STUDENTS */}
      {currentTab === 'students' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-black text-slate-900">Institute Students ({instStudents.length})</h2>
            <div className="flex gap-2">
              <button onClick={() => setShowBulkModal(true)} className="px-3.5 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer">
                <Upload className="w-3.5 h-3.5" /> Bulk CSV / Excel Upload
              </button>
              <button onClick={() => setShowAddStudent(true)} className="px-3.5 py-2 rounded-xl bg-amber-600 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer">
                <Plus className="w-3.5 h-3.5" /> Register Student
              </button>
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <label className="flex items-center gap-2 text-xs font-bold text-slate-600">
              <input
                type="checkbox"
                checked={instStudents.length > 0 && selectedStudentIds.length === instStudents.length}
                onChange={e => {
                  const checked = e.target.checked;
                  setSelectedStudentsByInstitute(prev => ({
                    ...prev,
                    [memberInstituteCode]: checked ? instStudents.map(student => student.id) : []
                  }));
                }}
                className="h-4 w-4 rounded border-slate-300 text-amber-600 focus:ring-amber-500"
              />
              Select all students
            </label>
            {selectedStudentIds.length > 0 && (
              <button
                onClick={() => requestMemberRemoval(selectedStudentIds, 'STUDENT')}
                className="px-3.5 py-2 rounded-xl bg-rose-600 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" /> Delete selected ({selectedStudentIds.length})
              </button>
            )}
          </div>

          <div className="rounded-3xl border border-slate-200 bg-white p-5 space-y-2.5 text-xs">
            {instStudents.map(s => {
              const batchName = getStudentBatch(s);
              return (
              <div key={s.id} className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-start gap-3">
                  <input
                    type="checkbox"
                    aria-label={`Select ${s.firstName} ${s.lastName}`}
                    checked={selectedStudentIds.includes(s.id)}
                    onChange={e => {
                      const checked = e.target.checked;
                      setSelectedStudentsByInstitute(prev => {
                        const selected = prev[memberInstituteCode] || [];
                        const next = checked
                          ? [...new Set([...selected, s.id])]
                          : selected.filter(id => id !== s.id);
                        return { ...prev, [memberInstituteCode]: next };
                      });
                    }}
                    className="mt-1 h-4 w-4 rounded border-slate-300 text-amber-600 focus:ring-amber-500"
                  />
                  <div>
                    <div className="font-bold text-slate-900">{s.firstName} {s.lastName} <span className="text-slate-400 font-mono">({batchName || 'Unassigned'})</span></div>
                    <div className="text-slate-500">{s.email} · {s.courseEnrolled}</div>
                  </div>
                </div>
                <div className="flex items-center gap-2 self-end sm:self-auto">
                  <button
                    onClick={() => void resetMemberPassword(s)}
                    disabled={resettingUserId === s.id}
                    className="px-3 py-1 rounded-xl bg-amber-50 text-amber-800 border border-amber-200 font-bold cursor-pointer disabled:opacity-60"
                  >
                    {resettingUserId === s.id ? 'Resetting...' : 'Reset password'}
                  </button>
                  <button
                    onClick={() => openStudentPlacement(s)}
                    className="px-3 py-1 rounded-xl bg-blue-50 text-blue-700 border border-blue-200 font-bold cursor-pointer"
                  >
                    Assign to Batch
                  </button>
                  <button
                    onClick={() => toggleUserStatus(s.id, s.status === 'Active' ? 'Inactive' : 'Active')}
                    className={`px-3 py-1 rounded-xl font-bold cursor-pointer ${s.status === 'Active' ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'}`}
                  >
                    {s.status}
                  </button>
                  <button
                    onClick={() => requestMemberRemoval([s.id], 'STUDENT')}
                    aria-label={`Delete ${s.firstName} ${s.lastName} membership from institute`}
                    className="px-3 py-1 rounded-xl bg-rose-50 text-rose-700 border border-rose-200 font-bold cursor-pointer"
                  >
                    Delete
                  </button>
                </div>
              </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TUTORS */}
      {currentTab === 'tutors' && (
        <div className="space-y-4">
          <div className="flex flex-wrap justify-between items-center gap-3">
            <h2 className="text-lg font-black text-slate-900">Institute Tutors ({instTutors.length})</h2>
            <div className="flex flex-wrap items-center gap-2">
              <label className="flex items-center gap-2 text-xs font-bold text-slate-600">
                <input
                  type="checkbox"
                  checked={instTutors.length > 0 && selectedTutorIds.length === instTutors.length}
                  onChange={e => {
                    const checked = e.target.checked;
                    setSelectedTutorsByInstitute(prev => ({
                      ...prev,
                      [memberInstituteCode]: checked ? instTutors.map(tutor => tutor.id) : []
                    }));
                  }}
                  className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                />
                Select all tutors
              </label>
              {selectedTutorIds.length > 0 && (
                <button
                  onClick={() => requestMemberRemoval(selectedTutorIds, 'TUTOR')}
                  className="px-3.5 py-2 rounded-xl bg-rose-600 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Delete selected ({selectedTutorIds.length})
                </button>
              )}
              <button onClick={() => setShowAddTutor(true)} className="px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer">
                <Plus className="w-3.5 h-3.5" /> Register Tutor
              </button>
              <button onClick={() => onNavigate?.('batches')} className="px-4 py-2 rounded-xl bg-amber-50 text-amber-800 border border-amber-200 text-xs font-bold cursor-pointer">
                Create a batch
              </button>
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {instTutors.map(t => (
              <div key={t.id} className="p-5 rounded-3xl bg-white border border-slate-200 text-xs space-y-1.5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="font-black text-sm text-slate-900">{t.firstName} {t.lastName}</div>
                    <div className="text-slate-600">{t.email} · {t.specialization} · {t.experience}</div>
                  </div>
                  <input
                    type="checkbox"
                    aria-label={`Select ${t.firstName} ${t.lastName}`}
                    checked={selectedTutorIds.includes(t.id)}
                    onChange={e => {
                      const checked = e.target.checked;
                      setSelectedTutorsByInstitute(prev => {
                        const selected = prev[memberInstituteCode] || [];
                        const next = checked
                          ? [...new Set([...selected, t.id])]
                          : selected.filter(id => id !== t.id);
                        return { ...prev, [memberInstituteCode]: next };
                      });
                    }}
                    className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                  />
                </div>
                <div className="flex flex-wrap gap-1 pt-1">
                  {(t.skills || []).map(sk => <span key={sk} className="px-2 py-0.5 rounded bg-blue-50 text-blue-700 font-bold text-[10px]">{sk}</span>)}
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <button
                    onClick={() => void resetMemberPassword(t)}
                    disabled={resettingUserId === t.id}
                    className="px-3 py-1 rounded-xl bg-amber-50 text-amber-800 border border-amber-200 font-bold cursor-pointer disabled:opacity-60"
                  >
                    {resettingUserId === t.id ? 'Resetting...' : 'Reset password'}
                  </button>
                  <button
                    onClick={() => requestMemberRemoval([t.id], 'TUTOR')}
                    aria-label={`Delete ${t.firstName} ${t.lastName} membership from institute`}
                    className="px-3 py-1 rounded-xl bg-rose-50 text-rose-700 border border-rose-200 font-bold cursor-pointer"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* BATCHES */}
      {currentTab === 'batches' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-black text-slate-900">Batch Management</h2>
              <p className="text-xs text-slate-500">Create a batch for {memberInstituteLabel}, then choose its course, tutor, and students.</p>
            </div>
            <button type="button" onClick={() => onNavigate?.('tutors')} className="rounded-xl border border-blue-200 bg-blue-50 px-3.5 py-2 text-xs font-bold text-blue-700">
              Register a tutor
            </button>
          </div>
          {(instituteCourses.filter(course => course.status === 'Active').length === 0 ||
            availableBatchTutors.length === 0 ||
            availableBatchStudents.length === 0) && (
            <div role="status" className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
              <p className="font-bold">Before you can create a batch:</p>
              <ul className="mt-2 list-disc space-y-1 pl-5">
                {instituteCourses.filter(course => course.status === 'Active').length === 0 && (
                  <li>No active courses yet. Add a course from the <button type="button" onClick={() => onNavigate?.('courses')} className="font-bold underline">Courses</button> page.</li>
                )}
                {availableBatchTutors.length === 0 && (
                  <li>No active tutors yet. Register one from the <button type="button" onClick={() => onNavigate?.('tutors')} className="font-bold underline">Tutors</button> page.</li>
                )}
                {availableBatchStudents.length === 0 && (
                  <li>No active students yet. Register or import students from the <button type="button" onClick={() => onNavigate?.('students')} className="font-bold underline">Students</button> page.</li>
                )}
              </ul>
            </div>
          )}
          <form
            onSubmit={async e => {
              e.preventDefault();
              try {
                const result = await addBatch({
                  instituteId: memberInstituteCode,
                  name: batchName,
                  academicYear: '2026-2027',
                  assignedCourse: batchCourse,
                  assignedTutor: batchTutor,
                  status: 'Active'
                }, selectedBatchStudentIds);
                if (!result.success) {
                  notifyError(result.message);
                  return;
                }
                setBatchName('');
                setBatchCourse('');
                setBatchTutor('');
                setBatchStudentIds([]);
                notify(result.message);
              } catch (error) {
                notifyError(error instanceof Error ? error.message : 'The batch could not be created.');
              }
            }}
            className="p-5 rounded-3xl bg-white border border-slate-200 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 text-xs"
          >
            <h3 className="lg:col-span-4 text-sm font-black text-slate-900">Create a new batch · {memberInstituteLabel}</h3>
            <input required placeholder="Batch Name (e.g., 2026-Batch-C)" value={batchName} onChange={e => setBatchName(e.target.value)} className="px-3 py-2 rounded-xl bg-slate-50 border border-slate-200" />
            <select required value={batchCourse} onChange={e => setBatchCourse(e.target.value)} className="px-3 py-2 rounded-xl bg-slate-50 border border-slate-200">
              <option value="">Select course</option>
              {instituteCourses.filter(course => course.status === 'Active').map(course => <option key={course.id} value={course.name}>{course.name}</option>)}
            </select>
            <select required value={batchTutor} onChange={e => setBatchTutor(e.target.value)} className="px-3 py-2 rounded-xl bg-slate-50 border border-slate-200">
              <option value="">Select tutor</option>
              {availableBatchTutors.map(tutor => <option key={tutor.id} value={tutor.id}>{tutor.firstName} {tutor.lastName}</option>)}
            </select>
            <div className="lg:col-span-4 rounded-2xl border border-slate-200 bg-slate-50 p-4">
              <div className="mb-2 flex items-center justify-between gap-3">
                <div>
                  <h3 className="font-bold text-slate-800">Enroll students in this new batch</h3>
                  <p className="text-[11px] text-slate-500">Nothing is selected by default. Choose only the students who should belong to this batch.</p>
                </div>
                {availableBatchStudents.length > 0 && (
                  <div className="flex shrink-0 items-center gap-3">
                    <span className="text-[11px] font-semibold text-slate-500">{selectedBatchStudentIds.length} selected</span>
                    <button
                      type="button"
                      onClick={() => setBatchStudentIds(selectedBatchStudentIds.length ? [] : unassignedBatchStudents.map(student => student.id))}
                      disabled={!selectedBatchStudentIds.length && unassignedBatchStudents.length === 0}
                      className="text-[11px] font-bold text-blue-700"
                    >
                      {selectedBatchStudentIds.length ? 'Clear selection' : `Select unassigned (${unassignedBatchStudents.length})`}
                    </button>
                  </div>
                )}
              </div>
              <p className="mb-3 rounded-xl border border-blue-100 bg-blue-50 p-2.5 text-[11px] leading-relaxed text-blue-900">
                Students already in a batch are marked below. Selecting one will move them from their current batch into this new batch.
              </p>
              {availableBatchStudents.length === 0 ? (
                <p className="rounded-xl bg-white p-3 text-xs text-amber-800">No active institute students yet. Register or import students first, then create the batch.</p>
              ) : (
                <div className="grid max-h-48 grid-cols-1 gap-2 overflow-y-auto sm:grid-cols-2 lg:grid-cols-3">
                  {availableBatchStudents.map(student => {
                    const currentBatch = getStudentBatch(student);
                    return (
                    <label key={student.id} className={`flex cursor-pointer items-start gap-2 rounded-xl border p-2.5 ${selectedBatchStudentIds.includes(student.id) ? 'border-blue-300 bg-blue-50' : 'border-slate-200 bg-white'}`}>
                      <input
                        type="checkbox"
                        checked={selectedBatchStudentIds.includes(student.id)}
                        onChange={e => setBatchStudentIds(prev =>
                          e.target.checked ? [...new Set([...prev, student.id])] : prev.filter(id => id !== student.id)
                        )}
                        aria-label={`Enroll ${student.firstName} ${student.lastName}${currentBatch ? `, currently in ${currentBatch}; will move to the new batch` : ', currently unassigned'}`}
                        className="mt-0.5 h-4 w-4 rounded border-slate-300 text-blue-600"
                      />
                      <span className="min-w-0">
                        <span className="block truncate font-bold text-slate-800">{student.firstName} {student.lastName}</span>
                        <span className="block truncate text-[10px] text-slate-500">{student.email}</span>
                        <span className={`mt-1 inline-block rounded-full px-2 py-0.5 text-[10px] font-semibold ${currentBatch ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800'}`}>
                          {currentBatch ? `Currently in ${currentBatch}` : 'Unassigned'}
                        </span>
                      </span>
                    </label>
                    );
                  })}
                </div>
              )}
              {selectedBatchStudentMoves.length > 0 && (
                <p className="mt-3 rounded-xl border border-amber-200 bg-amber-50 p-2.5 text-[11px] font-medium text-amber-900">
                  {selectedBatchStudentMoves.length} selected student{selectedBatchStudentMoves.length === 1 ? '' : 's'} will be moved from their current batch.
                </p>
              )}
            </div>
            <button type="submit" disabled={selectedBatchStudentIds.length === 0 || !batchName.trim() || !batchCourse || !batchTutor} className="lg:col-span-4 rounded-xl bg-amber-600 px-4 py-2 text-xs font-bold text-white disabled:cursor-not-allowed disabled:opacity-50">
              Create batch and assign {selectedBatchStudentIds.length} student{selectedBatchStudentIds.length === 1 ? '' : 's'}
            </button>
          </form>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {instituteBatches.map(b => {
              const tutor = instTutors.find(item => item.id === b.assignedTutor || `${item.firstName} ${item.lastName}` === b.assignedTutor);
              const members = instStudents.filter(student => isActiveInstituteStudent(student) && getStudentBatch(student) === b.name);
              return (
                <div key={b.id} className="p-5 rounded-3xl bg-white border border-slate-200 text-xs space-y-1.5">
                  <div className="font-black text-sm text-slate-900">{b.name}</div>
                  <div className="text-slate-500">{b.academicYear}</div>
                  <div className="text-slate-700 font-semibold">{b.assignedCourse}</div>
                  <div className="text-slate-500">Tutor: {tutor ? `${tutor.firstName} ${tutor.lastName}` : b.assignedTutor} · {members.length} Students</div>
                  <div className="border-t border-slate-100 pt-2 text-slate-600">
                    {members.length ? members.map(student => `${student.firstName} ${student.lastName}`).join(', ') : 'No students assigned yet.'}
                  </div>
                  <button
                    type="button"
                    onClick={() => setManagingBatchId(b.id)}
                    disabled={b.status !== 'Active'}
                    className="mt-2 rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 font-bold text-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {b.status === 'Active' ? 'Manage students' : 'Batch completed'}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* COURSES */}
      {currentTab === 'courses' && (
        <div className="space-y-4">
          <form
            onSubmit={async e => {
              e.preventDefault();
              await addCourse({ name: cName, code: cCode || undefined });
              setCName(''); setCCode('');
              notify('Institute course published.');
            }}
            className="p-5 rounded-3xl bg-white border border-slate-200 flex flex-wrap gap-2.5 text-xs"
          >
            <input required placeholder="New Course Title" value={cName} onChange={e => setCName(e.target.value)} className="flex-1 min-w-[200px] px-3 py-2 rounded-xl bg-slate-50 border border-slate-200" />
            <input placeholder="Code (e.g., CS-401)" value={cCode} onChange={e => setCCode(e.target.value)} className="px-3 py-2 rounded-xl bg-slate-50 border border-slate-200" />
            <button type="submit" className="px-4 py-2 rounded-xl bg-amber-600 text-white font-bold cursor-pointer">Publish Course</button>
          </form>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {courses.map(c => (
              <div key={c.id} className="p-5 rounded-3xl bg-white border border-slate-200 text-xs space-y-1">
                <div className="font-bold text-blue-700 font-mono">{c.code} · {c.category}</div>
                <div className="font-black text-sm text-slate-900">{c.name}</div>
                <div className="text-slate-600">Tutor: {c.tutorName} · Batch: {c.assignedBatch || 'All'}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* LIVE CLASSES */}
      {currentTab === 'classes' && (
        <div className="space-y-4">
          <form
            onSubmit={async e => {
              e.preventDefault();
              const result = await scheduleClass({
                topic: clsTopic,
                courseId: clsCourseId,
                batch: clsBatch,
                tutorId: clsTutorId,
                meetingPlatform: clsProvider,
                date: clsDate,
                time: clsTime,
                endTime: clsEndTime,
                meetingLink: clsMeetingLink
              });
              if (!result.success) {
                notifyError(result.message);
                return;
              }
              setClsTopic('');
              setClsCourseId('');
              setClsBatch('');
              setClsTutorId('');
              setClsMeetingLink('');
              setClsProvider('Google Meet');
              setClsDate(new Date().toISOString().slice(0, 10));
              setClsTime('11:00');
              setClsEndTime('12:00');
              notify(result.message);
            }}
            className="p-5 rounded-3xl bg-white border border-slate-200 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 text-xs"
          >
            <input required placeholder="Session topic" value={clsTopic} onChange={e => setClsTopic(e.target.value)} className="px-3 py-2 rounded-xl bg-slate-50 border border-slate-200" />
            <select required value={clsCourseId} onChange={e => { setClsCourseId(e.target.value); setClsBatch(''); }} className="px-3 py-2 rounded-xl bg-slate-50 border border-slate-200">
              <option value="">Select course</option>
              {instituteCourses.filter(course => course.status === 'Active').map(course => <option key={course.id} value={course.id}>{course.name}</option>)}
            </select>
            <select required value={clsBatch} onChange={e => setClsBatch(e.target.value)} className="px-3 py-2 rounded-xl bg-slate-50 border border-slate-200">
              <option value="">Select batch</option>
              {classBatches.map(batch => <option key={batch.id} value={batch.name}>{batch.name}</option>)}
            </select>
            <select required value={clsTutorId} onChange={e => setClsTutorId(e.target.value)} className="px-3 py-2 rounded-xl bg-slate-50 border border-slate-200">
              <option value="">Select tutor</option>
              {availableBatchTutors.map(tutor => <option key={tutor.id} value={tutor.id}>{tutor.firstName} {tutor.lastName}</option>)}
            </select>
            <select value={clsProvider} onChange={e => setClsProvider(e.target.value as typeof clsProvider)} className="px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 font-bold">
              <option>Google Meet</option><option>Zoom</option><option>Microsoft Teams</option><option>Custom URL</option><option>LearnSphere Live</option>
            </select>
            <input required type="date" value={clsDate} onChange={e => setClsDate(e.target.value)} className="px-3 py-2 rounded-xl bg-slate-50 border border-slate-200" />
            <input required type="time" value={clsTime} onChange={e => setClsTime(e.target.value)} className="px-3 py-2 rounded-xl bg-slate-50 border border-slate-200" />
            <input required type="time" value={clsEndTime} onChange={e => setClsEndTime(e.target.value)} className="px-3 py-2 rounded-xl bg-slate-50 border border-slate-200" aria-label="Session end time" />
            <input required={clsProvider !== 'LearnSphere Live'} disabled={clsProvider === 'LearnSphere Live'} type="url" pattern="https://.*" placeholder={clsProvider === 'LearnSphere Live' ? 'No external link needed' : 'HTTPS meeting URL from provider'} value={clsMeetingLink} onChange={e => setClsMeetingLink(e.target.value)} className="lg:col-span-3 px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 disabled:opacity-50" />
            <p className="lg:col-span-3 text-slate-500">
              {clsProvider === 'LearnSphere Live'
                ? 'A private in-app classroom with audio, video, screen sharing, and instructor-controlled cloud recording.'
                : `Create the meeting in ${clsProvider}, then paste its real HTTPS join link. LearnSphere does not generate provider links.`}
            </p>
            <p className="lg:col-span-3 text-slate-500">
              Scheduling publishes this class to students in the selected course and batch in their Live Classroom Hub and dashboard. It does not send an email.
            </p>
            <button type="submit" className="px-4 py-2 rounded-xl bg-emerald-600 text-white font-bold cursor-pointer">Schedule Session</button>
          </form>
          <div className="space-y-2.5">
            {instituteClasses.map(cls => (
              <div key={cls.id} className="p-4 rounded-2xl bg-white border border-slate-200 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <div className="font-bold text-slate-900">{cls.topic}</div>
                  <div className="text-slate-500">{cls.courseName} · {cls.batch || 'All batches'} · Tutor: {cls.tutorName} · {cls.date} {cls.time}-{cls.endTime} · {cls.meetingPlatform} · Attendance: {cls.attendance?.length || 0}</div>
                </div>
                <div className="flex items-center gap-2">
                  {cls.meetingLink && cls.status !== 'Cancelled' && cls.status !== 'Completed' && (
                    <>
                      <a href={cls.meetingLink} target={cls.meetingPlatform === 'LearnSphere Live' ? undefined : '_blank'} rel="noopener noreferrer" onClick={() => {
                        if (cls.meetingPlatform !== 'LearnSphere Live') void updateClassStatus(cls.id, { status: 'Live' });
                      }} className="px-3 py-1.5 rounded-xl bg-emerald-600 text-white font-bold flex items-center gap-1">
                        <ExternalLink className="w-3 h-3" /> Start / Open
                      </a>
                      {cls.status === 'Live' && <button onClick={async () => {
                        const result = await updateClassStatus(cls.id, { status: 'Completed' });
                        if (result.success) notify('Class marked as completed.');
                        else notifyError(result.message);
                      }} className="px-3 py-1.5 rounded-xl bg-slate-100 text-slate-700 font-bold">End</button>}
                    </>
                  )}
                  {!cls.meetingLink && cls.status !== 'Cancelled' && <span className="text-[10px] font-semibold text-amber-700">Meeting link pending</span>}
                  <span className="px-2.5 py-1 rounded-full bg-blue-50 text-blue-700 font-bold text-[10px]">{cls.status}</span>
                </div>
                {cls.status === 'Completed' && cls.meetingPlatform === 'LearnSphere Live' && (
                  <div className="mt-3 w-full rounded-2xl border border-indigo-200 bg-indigo-50 p-3 text-xs text-indigo-900">
                    Cloud recordings are managed inside the classroom.
                    <a href={`/classroom/${cls.id}`} className="ml-2 font-bold underline">Open classroom / recording</a>
                  </div>
                )}
                {cls.status === 'Completed' && cls.meetingPlatform !== 'LearnSphere Live' && (
                  <div className="mt-3 w-full">
                    <ClassRecordingManager
                      key={`${cls.id}:${cls.recordingUrl || ''}`}
                      liveClass={cls}
                      onSave={publishClassRecording}
                      onNotice={(message, type) => type === 'error' ? notifyError(message) : notify(message)}
                    />
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {currentTab === 'materials' && (
        <StudyMaterialManager
          courses={instituteCourses}
          batches={instituteBatches}
          materials={materials}
          onPublish={uploadMaterial}
        />
      )}

      {/* ASSIGNMENTS */}
      {currentTab === 'assignments' && (
        <div className="space-y-4">
          <AssignmentComposer
            courses={instituteCourses.filter(course => course.status === 'Active')}
            batches={assignmentBatches}
            onCreate={createAssignment}
            onCreated={assignment => notify(`Assignment created for ${assignment.batch}.`)}
          />
          <div className="space-y-2.5">
            {assignments.length === 0 && <p className="rounded-2xl bg-slate-50 p-4 text-xs text-slate-500">No assignments have been created for this institute yet.</p>}
            {assignments.map(a => (
              <div key={a.id} className="p-4 rounded-2xl bg-white border border-slate-200 text-xs flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <div className="font-bold text-slate-900">{a.title}</div>
                  <div className="mt-1 text-slate-500">{a.courseName} · {a.batch || 'All batches'} · Due: {a.dueDate} · Tutor: {a.tutorName || 'Unassigned'}</div>
                  <div className="mt-1 text-slate-500">{a.topic} · Max {a.maxMarks} marks · Preferred: {(a.submissionType || 'GITHUB_REPO').replace(/_/g, ' ')}</div>
                  {a.attachmentUrl && (
                    <div className="mt-2">
                      <AssignmentFileLink fileUrl={a.attachmentUrl} fileName={a.attachmentName} label="Download assignment brief" />
                    </div>
                  )}
                </div>
                <span className="font-bold text-blue-700">{a.submissions.length} Submissions</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* EXAMS & MOCK TESTS */}
      {(currentTab === 'tests' || currentTab === 'mock-tests') && (
        <div className="space-y-4">
          <ExamComposer
            courses={instituteCourses}
            batches={assignmentBatches}
            questions={questionBank}
            category={currentTab === 'mock-tests' ? 'Mock Test' : 'Exam'}
            onCreate={createTest}
            onCreated={test => notify(`${test.category === 'Mock Test' ? 'Mock test' : 'Examination'} scheduled for ${test.batch}.`)}
          />
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {tests.filter(test => (test.category || 'Exam') === (currentTab === 'mock-tests' ? 'Mock Test' : 'Exam')).map(test => (
              <article key={test.id} className="space-y-3 rounded-3xl border border-slate-200 bg-white p-5 text-xs shadow-xs">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <span className="rounded-full bg-blue-50 px-2.5 py-1 text-[10px] font-bold text-blue-700">{test.category || 'Exam'}</span>
                    <h3 className="mt-2 text-sm font-black text-slate-900">{test.testName}</h3>
                    <p className="mt-1 text-slate-500">{test.courseName} · {test.batch || 'All batches'}</p>
                  </div>
                  <span className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${test.publishedResults ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}`}>
                    {test.publishedResults ? 'Results released' : 'Results private'}
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-2 rounded-xl bg-slate-50 p-3 text-center">
                  <div><strong className="block text-sm text-slate-900">{test.questions.length}</strong><span className="text-slate-500">Questions</span></div>
                  <div><strong className="block text-sm text-slate-900">{test.durationMinutes}m</strong><span className="text-slate-500">Duration</span></div>
                  <div><strong className="block text-sm text-slate-900">{test.maximumMarks}</strong><span className="text-slate-500">Max marks</span></div>
                </div>
                <p className="text-slate-500">Available {test.startDate} through {test.endDate} · {testResults.filter(result => result.testId === test.id).length} attempt(s)</p>
              </article>
            ))}
          </div>
        </div>
      )}

      {currentTab === 'question-bank' && (
        <QuestionBankManager
          courses={instituteCourses}
          questions={questionBank}
          onAdd={addQuestionToBank}
          onDelete={deleteQuestionFromBank}
        />
      )}

      {/* RESULTS */}
      {currentTab === 'results' && (
        <div className="rounded-3xl border border-slate-200 bg-white p-6 space-y-4 text-xs">
          <h2 className="text-lg font-black text-slate-900">Examination Results & Publishing</h2>
          {tests.map(test => {
            const attempts = testResults.filter(result => result.testId === test.id);
            return (
              <div key={test.id} className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <div className="font-bold text-slate-900">{test.testName}</div>
                    <div className="mt-1 text-slate-500">{test.courseName} · {test.batch || 'All batches'} · {attempts.length} attempt(s)</div>
                    <div className="mt-1 text-slate-500">Results: {test.publishedResults ? 'Published to students' : 'Private'}</div>
                  </div>
                  {!test.publishedResults && (
                    <button
                      disabled={attempts.length === 0}
                      onClick={() => {
                        try {
                          publishTestResults(test.id);
                          notify(`Published results for ${test.testName}`);
                        } catch (error) {
                          notifyError(error instanceof Error ? error.message : 'Results could not be published.');
                        }
                      }}
                      className="rounded-xl bg-emerald-600 px-3.5 py-2 font-bold text-white disabled:cursor-not-allowed disabled:opacity-50"
                    >{attempts.length ? 'Publish Results' : 'Awaiting Attempts'}</button>
                  )}
                </div>
                {attempts.length > 0 && (
                  <div className="mt-3 space-y-2 border-t border-slate-200 pt-3">
                    {attempts.map(result => (
                      <div key={result.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-white px-3 py-2">
                        <span className="font-semibold text-slate-700">{result.studentName}</span>
                        <strong className="text-emerald-700">{result.score}/{result.maximumMarks} ({result.percentage}%) · {result.status}</strong>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
          {testResults.length > 0 && (
            <p className="pt-1 text-[11px] text-slate-500">Students see their score and answer review only after results are published.</p>
          )}
        </div>
      )}

      {/* PLACEMENTS */}
      {currentTab === 'jobs' && (
        <JobPostingManager
          jobs={instituteJobOpenings}
          applications={instPlacements}
          onCreate={createJobOpening}
          onToggleStatus={toggleJobStatus}
          onNotice={(message, type) => type === 'error' ? notifyError(message) : notify(message)}
          onNavigate={onNavigate}
        />
      )}

      {currentTab === 'placements' && (
        <div className="rounded-3xl border border-slate-200 bg-white p-6 space-y-4 text-xs">
          <h2 className="text-lg font-black text-slate-900">Institute Placement & ATS Tracker ({memberInstituteCode})</h2>
          {instPlacements.length === 0 ? (
            <div className="text-slate-400 py-8 text-center">No student job applications recorded for this institute yet.</div>
          ) : (
            <div className="space-y-2.5">
              {instPlacements.map(app => (
                <div key={app.id} className="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <div className="font-bold text-slate-900">{app.studentName} → {app.jobTitle} ({app.companyName})</div>
                    <div className="text-slate-500">Applied: {app.appliedAt} · Match: {app.matchScore}% · Resume: {app.resumeFileName}</div>
                  </div>
                  <span className="px-3 py-1 rounded-full bg-emerald-100 text-emerald-700 font-bold text-[10px]">{app.status}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* REPORTS & SETTINGS */}
      {(currentTab === 'reports' || currentTab === 'settings') && (
        <div className="rounded-3xl border border-slate-200 bg-white p-6 space-y-4 text-xs">
          <h2 className="text-lg font-black text-slate-900">Institute Analytics & Configuration ({memberInstituteCode})</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200"><div className="text-slate-500">Students</div><div className="text-xl font-black">{instStudents.length}</div></div>
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200"><div className="text-slate-500">Tutors</div><div className="text-xl font-black">{instTutors.length}</div></div>
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200"><div className="text-slate-500">Active Batches</div><div className="text-xl font-black">{placementBatches.length}</div></div>
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200"><div className="text-slate-500">Upcoming Classes</div><div className="text-xl font-black">{instituteClasses.length}</div></div>
          </div>
        </div>
      )}

      {/* Modals */}
      {managingBatchId && (() => {
        const batch = instituteBatches.find(item => item.id === managingBatchId);
        if (!batch) return null;
        return (
          <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
            <div role="dialog" aria-modal="true" aria-labelledby="manage-batch-students-title" className="w-full max-w-2xl rounded-3xl border border-white/70 bg-white p-6 shadow-2xl">
              <div className="mb-4 flex items-start justify-between gap-3">
                <div>
                  <h3 id="manage-batch-students-title" className="text-lg font-black text-slate-900">Manage students · {batch.name}</h3>
                  <p className="mt-1 text-xs text-slate-500">Add unassigned students or explicitly move students from another batch. Changes apply immediately.</p>
                </div>
                <button type="button" onClick={() => setManagingBatchId(null)} aria-label="Close batch students dialog" className="rounded-xl p-2 text-slate-500 hover:bg-slate-100">
                  <X className="h-4 w-4" />
                </button>
              </div>
              {availableBatchStudents.length === 0 ? (
                <p className="rounded-xl bg-amber-50 p-4 text-sm text-amber-900">No active institute students are available. Register or import students first.</p>
              ) : (
                <div className="max-h-[55vh] space-y-2 overflow-y-auto pr-1">
                  {availableBatchStudents.map(student => {
                    const currentBatch = getStudentBatch(student);
                    const isAssignedHere = currentBatch === batch.name;
                    return (
                      <div key={student.id} className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-3 sm:flex-row sm:items-center sm:justify-between">
                        <div className="min-w-0">
                          <div className="truncate text-sm font-bold text-slate-900">{student.firstName} {student.lastName}</div>
                          <div className="truncate text-xs text-slate-500">{student.email}</div>
                          <div className={`mt-1 text-[11px] font-semibold ${isAssignedHere ? 'text-emerald-700' : currentBatch ? 'text-amber-700' : 'text-slate-500'}`}>
                            {isAssignedHere ? 'Already in this batch' : currentBatch ? `Currently in ${currentBatch}` : 'Not assigned to a batch'}
                          </div>
                        </div>
                        {isAssignedHere ? (
                          <span className="shrink-0 rounded-lg bg-emerald-100 px-3 py-2 text-xs font-bold text-emerald-800">Assigned</span>
                        ) : (
                          <button
                            type="button"
                            onClick={async () => {
                              const result = await assignStudentToBatch(student.id, memberInstituteCode, batch.name);
                              if (!result.success) {
                                notifyError(result.message);
                                return;
                              }
                              notify(result.message);
                            }}
                            className="shrink-0 rounded-lg bg-blue-600 px-3 py-2 text-xs font-bold text-white"
                          >
                            {currentBatch ? `Move from ${currentBatch}` : 'Add to this batch'}
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
              <div className="mt-5 flex justify-end">
                <button type="button" onClick={() => setManagingBatchId(null)} className="rounded-xl bg-slate-100 px-4 py-2.5 text-xs font-bold text-slate-700">Done</button>
              </div>
            </div>
          </div>
        );
      })()}

      {placementStudent && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
          <div role="dialog" aria-modal="true" aria-labelledby="student-placement-title" className="w-full max-w-md rounded-3xl border border-white/70 bg-white p-6 shadow-2xl">
            <div className="mb-5 flex items-start justify-between gap-3">
              <div>
                <h3 id="student-placement-title" className="text-lg font-black text-slate-900">Assign Student</h3>
                <p className="mt-1 text-xs text-slate-500">Choose an active batch in this institute.</p>
              </div>
              <button type="button" onClick={() => setPlacementStudent(null)} aria-label="Close assignment dialog" className="rounded-xl p-2 text-slate-500 hover:bg-slate-100">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-3">
              <label className="block space-y-1.5 text-xs font-bold text-slate-700">
                Active batch
                <select value={placementBatch} onChange={e => setPlacementBatch(e.target.value)} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 font-normal">
                  <option value="">Select batch</option>
                  {placementBatches.map(batch => <option key={batch.id} value={batch.name}>{batch.name}</option>)}
                </select>
              </label>
              {placementBatches.length === 0 && <p className="rounded-xl bg-amber-50 p-3 text-xs text-amber-800">Create a batch with students first before assigning additional students.</p>}
              <div className="flex gap-2 pt-2">
                <button type="button" onClick={() => setPlacementStudent(null)} className="rounded-xl bg-slate-100 px-4 py-2.5 text-xs font-bold text-slate-700">Cancel</button>
                <button type="button" disabled={!placementBatch} onClick={saveStudentPlacement} className="flex-1 rounded-xl bg-blue-600 px-4 py-2.5 text-xs font-bold text-white disabled:cursor-not-allowed disabled:opacity-50">Save Assignment</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {showBulkModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60">
          <div className="w-full max-w-lg rounded-3xl bg-white p-6 space-y-3 text-xs">
            <h3 className="text-base font-black text-slate-900">Bulk Upload Students (CSV / Excel Export)</h3>
            <p className="rounded-xl bg-blue-50 p-3 text-blue-800">Students will be added to <strong>{memberInstituteLabel}</strong>.</p>
            <p className="text-slate-500">Format: FirstName, LastName, Email, Mobile. New accounts get secure temporary passwords displayed once after import. Existing accounts are skipped.</p>
            <textarea rows={5} value={csvText} onChange={e => setCsvText(e.target.value)} className="w-full p-3 rounded-xl bg-slate-50 border border-slate-200 font-mono" />
            <div className="flex gap-2">
              <button onClick={() => setShowBulkModal(false)} disabled={isBulkImporting} className="px-4 py-2 rounded-xl bg-slate-100 font-bold cursor-pointer disabled:opacity-50">Cancel</button>
              <button onClick={handleBulkImport} disabled={isBulkImporting || !csvText.trim()} className="flex-1 py-2 rounded-xl bg-slate-900 text-white font-bold cursor-pointer disabled:opacity-50">{isBulkImporting ? 'Creating accounts...' : 'Import students'}</button>
            </div>
          </div>
        </div>
      )}

      {(bulkCreatedCredentials.length > 0 || bulkImportErrors.length > 0) && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
          <div role="dialog" aria-modal="true" aria-labelledby="bulk-student-credentials-title" className="w-full max-w-2xl rounded-3xl border border-white/70 bg-white p-6 shadow-2xl">
            <h3 id="bulk-student-credentials-title" className="text-lg font-black text-slate-900">Student accounts created</h3>
            <p className="mt-2 text-xs leading-relaxed text-slate-600">Share these sign-in details securely. Temporary passwords are shown only here; save them before closing.</p>
            <div className="mt-4 max-h-80 space-y-3 overflow-auto">
              {bulkCreatedCredentials.map(credential => (
                <div key={credential.email} className="grid gap-2 rounded-2xl border border-slate-200 bg-slate-50 p-4 text-xs sm:grid-cols-2">
                  <div><div className="font-bold text-slate-500">Student</div><div className="mt-1 font-semibold text-slate-900">{credential.name}</div></div>
                  <div><div className="font-bold text-slate-500">Email</div><div className="mt-1 break-all font-semibold text-slate-900">{credential.email}</div></div>
                  <div><div className="font-bold text-slate-500">Username</div><div className="mt-1 break-all font-semibold text-slate-900">{credential.username}</div></div>
                  <div><div className="font-bold text-slate-500">Temporary password</div><div className="mt-1 break-all font-mono font-semibold text-slate-900">{credential.password}</div></div>
                </div>
              ))}
            </div>
            {bulkImportErrors.length > 0 && (
              <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">
                <p className="font-bold">Some accounts could not be created:</p>
                <ul className="mt-2 list-disc space-y-1 pl-5">{bulkImportErrors.map((error, index) => <li key={`${index}-${error}`}>{error}</li>)}</ul>
              </div>
            )}
            <div className="mt-5 flex justify-end">
              <button type="button" onClick={() => { setBulkCreatedCredentials([]); setBulkImportErrors([]); }} className="rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-bold text-white">Done</button>
            </div>
          </div>
        </div>
      )}

      {showAddStudent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60">
          <form
            onSubmit={async e => {
              e.preventDefault();
              setStudentFormError(null);
              setIsRegisteringStudent(true);
              const res = await registerStudent({
                firstName: sFirst,
                lastName: sLast,
                email: sEmail,
                username: sUsername,
                password: sPassword,
                instituteCode: memberInstituteCode
              });
              setIsRegisteringStudent(false);
              if (!res.success) {
                setStudentFormError(res.message || 'Student registration failed.');
                return;
              }
              setCreatedStudentCredentials({
                name: `${sFirst} ${sLast}`.trim(),
                email: sEmail,
                username: res.user?.username || sUsername,
                password: sPassword
              });
              setShowAddStudent(false);
              setSFirst('');
              setSLast('');
              setSEmail('');
              setSUsername('');
              setSPassword('');
              notify(`Registered student ${sFirst} ${sLast}. Share the sign-in details shown.`);
            }}
            className="w-full max-w-md rounded-3xl bg-white p-6 space-y-3 text-xs"
          >
            <h3 className="text-base font-black text-slate-900">Register Institute Student</h3>
            <p className="rounded-xl bg-blue-50 p-3 text-blue-800">This student will be created under <strong>{memberInstituteLabel}</strong>.</p>
            <input required placeholder="First Name" value={sFirst} onChange={e => setSFirst(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200" />
            <input required placeholder="Last Name" value={sLast} onChange={e => setSLast(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200" />
            <input required type="email" placeholder="Email" value={sEmail} onChange={e => { setSEmail(e.target.value); setSUsername(e.target.value.split('@')[0]); }} className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200" />
            <input required placeholder="Login username" value={sUsername} onChange={e => setSUsername(e.target.value.trim())} className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200" />
            <label className="block space-y-1">
              <span className="font-bold text-slate-700">Temporary password (minimum 8 characters)</span>
              <input required type="password" minLength={8} autoComplete="new-password" value={sPassword} onChange={e => setSPassword(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200" />
            </label>
            <p className="rounded-xl bg-blue-50 p-3 text-xs text-blue-800">The student will be registered as unassigned. Add them to a batch when creating it, or assign them to an existing batch from the student list.</p>
            {studentFormError && <p role="alert" className="rounded-xl bg-rose-50 p-3 text-rose-800">{studentFormError}</p>}
            <div className="flex gap-2">
              <button type="button" onClick={() => { setShowAddStudent(false); setStudentFormError(null); }} className="px-4 py-2 rounded-xl bg-slate-100 font-bold cursor-pointer">Cancel</button>
              <button type="submit" disabled={isRegisteringStudent} className="flex-1 py-2 rounded-xl bg-amber-600 text-white font-bold cursor-pointer disabled:opacity-60">
                {isRegisteringStudent ? 'Creating account...' : 'Create student account'}
              </button>
            </div>
          </form>
        </div>
      )}

      {createdStudentCredentials && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
          <div role="dialog" aria-modal="true" aria-labelledby="student-login-details-title" className="w-full max-w-md rounded-3xl border border-white/70 bg-white p-6 shadow-2xl">
            <h3 id="student-login-details-title" className="text-lg font-black text-slate-900">Student account is ready</h3>
            <p className="mt-2 text-xs leading-relaxed text-slate-600">
              Share these sign-in details securely with {createdStudentCredentials.name}. The temporary password is shown only in this dialog.
            </p>
            <div className="mt-4 space-y-3 rounded-2xl border border-slate-200 bg-slate-50 p-4 text-xs">
              <div>
                <div className="font-bold text-slate-500">Login username</div>
                <div className="mt-1 break-all font-semibold text-slate-900">{createdStudentCredentials.username}</div>
              </div>
              <div>
                <div className="font-bold text-slate-500">Email</div>
                <div className="mt-1 break-all font-semibold text-slate-900">{createdStudentCredentials.email}</div>
              </div>
              <div>
                <div className="font-bold text-slate-500">Temporary password</div>
                <div className="mt-1 break-all font-mono font-semibold text-slate-900">{createdStudentCredentials.password}</div>
              </div>
            </div>
            <ol className="mt-4 list-decimal space-y-1 pl-5 text-xs text-slate-600">
              <li>Open the Student sign-in page.</li>
              <li>Enter the username and temporary password above.</li>
              <li>Click Sign In to Dashboard.</li>
            </ol>
            <div className="mt-5 flex gap-2">
              <a
                href={`/login?role=STUDENT&username=${encodeURIComponent(createdStudentCredentials.username)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 rounded-xl bg-blue-600 px-4 py-2.5 text-center text-xs font-bold text-white"
              >
                Open student sign-in
              </a>
              <button type="button" onClick={() => setCreatedStudentCredentials(null)} className="rounded-xl bg-slate-100 px-4 py-2.5 text-xs font-bold text-slate-700">Done</button>
            </div>
          </div>
        </div>
      )}

      {showAddTutor && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60">
          <form
            onSubmit={async e => {
              e.preventDefault();
              setTutorFormError(null);
              setIsRegisteringTutor(true);
              const res = await registerTutor({
                firstName: tFirst,
                lastName: tLast,
                email: tEmail,
                password: tPassword,
                specialization: tSpec,
                instituteCode: memberInstituteCode
              });
              setIsRegisteringTutor(false);
              if (!res.success) {
                setTutorFormError(res.message || 'Tutor registration failed.');
                return;
              }
              setCreatedTutorCredentials({
                name: `${tFirst} ${tLast}`.trim(),
                email: tEmail,
                username: res.user?.username || tEmail.split('@')[0],
                password: tPassword
              });
              setShowAddTutor(false);
              setTFirst('');
              setTLast('');
              setTEmail('');
              setTPassword('');
              notify(`Registered tutor ${tFirst} ${tLast}. Share the sign-in details shown.`);
            }}
            className="w-full max-w-md rounded-3xl bg-white p-6 space-y-3 text-xs"
          >
            <h3 className="text-base font-black text-slate-900">Register Institute Tutor</h3>
            <p className="rounded-xl bg-blue-50 p-3 text-blue-800">This tutor will be created under <strong>{memberInstituteLabel}</strong>.</p>
            <input required placeholder="First Name" value={tFirst} onChange={e => setTFirst(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200" />
            <input required placeholder="Last Name" value={tLast} onChange={e => setTLast(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200" />
            <input required type="email" placeholder="Email" value={tEmail} onChange={e => setTEmail(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200" />
            <label className="block space-y-1">
              <span className="font-bold text-slate-700">Temporary password (minimum 8 characters)</span>
              <input required type="password" minLength={8} autoComplete="new-password" value={tPassword} onChange={e => setTPassword(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200" />
            </label>
            <input placeholder="Specialization" value={tSpec} onChange={e => setTSpec(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200" />
            <p className="rounded-xl bg-blue-50 p-3 text-blue-800">The tutor can sign in as Faculty with this username or email and password. No invitation email is sent, so share the password securely.</p>
            {tutorFormError && <p role="alert" className="rounded-xl bg-rose-50 p-3 text-rose-800">{tutorFormError}</p>}
            <div className="flex gap-2">
              <button type="button" onClick={() => { setShowAddTutor(false); setTutorFormError(null); }} className="px-4 py-2 rounded-xl bg-slate-100 font-bold cursor-pointer">Cancel</button>
              <button type="submit" disabled={isRegisteringTutor} className="flex-1 py-2 rounded-xl bg-blue-600 text-white font-bold cursor-pointer disabled:opacity-60">
                {isRegisteringTutor ? 'Creating account...' : 'Create tutor account'}
              </button>
            </div>
          </form>
        </div>
      )}

      {createdTutorCredentials && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
          <div role="dialog" aria-modal="true" aria-labelledby="tutor-login-details-title" className="w-full max-w-md rounded-3xl border border-white/70 bg-white p-6 shadow-2xl">
            <h3 id="tutor-login-details-title" className="text-lg font-black text-slate-900">Tutor account is ready</h3>
            <p className="mt-2 text-xs leading-relaxed text-slate-600">
              Give these sign-in details to {createdTutorCredentials.name}. This temporary password is shown only in this dialog.
            </p>
            <div className="mt-4 space-y-3 rounded-2xl border border-slate-200 bg-slate-50 p-4 text-xs">
              <div>
                <div className="font-bold text-slate-500">Login username</div>
                <div className="mt-1 break-all font-semibold text-slate-900">{createdTutorCredentials.username}</div>
              </div>
              <div>
                <div className="font-bold text-slate-500">Email</div>
                <div className="mt-1 break-all font-semibold text-slate-900">{createdTutorCredentials.email}</div>
              </div>
              <div>
                <div className="font-bold text-slate-500">Temporary password</div>
                <div className="mt-1 break-all font-mono font-semibold text-slate-900">{createdTutorCredentials.password}</div>
              </div>
            </div>
            <ol className="mt-4 list-decimal space-y-1 pl-5 text-xs text-slate-600">
              <li>Open the Faculty sign-in page.</li>
              <li>Enter the username and temporary password above.</li>
              <li>Click Sign In to Dashboard.</li>
            </ol>
            <div className="mt-5 flex gap-2">
              <a
                href={`/login?role=TUTOR&username=${encodeURIComponent(createdTutorCredentials.username)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 rounded-xl bg-blue-600 px-4 py-2.5 text-center text-xs font-bold text-white"
              >
                Open tutor sign-in
              </a>
              <button type="button" onClick={() => setCreatedTutorCredentials(null)} className="rounded-xl bg-slate-100 px-4 py-2.5 text-xs font-bold text-slate-700">Done</button>
            </div>
          </div>
        </div>
      )}

      {resetCredentials && (
        <div className="fixed inset-0 z-[75] flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
          <div role="dialog" aria-modal="true" aria-labelledby="reset-member-password-title" className="w-full max-w-md space-y-4 rounded-3xl border border-white/70 bg-white p-6 shadow-2xl">
            <div>
              <h3 id="reset-member-password-title" className="text-lg font-black text-slate-900">Temporary password generated</h3>
              <p className="mt-2 text-xs leading-relaxed text-slate-600">Share these details securely with {resetCredentials.name}. This password is shown once; the member can change it after signing in.</p>
            </div>
            <div className="space-y-3 rounded-2xl bg-slate-50 p-4 text-xs">
              <div><div className="font-bold text-slate-500">Username</div><div className="mt-1 break-all font-semibold text-slate-900">{resetCredentials.username}</div></div>
              <div><div className="font-bold text-slate-500">Email</div><div className="mt-1 break-all font-semibold text-slate-900">{resetCredentials.email}</div></div>
              <div><div className="font-bold text-slate-500">Temporary password</div><div className="mt-1 break-all font-mono font-semibold text-slate-900">{resetCredentials.password}</div></div>
            </div>
            <div className="flex justify-end">
              <button type="button" onClick={() => setResetCredentials(null)} className="rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-bold text-white">Done</button>
            </div>
          </div>
        </div>
      )}

      {pendingMemberRemoval && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
          onClick={() => setPendingMemberRemoval(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="remove-members-title"
            aria-describedby="remove-members-description"
            onClick={e => e.stopPropagation()}
            className="w-full max-w-md overflow-hidden rounded-3xl border border-white/70 bg-white shadow-2xl"
          >
            <div className="p-6 sm:p-7">
              <div className="flex items-start justify-between">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-50 text-rose-600 ring-1 ring-rose-100">
                  <Trash2 className="h-5 w-5" />
                </div>
                <button
                  type="button"
                  onClick={() => setPendingMemberRemoval(null)}
                  aria-label="Close confirmation dialog"
                  className="rounded-xl p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="mt-5">
                <span className="rounded-full bg-rose-50 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wider text-rose-700">
                  Confirm removal
                </span>
                <h2 id="remove-members-title" className="mt-3 text-xl font-black text-slate-900">
                  Remove {pendingMemberRemoval.userIds.length}{' '}
                  {pendingMemberRemoval.role === 'STUDENT' ? 'student' : 'tutor'}
                  {pendingMemberRemoval.userIds.length === 1 ? '' : 's'}?
                </h2>
                <p id="remove-members-description" className="mt-2 text-sm leading-6 text-slate-600">
                  Their access to this institute will be removed, but their IntelSkill account and learning history will remain.
                </p>
              </div>

              <div className="mt-5 rounded-2xl border border-slate-200 bg-slate-50 p-4">
                <div className="flex items-center gap-2 text-xs font-bold text-slate-800">
                  <Building2 className="h-4 w-4 text-amber-600" />
                  <span>{memberInstitute?.name || currentInstitute.name}</span>
                  <span className="font-mono text-slate-400">{memberInstituteCode}</span>
                </div>
                <div className="mt-3 max-h-32 space-y-1.5 overflow-y-auto">
                  {pendingMemberRemoval.names.slice(0, 4).map((name, index) => (
                    <div key={`${name}-${index}`} className="truncate text-xs text-slate-600">{name}</div>
                  ))}
                  {pendingMemberRemoval.names.length > 4 && (
                    <div className="text-xs font-semibold text-slate-500">
                      And {pendingMemberRemoval.names.length - 4} more
                    </div>
                  )}
                </div>
              </div>

              <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={() => setPendingMemberRemoval(null)}
                  className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 transition hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={confirmMemberRemoval}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-rose-600 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-rose-700"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Remove from institute
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
