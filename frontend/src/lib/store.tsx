'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
import {
  User,
  Institute,
  Batch,
  MeetingProvider,
  Course,
  StudyMaterial,
  OnlineClass,
  Assignment,
  AssignmentSubmission,
  OnlineTest,
  TestQuestion,
  TestResult,
  MockTestAttempt,
  PracticeProblem,
  CodeExecutionResult,
  CodeSubmission,
  AiInterviewSession,
  InterviewRubricWeights,
  JobOpening,
  JobApplication,
  JobApplicationStatus,
  SubscriptionPlan,
  SupportTicket,
  AuditLogEntry,
  NotificationItem,
  StudentResume,
  UserRole,
  AssignmentSubmissionType
} from '@/types';
import { getLocalDateAfterDays, getLocalDateString } from './dateUtils';
import {
  generateInterviewQuestions,
  evaluateAnswerAndGenerateFollowUp,
  buildDetailedInterviewReport,
  inspectGitHubRepo,
  evaluateSubmissionWithAi,
  DEFAULT_TECHNICAL_RUBRIC,
  DEFAULT_NON_TECH_RUBRIC
} from './aiEngines';

interface StartInterviewOptions {
  jobRole?: string;
  experienceLevel?: string;
  interviewMode?: 'VOICE_AND_TEXT' | 'TEXT_ONLY';
  durationMinutes?: number;
  questionCount?: number;
  rubricWeights?: InterviewRubricWeights;
}

interface AssignmentSubmitExtras {
  submissionType?: AssignmentSubmissionType;
  githubRepoUrl?: string;
  githubCommitOrPrUrl?: string;
  githubBranch?: string;
  externalProjectUrl?: string;
  codeLanguage?: string;
  codeContent?: string;
  fileUrl?: string;
}

interface InstituteProvisionResult {
  institute: Institute;
  admin: User;
  adminUsername: string;
  temporaryPassword: string | null;
}

interface ImportedStudentCredential {
  name: string;
  email: string;
  username: string;
  password: string;
}

function getElapsedInterviewMinutes(session: AiInterviewSession): number {
  const maximumDuration = session.durationMinutes || 20;
  const startTime = Date.parse(session.startedAt || '');
  if (!Number.isFinite(startTime)) return maximumDuration;
  return Math.max(1, Math.min(maximumDuration, Math.ceil((Date.now() - startTime) / 60_000)));
}

interface LMSContextType {
  currentUser: User;
  currentInstitute: Institute;
  activeContextId: string; // 'INDEPENDENT' | 'SYSTEM' | instituteCode
  institutes: Institute[];
  users: User[];
  batches: Batch[];
  courses: Course[];
  allCourses: Course[];
  enrolledCourseIds: string[];
  completedModulesByCourse: Record<string, string[]>;
  classes: OnlineClass[];
  materials: StudyMaterial[];
  assignments: Assignment[];
  questionBank: TestQuestion[];
  tests: OnlineTest[];
  testResults: TestResult[];
  mockTestAttempts: MockTestAttempt[];
  problems: PracticeProblem[];
  lastTestResult: TestResult | null;
  activeInterview: AiInterviewSession | null;
  interviewHistory: AiInterviewSession[];
  jobOpenings: JobOpening[];
  jobApplications: JobApplication[];
  subscriptionPlans: SubscriptionPlan[];
  supportTickets: SupportTicket[];
  auditLogs: AuditLogEntry[];
  notifications: NotificationItem[];
  isLoggedIn: boolean;
  loginUser: (email: string, role?: UserRole, password?: string) => Promise<{ success: boolean; message?: string; user?: User }>;
  logoutUser: () => void;
  setCurrentInstituteCode: (code: string) => void;
  switchMembershipContext: (contextId: string) => void;
  registerInstitute: (institute: Partial<Institute> & { adminPassword?: string; pendingApproval?: boolean }) => Promise<Institute>;
  provisionInstitute: (institute: Partial<Institute>) => Promise<InstituteProvisionResult>;
  approveOrRejectInstitute: (code: string, action: 'Approve' | 'Reject' | 'Suspend' | 'Activate') => Promise<void>;
  registerStudent: (student: Partial<User> & { instituteCode?: string; isIndependent?: boolean }) => Promise<{ success: boolean; message?: string; user?: User }>;
  registerTutor: (tutor: Partial<User> & { instituteCode?: string; isIndependent?: boolean }) => Promise<{ success: boolean; message?: string; user?: User }>;
  inviteUserToInstitute: (params: {
    email: string;
    instituteCode: string;
    roleInInstitute: 'STUDENT' | 'TUTOR';
    batch?: string;
    subjects?: string[];
  }) => { success: boolean; message: string; linkedExisting?: boolean };
  respondToInvitation: (membershipId: string, accept: boolean) => void;
  bulkImportStudents: (rows: { firstName: string; lastName: string; email: string; mobile?: string; courseEnrolled?: string }[], instituteCode: string) => Promise<{ added: number; skipped: number; errors: string[]; credentials: ImportedStudentCredential[] }>;
  assignStudentToBatch: (
    userId: string,
    instituteCode: string,
    batch: string
  ) => Promise<{ success: boolean; message: string }>;
  verifyTutor: (userId: string, verified: boolean) => void;
  updateUserProfile: (updates: Partial<User>) => void;
  addStudentResume: (resume: Omit<StudentResume, 'id' | 'uploadedAt'>) => void;
  enrollInCourse: (courseId: string) => Promise<boolean>;
  toggleLessonCompletion: (courseId: string, moduleName: string) => Promise<void>;
  scheduleClass: (classData: Partial<OnlineClass>) => Promise<{ success: boolean; message: string }>;
  updateClassStatus: (classId: string, updates: Partial<OnlineClass>) => Promise<{ success: boolean; message: string }>;
  markClassAttendance: (classId: string, studentId: string, studentName: string, status: 'Present' | 'Absent' | 'Joined') => boolean;
  publishClassRecording: (classId: string, recordingUrl: string) => { success: boolean; message: string };
  addCourse: (course: Partial<Course>) => Promise<Course>;
  deleteCourse: (courseId: string) => void;
  toggleInstituteCoursePermission: (instituteCode: string) => void;
  uploadMaterial: (material: Partial<StudyMaterial>) => Promise<StudyMaterial>;
  createAssignment: (asg: Partial<Assignment>) => Promise<Assignment>;
  createTest: (test: Partial<OnlineTest>) => Promise<OnlineTest>;
  publishTestResults: (testId: string) => void;
  addQuestionToBank: (q: Omit<TestQuestion, 'id'>) => Promise<TestQuestion>;
  deleteQuestionFromBank: (qId: string) => Promise<void>;
  saveMockTestAttempt: (attempt: MockTestAttempt) => void;
  addBatch: (batch: Omit<Batch, 'id' | 'studentCount'>, studentIds: string[]) => Promise<{ success: boolean; message: string }>;
  toggleInstituteStatus: (code: string, status: 'Active' | 'Inactive') => Promise<void>;
  toggleUserStatus: (userId: string, status: 'Active' | 'Inactive') => Promise<void>;
  resetUserPassword: (userId: string) => Promise<{ email: string; username: string; temporaryPassword: string }>;
  changePassword: (currentPassword: string, newPassword: string) => Promise<void>;
  deleteUser: (userId: string) => void;
  removeUsersFromInstitute: (
    userIds: string[],
    instituteCode: string,
    role: 'STUDENT' | 'TUTOR'
  ) => { removed: number; message: string };
  submitAssignment: (assignmentId: string, fileName: string, textAnswer?: string, extras?: AssignmentSubmitExtras) => Promise<void>;
  gradeAssignment: (assignmentId: string, submissionId: string, marks: number, remarks: string, status?: 'Graded' | 'Resubmission Requested') => Promise<void>;
  executeCode: (problemId: string, language: string, sourceCode: string, customInput?: string, action?: 'RUN' | 'SUBMIT') => Promise<CodeExecutionResult>;
  addPracticeProblem: (prob: PracticeProblem) => Promise<PracticeProblem>;
  deletePracticeProblem: (problemId: string) => Promise<void>;
  submitTest: (testId: string, answers: Record<string, number>, timeTakenSeconds?: number) => Promise<TestResult>;
  startAiInterview: (type: string, technology: string, difficulty: string, options?: StartInterviewOptions) => Promise<AiInterviewSession>;
  answerAiQuestion: (questionId: string, answer: string, audioTranscript?: string) => Promise<AiInterviewSession>;
  finishAiInterviewEarly: () => Promise<AiInterviewSession>;
  resetActiveInterview: () => void;
  createJobOpening: (job: Omit<JobOpening, 'id' | 'postedAt' | 'status' | 'postedBy' | 'instituteId' | 'createdById'>) => JobOpening;
  toggleJobStatus: (jobId: string) => void;
  applyForJob: (jobId: string, resumeFileName: string, coverNote?: string) => { success: boolean; message: string; application?: JobApplication };
  updateJobApplicationStatus: (appId: string, status: JobApplicationStatus, note?: string, interviewDate?: string, recruiterFeedback?: string) => void;
  createSupportTicket: (ticket: { subject: string; category: SupportTicket['category']; priority: SupportTicket['priority']; message: string }) => void;
  updateTicketStatus: (ticketId: string, status: SupportTicket['status']) => void;
  markNotificationRead: (id: string) => void;
  logAudit: (action: string, target: string, details: string) => void;
  submissions: CodeSubmission[];
  fetchSubmissions: () => Promise<CodeSubmission[]>;
}

const LMSContext = createContext<LMSContextType | undefined>(undefined);

const API_BASE = process.env.NEXT_PUBLIC_API_URL || '';
export async function requestBackendApi<T>(path: string, init: RequestInit = {}): Promise<T> {
  if (!API_BASE) throw new Error('Set NEXT_PUBLIC_API_URL to the Spring Boot backend.');
  const token = typeof window !== 'undefined' ? window.sessionStorage.getItem('ls_auth_token') : null;
  if (!token) throw new Error('Sign in through the configured backend before requesting LMS data.');

  const headers = new Headers(init.headers);
  headers.set('Authorization', `Bearer ${token}`);
  if (init.body !== undefined) headers.set('Content-Type', 'application/json');
  const response = await fetch(`${API_BASE.replace(/\/+$/, '')}/api${path}`, {
    ...init,
    headers
  });
  const responseText = await response.text();
  let body: unknown = null;
  if (responseText) {
    try {
      body = JSON.parse(responseText);
    } catch {
      if (response.ok) throw new Error('The classroom service returned an invalid response.');
    }
  }
  if (!response.ok) {
    const message = typeof body === 'object' && body !== null && 'message' in body &&
      typeof body.message === 'string'
      ? body.message
      : `The LMS service returned HTTP ${response.status}.`;
    throw new Error(message);
  }
  if (response.status === 204) return undefined as T;
  if (body === null) throw new Error('The LMS service returned an empty response.');
  return body as T;
}

export async function requestClassroomApi<T>(path: string, init: RequestInit = {}): Promise<T> {
  return requestBackendApi<T>(`/classrooms${path}`, init);
}

const EMPTY_USER: User = {
  id: '',
  instituteId: 'INDEPENDENT',
  role: 'STUDENT',
  firstName: '',
  lastName: '',
  email: '',
  mobile: '',
  username: '',
  status: 'Inactive'
};

const EMPTY_INSTITUTE: Institute = {
  id: '',
  name: '',
  code: '',
  type: '',
  email: '',
  mobile: '',
  city: '',
  state: '',
  adminName: '',
  adminEmail: '',
  plan: '',
  startDate: '',
  endDate: '',
  status: 'Inactive',
  studentsCount: 0,
  tutorsCount: 0,
  coursesCount: 0
};

function getUniqueUsername(email: string, users: User[]): string {
  const baseUsername = email.split('@')[0].trim() || 'user';
  let username = baseUsername;
  let suffix = 2;
  while (users.some(user => user.username.toLowerCase() === username.toLowerCase())) {
    username = `${baseUsername}${suffix}`;
    suffix += 1;
  }
  return username;
}

function generateTemporaryPassword(): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%_-';
  const randomValues = new Uint32Array(20);
  if (typeof window === 'undefined' || !window.crypto?.getRandomValues) {
    throw new Error('Secure password generation is unavailable in this browser.');
  }
  window.crypto.getRandomValues(randomValues);
  return Array.from(randomValues, value => alphabet[value % alphabet.length]).join('');
}

async function registerAccountWithAuthServer(user: User): Promise<
  { success: true; userId?: string; username?: string } |
  { success: false; message: string }
> {
  if (!API_BASE) {
    return { success: false, message: 'The authentication backend is not configured.' };
  }

  let response: Response;
  try {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    const token = typeof window !== 'undefined' ? window.sessionStorage.getItem('ls_auth_token') : null;
    if (token) headers.Authorization = `Bearer ${token}`;
    response = await fetch(`${API_BASE}/api/auth/register`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        password: user.password,
        username: user.username,
        mobile: user.mobile,
        role: user.role,
        instituteId: user.instituteId,
        qualification: user.qualification,
        specialization: user.specialization,
        experience: user.experience,
        courseEnrolled: user.courseEnrolled,
        batch: user.batch,
        skills: user.skills,
        avatar: user.avatar
      })
    });
  } catch (error) {
    console.error('Failed to create account on the authentication server.', error);
    return { success: false, message: 'Account could not be created on the authentication server. Please try again.' };
  }

  let responseBody: unknown;
  try {
    responseBody = await response.json();
  } catch (error) {
    console.error('The authentication server returned an unreadable registration response.', error);
    return { success: false, message: 'The authentication server returned an invalid response. Please contact support.' };
  }
  if (typeof responseBody !== 'object' || responseBody === null || Array.isArray(responseBody)) {
    return { success: false, message: 'The authentication server returned an invalid account response.' };
  }

  const responseRecord = responseBody as Record<string, unknown>;
  if (!response.ok) {
    return {
      success: false,
      message: typeof responseRecord.message === 'string'
        ? responseRecord.message
        : 'Account could not be created on the authentication server.'
    };
  }
  if (typeof responseRecord.user !== 'object' || responseRecord.user === null || Array.isArray(responseRecord.user)) {
    return { success: false, message: 'The authentication server did not return a valid account.' };
  }

  const registeredUser = responseRecord.user as Record<string, unknown>;
  if (typeof registeredUser.id !== 'string') {
    return { success: false, message: 'The authentication server did not return a valid account ID.' };
  }
  return {
    success: true,
    userId: registeredUser.id,
    username: typeof registeredUser.username === 'string' ? registeredUser.username : undefined
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isStoredUser(value: unknown): value is User {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const user = value as Record<string, unknown>;
  const membershipsValid = user.memberships === undefined || (
    Array.isArray(user.memberships) &&
    user.memberships.every(membership => {
      if (typeof membership !== 'object' || membership === null || Array.isArray(membership)) return false;
      const item = membership as Record<string, unknown>;
      return (
        typeof item.id === 'string' &&
        typeof item.instituteId === 'string' &&
        typeof item.instituteName === 'string' &&
        (item.roleInInstitute === 'STUDENT' || item.roleInInstitute === 'TUTOR' || item.roleInInstitute === 'INSTITUTE_ADMIN') &&
        typeof item.joinedAt === 'string' &&
        (item.status === 'Active' || item.status === 'Invited' || item.status === 'Pending' || item.status === 'Suspended')
      );
    })
  );
  return (
    typeof user.id === 'string' &&
    typeof user.instituteId === 'string' &&
    (user.role === 'SUPER_ADMIN' || user.role === 'INSTITUTE_ADMIN' || user.role === 'TUTOR' || user.role === 'STUDENT') &&
    typeof user.firstName === 'string' &&
    typeof user.lastName === 'string' &&
    typeof user.email === 'string' &&
    typeof user.mobile === 'string' &&
    typeof user.username === 'string' &&
    (user.status === 'Active' || user.status === 'Inactive' || user.status === 'Pending' || user.status === 'Suspended') &&
    membershipsValid
  );
}

function isStoredInstitute(value: unknown): value is Institute {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const institute = value as Record<string, unknown>;
  return (
    typeof institute.id === 'string' &&
    typeof institute.name === 'string' &&
    typeof institute.code === 'string' &&
    typeof institute.type === 'string' &&
    typeof institute.email === 'string' &&
    typeof institute.mobile === 'string' &&
    typeof institute.city === 'string' &&
    typeof institute.state === 'string' &&
    typeof institute.adminName === 'string' &&
    typeof institute.adminEmail === 'string' &&
    typeof institute.plan === 'string' &&
    typeof institute.startDate === 'string' &&
    typeof institute.endDate === 'string' &&
    (institute.status === 'Active' || institute.status === 'Inactive' || institute.status === 'Pending' || institute.status === 'Suspended') &&
    typeof institute.studentsCount === 'number' &&
    typeof institute.tutorsCount === 'number' &&
    typeof institute.coursesCount === 'number'
  );
}

function isStoredCourseApiRecord(value: unknown): value is Course {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const course = value as Record<string, unknown>;
  return (
    typeof course.id === 'string' &&
    typeof course.instituteId === 'string' &&
    typeof course.name === 'string' &&
    typeof course.code === 'string' &&
    typeof course.description === 'string' &&
    typeof course.category === 'string' &&
    typeof course.duration === 'string' &&
    typeof course.level === 'string' &&
    typeof course.tutorName === 'string' &&
    typeof course.thumbnail === 'string' &&
    (course.status === 'Active' || course.status === 'Archived' || course.status === 'Draft') &&
    Array.isArray(course.modules) &&
    course.modules.every(module => typeof module === 'string') &&
    typeof course.enrolledStudentsCount === 'number' &&
    Number.isFinite(course.enrolledStudentsCount)
  );
}

function isStoredJobApplication(value: unknown): value is JobApplication {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const application = value as Record<string, unknown>;
  const statuses: JobApplicationStatus[] = [
    'APPLIED',
    'UNDER_REVIEW',
    'SHORTLISTED',
    'INTERVIEW_SCHEDULED',
    'SELECTED',
    'REJECTED',
    'WITHDRAWN',
    'ON_HOLD'
  ];
  return (
    typeof application.id === 'string' &&
    typeof application.jobId === 'string' &&
    typeof application.companyName === 'string' &&
    typeof application.jobTitle === 'string' &&
    typeof application.studentId === 'string' &&
    typeof application.studentName === 'string' &&
    typeof application.studentEmail === 'string' &&
    typeof application.instituteId === 'string' &&
    typeof application.appliedAt === 'string' &&
    typeof application.resumeFileName === 'string' &&
    typeof application.matchScore === 'number' &&
    statuses.includes(application.status as JobApplicationStatus) &&
    Array.isArray(application.statusHistory)
  );
}

function isStoredJobOpening(value: unknown): value is JobOpening {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const job = value as Record<string, unknown>;
  return (
    typeof job.id === 'string' &&
    (job.instituteId === undefined || typeof job.instituteId === 'string') &&
    (job.createdById === undefined || typeof job.createdById === 'string') &&
    typeof job.companyName === 'string' &&
    typeof job.jobTitle === 'string' &&
    typeof job.description === 'string' &&
    typeof job.category === 'string' &&
    typeof job.location === 'string' &&
    (job.workMode === 'Remote' || job.workMode === 'Hybrid' || job.workMode === 'On-Site') &&
    (job.employmentType === 'Full-Time' || job.employmentType === 'Internship' || job.employmentType === 'Contract') &&
    typeof job.experienceRequired === 'string' &&
    typeof job.qualification === 'string' &&
    Array.isArray(job.requiredTechnologies) &&
    job.requiredTechnologies.every(technology => typeof technology === 'string') &&
    Array.isArray(job.requiredSkills) &&
    job.requiredSkills.every(skill => typeof skill === 'string') &&
    typeof job.salaryRange === 'string' &&
    Number.isInteger(job.vacancies) &&
    Number(job.vacancies) > 0 &&
    typeof job.deadline === 'string' &&
    typeof job.eligibilityCriteria === 'string' &&
    typeof job.applicationInstructions === 'string' &&
    (job.status === 'Active' || job.status === 'Closed') &&
    (job.postedBy === undefined || typeof job.postedBy === 'string') &&
    typeof job.postedAt === 'string'
  );
}

function isStoredInterviewSession(value: unknown): value is AiInterviewSession {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const session = value as Record<string, unknown>;
  return (
    typeof session.id === 'string' &&
    typeof session.instituteId === 'string' &&
    typeof session.studentId === 'string' &&
    typeof session.studentName === 'string' &&
    typeof session.interviewType === 'string' &&
    typeof session.technology === 'string' &&
    typeof session.difficulty === 'string' &&
    (session.status === 'In_Progress' || session.status === 'Completed') &&
    typeof session.currentQuestionIndex === 'number' &&
    Array.isArray(session.questions)
  );
}

function isStoredMockTestAttempt(value: unknown): value is MockTestAttempt {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const attempt = value as Record<string, unknown>;
  return (
    typeof attempt.id === 'string' &&
    typeof attempt.studentId === 'string' &&
    typeof attempt.technology === 'string' &&
    typeof attempt.difficulty === 'string' &&
    typeof attempt.questionCount === 'number' &&
    typeof attempt.durationMinutes === 'number' &&
    typeof attempt.score === 'number' &&
    typeof attempt.maximumMarks === 'number' &&
    typeof attempt.percentage === 'number' &&
    typeof attempt.accuracy === 'number' &&
    typeof attempt.correctCount === 'number' &&
    typeof attempt.wrongCount === 'number' &&
    typeof attempt.unattemptedCount === 'number' &&
    Array.isArray(attempt.weakTopics) &&
    typeof attempt.timeTakenSeconds === 'number' &&
    typeof attempt.completedAt === 'string' &&
    typeof attempt.answers === 'object' &&
    attempt.answers !== null &&
    Array.isArray(attempt.questions)
  );
}

function isStoredBatch(value: unknown): value is Batch {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const batch = value as Record<string, unknown>;
  return (
    typeof batch.id === 'string' &&
    typeof batch.instituteId === 'string' &&
    typeof batch.name === 'string' &&
    typeof batch.academicYear === 'string' &&
    typeof batch.assignedCourse === 'string' &&
    typeof batch.assignedTutor === 'string' &&
    typeof batch.studentCount === 'number' &&
    (batch.status === 'Active' || batch.status === 'Completed')
  );
}

function isStoredClass(value: unknown): value is OnlineClass {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const liveClass = value as Record<string, unknown>;
  const recordingLinkValid =
    liveClass.recordingUrl === undefined ||
    isSafeHttpsLink(liveClass.recordingUrl);
  const meetingProviderValid =
    liveClass.meetingPlatform === 'Google Meet' ||
    liveClass.meetingPlatform === 'Zoom' ||
    liveClass.meetingPlatform === 'Microsoft Teams' ||
    liveClass.meetingPlatform === 'Custom URL' ||
    liveClass.meetingPlatform === 'LearnSphere Live';
  const statusValid =
    liveClass.status === 'Scheduled' ||
    liveClass.status === 'Live' ||
    liveClass.status === 'Completed' ||
    liveClass.status === 'Cancelled' ||
    liveClass.status === 'Rescheduled';
  return (
    typeof liveClass.id === 'string' &&
    typeof liveClass.instituteId === 'string' &&
    typeof liveClass.courseName === 'string' &&
    typeof liveClass.topic === 'string' &&
    typeof liveClass.tutorName === 'string' &&
    typeof liveClass.date === 'string' &&
    typeof liveClass.time === 'string' &&
    typeof liveClass.durationMinutes === 'number' &&
    meetingProviderValid &&
    typeof liveClass.meetingLink === 'string' &&
    statusValid &&
    recordingLinkValid
  );
}

function isSafeHttpsLink(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !!url.hostname && !url.username && !url.password;
  } catch {
    return false;
  }
}

function isStoredStudyMaterial(value: unknown): value is StudyMaterial {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const material = value as Record<string, unknown>;
  const fileTypeValid =
    material.fileType === 'PDF' ||
    material.fileType === 'DOCX' ||
    material.fileType === 'PPT' ||
    material.fileType === 'VIDEO' ||
    material.fileType === 'ZIP' ||
    material.fileType === 'LINK';
  return (
    typeof material.id === 'string' &&
    typeof material.instituteId === 'string' &&
    typeof material.courseId === 'string' &&
    (material.batch === undefined || typeof material.batch === 'string') &&
    typeof material.moduleName === 'string' &&
    typeof material.topicName === 'string' &&
    typeof material.title === 'string' &&
    fileTypeValid &&
    isSafeHttpsLink(material.fileUrl) &&
    typeof material.size === 'string' &&
    (material.createdById === undefined || typeof material.createdById === 'string') &&
    (material.createdAt === undefined || typeof material.createdAt === 'string')
  );
}

function isStoredAssignmentSubmission(value: unknown): value is AssignmentSubmission {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const submission = value as Record<string, unknown>;
  return (
    typeof submission.id === 'string' &&
    typeof submission.assignmentId === 'string' &&
    typeof submission.studentId === 'string' &&
    typeof submission.studentName === 'string' &&
    typeof submission.submissionDate === 'string' &&
    typeof submission.fileName === 'string' &&
    (submission.fileUrl === undefined || typeof submission.fileUrl === 'string') &&
    (submission.status === 'Submitted' ||
      submission.status === 'Graded' ||
      submission.status === 'Pending' ||
      submission.status === 'Resubmission Requested')
  );
}

function isStoredAssignment(value: unknown): value is Assignment {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const assignment = value as Record<string, unknown>;
  const submissionTypes: AssignmentSubmissionType[] = [
    'FILE_UPLOAD',
    'GITHUB_REPO',
    'GITHUB_PR',
    'EXTERNAL_URL',
    'ONLINE_CODE',
    'TEXT_ANSWER'
  ];
  const isSubmissionType = (value: unknown): value is AssignmentSubmissionType =>
    typeof value === 'string' && submissionTypes.some(type => type === value);
  return (
    typeof assignment.id === 'string' &&
    typeof assignment.instituteId === 'string' &&
    typeof assignment.title === 'string' &&
    typeof assignment.courseName === 'string' &&
    typeof assignment.topic === 'string' &&
    typeof assignment.description === 'string' &&
    typeof assignment.dueDate === 'string' &&
    typeof assignment.maxMarks === 'number' &&
    Array.isArray(assignment.submissions) &&
    assignment.submissions.every(isStoredAssignmentSubmission) &&
    (assignment.submissionType === undefined || isSubmissionType(assignment.submissionType)) &&
    (assignment.attachmentUrl === undefined || typeof assignment.attachmentUrl === 'string') &&
    (assignment.attachmentName === undefined || typeof assignment.attachmentName === 'string') &&
    (assignment.allowedFormats === undefined ||
      (Array.isArray(assignment.allowedFormats) && assignment.allowedFormats.every(format => typeof format === 'string')))
  );
}

function mergeAssignments(current: Assignment[], incoming: Assignment[]): Assignment[] {
  const merged = new Map(current.map(assignment => [assignment.id, assignment]));
  for (const assignment of incoming) {
    const existing = merged.get(assignment.id);
    if (!existing) {
      merged.set(assignment.id, assignment);
      continue;
    }

    const submissions = new Map(existing.submissions.map(submission => [submission.id, submission]));
    assignment.submissions.forEach(submission => submissions.set(submission.id, submission));
    merged.set(assignment.id, {
      ...existing,
      ...assignment,
      submissions: Array.from(submissions.values())
    });
  }
  return Array.from(merged.values());
}

function isStoredTestQuestion(value: unknown): value is TestQuestion {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const question = value as Record<string, unknown>;
  const validTypes = ['Multiple Choice', 'True/False', 'Coding', 'Short Answer'];
  return (
    typeof question.id === 'string' &&
    typeof question.questionText === 'string' &&
    validTypes.includes(String(question.type)) &&
    Array.isArray(question.options) &&
    question.options.length >= 2 &&
    question.options.every(option => typeof option === 'string') &&
    Number.isInteger(question.correctOptionIndex) &&
    Number(question.correctOptionIndex) >= 0 &&
    Number(question.correctOptionIndex) < question.options.length &&
    typeof question.explanation === 'string' &&
    typeof question.marks === 'number' &&
    Number.isFinite(question.marks) &&
    question.marks > 0 &&
    (question.instituteId === undefined || typeof question.instituteId === 'string') &&
    (question.courseId === undefined || typeof question.courseId === 'string') &&
    (question.createdById === undefined || typeof question.createdById === 'string')
  );
}

function isStoredOnlineTest(value: unknown): value is OnlineTest {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const test = value as Record<string, unknown>;
  return (
    typeof test.id === 'string' &&
    typeof test.instituteId === 'string' &&
    typeof test.testName === 'string' &&
    typeof test.courseName === 'string' &&
    typeof test.durationMinutes === 'number' &&
    Number.isFinite(test.durationMinutes) &&
    test.durationMinutes > 0 &&
    typeof test.totalQuestions === 'number' &&
    Number.isFinite(test.totalQuestions) &&
    typeof test.maximumMarks === 'number' &&
    Number.isFinite(test.maximumMarks) &&
    typeof test.passingMarks === 'number' &&
    Number.isFinite(test.passingMarks) &&
    Array.isArray(test.questions) &&
    test.questions.every(isStoredTestQuestion) &&
    (test.category === undefined || test.category === 'Exam' || test.category === 'Mock Test') &&
    (test.batch === undefined || typeof test.batch === 'string') &&
    (test.courseId === undefined || typeof test.courseId === 'string') &&
    (test.tutorId === undefined || typeof test.tutorId === 'string') &&
    (test.createdById === undefined || typeof test.createdById === 'string') &&
    (test.startDate === undefined || typeof test.startDate === 'string') &&
    (test.endDate === undefined || typeof test.endDate === 'string') &&
    (test.publishedResults === undefined || typeof test.publishedResults === 'boolean')
  );
}

function isStoredTestResult(value: unknown): value is TestResult {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const result = value as Record<string, unknown>;
  return (
    typeof result.id === 'string' &&
    typeof result.testId === 'string' &&
    typeof result.studentId === 'string' &&
    typeof result.studentName === 'string' &&
    typeof result.score === 'number' &&
    Number.isFinite(result.score) &&
    typeof result.maximumMarks === 'number' &&
    Number.isFinite(result.maximumMarks) &&
    typeof result.percentage === 'number' &&
    Number.isFinite(result.percentage) &&
    typeof result.correctCount === 'number' &&
    typeof result.wrongCount === 'number' &&
    (result.status === 'PASSED' || result.status === 'FAILED' || result.status === 'PENDING_EVALUATION') &&
    (result.instituteId === undefined || typeof result.instituteId === 'string') &&
    (result.courseId === undefined || typeof result.courseId === 'string') &&
    (result.batch === undefined || typeof result.batch === 'string') &&
    (result.answers === undefined || (
      typeof result.answers === 'object' &&
      result.answers !== null &&
      !Array.isArray(result.answers) &&
      Object.values(result.answers as Record<string, unknown>).every(answer => Number.isInteger(answer))
    ))
  );
}

function isStoredPracticeProblem(value: unknown): value is PracticeProblem {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const problem = value as Record<string, unknown>;
  return (
    typeof problem.id === 'string' &&
    typeof problem.title === 'string' &&
    typeof problem.description === 'string' &&
    typeof problem.difficulty === 'string' &&
    typeof problem.language === 'string' &&
    typeof problem.inputFormat === 'string' &&
    typeof problem.outputFormat === 'string' &&
    typeof problem.sampleInput === 'string' &&
    typeof problem.sampleOutput === 'string' &&
    typeof problem.starterCodeTemplates === 'object' &&
    problem.starterCodeTemplates !== null &&
    !Array.isArray(problem.starterCodeTemplates) &&
    Object.values(problem.starterCodeTemplates as Record<string, unknown>).every(template => typeof template === 'string') &&
    Array.isArray(problem.testCases) &&
    problem.testCases.every(testCase =>
      typeof testCase === 'object' &&
      testCase !== null &&
      typeof testCase.id === 'string' &&
      typeof testCase.input === 'string' &&
      typeof testCase.expectedOutput === 'string' &&
      (testCase.hidden === undefined || typeof testCase.hidden === 'boolean') &&
      (testCase.isHidden === undefined || typeof testCase.isHidden === 'boolean')
    )
  );
}

function isStoredCodeSubmission(value: unknown): value is CodeSubmission {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const submission = value as Record<string, unknown>;
  return (
    typeof submission.id === 'string' &&
    typeof submission.studentId === 'string' &&
    typeof submission.studentName === 'string' &&
    typeof submission.problemId === 'string' &&
    typeof submission.problemTitle === 'string' &&
    typeof submission.language === 'string' &&
    typeof submission.sourceCode === 'string' &&
    (submission.status === 'PASSED' || submission.status === 'FAILED' || submission.status === 'COMPILATION_ERROR') &&
    typeof submission.passedTestCases === 'number' &&
    typeof submission.totalTestCases === 'number' &&
    typeof submission.executionTime === 'string' &&
    typeof submission.timestamp === 'string'
  );
}

function mergeById<T extends { id: string }>(current: T[], incoming: T[]): T[] {
  const merged = new Map(incoming.map(item => [item.id, item]));
  current.forEach(item => {
    if (!merged.has(item.id)) merged.set(item.id, item);
  });
  return Array.from(merged.values());
}

export function LMSProvider({ children }: { children: React.ReactNode }) {
  const [institutes, setInstitutes] = useState<Institute[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [currentInstitute, setCurrentInstitute] = useState<Institute>(EMPTY_INSTITUTE);
  const [currentUser, setCurrentUser] = useState<User>(EMPTY_USER);
  const [activeContextId, setActiveContextId] = useState<string>('INDEPENDENT');
  const [isLoggedIn, setIsLoggedIn] = useState<boolean>(false);

  const [batches, setBatches] = useState<Batch[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [courseEnrollmentsByUser, setCourseEnrollmentsByUser] = useState<Record<string, string[]>>({});
  const enrolledCourseIds = courseEnrollmentsByUser[currentUser.id] || [];
  const [completedModulesByCourse, setCompletedModulesByCourse] = useState<Record<string, string[]>>({});
  const [classes, setClasses] = useState<OnlineClass[]>([]);
  const [materials, setMaterials] = useState<StudyMaterial[]>([]);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [questionBank, setQuestionBank] = useState<TestQuestion[]>([]);
  const [tests, setTests] = useState<OnlineTest[]>([]);
  const [testResults, setTestResults] = useState<TestResult[]>([]);
  const [problems, setProblems] = useState<PracticeProblem[]>([]);
  const [submissions, setSubmissions] = useState<CodeSubmission[]>([]);
  const [lastTestResult, setLastTestResult] = useState<TestResult | null>(null);
  const [activeInterview, setActiveInterview] = useState<AiInterviewSession | null>(null);
  const [jobOpenings, setJobOpenings] = useState<JobOpening[]>([]);
  const [jobApplications, setJobApplications] = useState<JobApplication[]>([]);
  const [interviewHistory, setInterviewHistory] = useState<AiInterviewSession[]>([]);
  const [mockTestAttempts, setMockTestAttempts] = useState<MockTestAttempt[]>([]);
  const [subscriptionPlans] = useState<SubscriptionPlan[]>([]);
  const [supportTickets, setSupportTickets] = useState<SupportTicket[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);

  const logAudit = (action: string, target: string, details: string) => {
    const entry: AuditLogEntry = {
      id: `aud-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      timestamp: new Date().toISOString().replace('T', ' ').slice(0, 19),
      actorId: currentUser.id,
      actorName: `${currentUser.firstName} ${currentUser.lastName}`,
      actorRole: currentUser.role,
      instituteId: activeContextId,
      action,
      target,
      details
    };
    setAuditLogs(prev => [entry, ...prev]);
  };

  const isVisibleInScope = (recordInstituteId: string, allowSystem = false) => {
    if (currentUser.role === 'SUPER_ADMIN') return true;
    if (allowSystem && recordInstituteId === 'SYSTEM') return true;
    if (activeContextId === 'INDEPENDENT') {
      return recordInstituteId === 'INDEPENDENT' || (allowSystem && recordInstituteId === 'SYSTEM');
    }
    return recordInstituteId === activeContextId || (allowSystem && recordInstituteId === 'SYSTEM');
  };
  const visibleAssignments = assignments.filter(assignment => {
    if (!isVisibleInScope(assignment.instituteId)) return false;
    if (currentUser.role === 'STUDENT') {
      const membership = currentUser.memberships?.find(item =>
        item.instituteId === activeContextId &&
        item.roleInInstitute === 'STUDENT' &&
        item.status === 'Active'
      );
      const studentBatch = membership?.batch ||
        (currentUser.instituteId === activeContextId ? currentUser.batch : undefined);
      return !assignment.batch ||
        assignment.batch === 'All' ||
        (!!studentBatch && assignment.batch === studentBatch);
    }
    if (currentUser.role === 'TUTOR') {
      const tutorName = `${currentUser.firstName} ${currentUser.lastName}`.trim();
      return assignment.tutorId === currentUser.id ||
        (!assignment.tutorId && assignment.tutorName === tutorName);
    }
    return true;
  });
  const tutorName = `${currentUser.firstName} ${currentUser.lastName}`.trim();
  const studentMembership = currentUser.memberships?.find(item =>
    item.instituteId === activeContextId &&
    item.roleInInstitute === 'STUDENT' &&
    item.status === 'Active'
  );
  const studentBatch = studentMembership?.batch ||
    (currentUser.instituteId === activeContextId ? currentUser.batch : undefined);
  const visibleTests = tests.filter(test => {
    if (!isVisibleInScope(test.instituteId)) return false;
    if (currentUser.role === 'STUDENT') {
      return !test.batch || test.batch === 'All' || (!!studentBatch && test.batch === studentBatch);
    }
    if (currentUser.role === 'TUTOR') {
      const batch = batches.find(item =>
        item.instituteId === test.instituteId &&
        item.name === test.batch
      );
      return test.tutorId === currentUser.id ||
        test.createdById === currentUser.id ||
        batch?.assignedTutor === currentUser.id ||
        batch?.assignedTutor === tutorName;
    }
    return true;
  });
  const visibleTestIds = new Set(visibleTests.map(test => test.id));
  const studentBatchCourseIds = new Set(
    currentUser.role === 'STUDENT'
      ? batches
          .filter(batch => batch.instituteId === activeContextId && batch.name === studentBatch)
          .flatMap(batch =>
            courses
              .filter(course => course.id === batch.assignedCourse || course.name === batch.assignedCourse)
              .map(course => course.id)
          )
      : []
  );
  const legacyEnrolledCourseIds = new Set(
    currentUser.role === 'STUDENT' && currentUser.courseEnrolled
      ? courses
          .filter(course => course.name.trim().toLowerCase() === currentUser.courseEnrolled?.trim().toLowerCase())
          .map(course => course.id)
      : []
  );
  const visibleStudentCourseIds = new Set([
    ...enrolledCourseIds,
    ...studentBatchCourseIds,
    ...legacyEnrolledCourseIds
  ]);
  const visibleClasses = classes.filter(liveClass => {
    if (!isVisibleInScope(liveClass.instituteId, false)) return false;
    if (currentUser.role !== 'STUDENT') return true;
    const courseMatches = liveClass.courseId
      ? visibleStudentCourseIds.has(liveClass.courseId)
      : courses.some(course =>
          visibleStudentCourseIds.has(course.id) &&
          course.name === liveClass.courseName
        );
    return courseMatches &&
      (!liveClass.batch || liveClass.batch === 'All' || liveClass.batch === studentBatch);
  });
  const visibleMaterials = materials.filter(material => {
    if (!isVisibleInScope(material.instituteId, false)) return false;
    if (currentUser.role !== 'STUDENT') return true;
    return visibleStudentCourseIds.has(material.courseId) &&
      (!material.batch || material.batch === 'All' || material.batch === studentBatch);
  });
  const visibleQuestionBank = questionBank.filter(question => {
    if (question.instituteId && !isVisibleInScope(question.instituteId, true)) return false;
    if (!question.courseId) return true;
    if (currentUser.role === 'STUDENT') {
      return enrolledCourseIds.includes(question.courseId) || studentBatchCourseIds.has(question.courseId);
    }
    if (currentUser.role === 'TUTOR') {
      return courses.some(course =>
        course.id === question.courseId &&
        (course.tutorId === currentUser.id ||
          batches.some(batch =>
            batch.instituteId === activeContextId &&
            (batch.assignedCourse === course.id || batch.assignedCourse === course.name) &&
            (batch.assignedTutor === currentUser.id || batch.assignedTutor === tutorName)
          ))
      );
    }
    return true;
  });
  const visibleTestResults = testResults.filter(result =>
    visibleTestIds.has(result.testId) &&
    (currentUser.role !== 'STUDENT' || result.studentId === currentUser.id)
  );
  const testsForContext = visibleTests.map(test => {
    const hasStudentAttempt = visibleTestResults.some(result =>
      result.testId === test.id && result.studentId === currentUser.id
    );
    if (currentUser.role !== 'STUDENT' || (test.publishedResults && hasStudentAttempt)) return test;
    return {
      ...test,
      questions: test.questions.map(question => ({
        ...question,
        correctOptionIndex: -1,
        explanation: ''
      }))
    };
  });

  // Restore session & optionally sync with Spring Boot if NEXT_PUBLIC_API_URL is configured
  useEffect(() => {
    if (typeof window === 'undefined') return;

    if (API_BASE) {
      fetch(`${API_BASE}/api/institutes`)
        .then(response => response.ok ? response.json() : Promise.reject(new Error(`Institute sync failed (${response.status}).`)))
        .then(data => {
          if (!Array.isArray(data) || !data.every(isStoredInstitute)) {
            throw new Error('The backend returned an invalid institute list.');
          }
          setInstitutes(data);
          setCurrentInstitute(current =>
            data.find(institute => institute.code === current.code) || EMPTY_INSTITUTE
          );
        })
        .catch(error => console.error('Failed to sync institutes from the backend.', error));
      const savedSession = window.sessionStorage.getItem('ls_auth_session');
      const token = window.sessionStorage.getItem('ls_auth_token');
      if (savedSession && !token) {
        window.sessionStorage.removeItem('ls_auth_session');
      } else if (token) {
        fetch(`${API_BASE}/api/auth/me`, {
          headers: { Authorization: `Bearer ${token}` }
        })
          .then(async response => {
            const body: unknown = await response.json();
            if (response.status === 401) {
              window.sessionStorage.removeItem('ls_auth_token');
              window.sessionStorage.removeItem('ls_auth_session');
              setIsLoggedIn(false);
              return;
            }
            if (!response.ok) throw new Error(`Session validation failed (${response.status}).`);
            if (typeof body !== 'object' || body === null || !('user' in body)) {
              throw new Error('The backend returned an invalid session response.');
            }
            const user = body.user as User;
            if (typeof user.id !== 'string' || typeof user.email !== 'string') {
              throw new Error('The backend returned an invalid account.');
            }
            const instituteResponse = await fetch(`${API_BASE}/api/institutes`);
            if (!instituteResponse.ok) {
              throw new Error(`Institute sync failed (${instituteResponse.status}).`);
            }
            const instituteData: unknown = await instituteResponse.json();
            if (!Array.isArray(instituteData) || !instituteData.every(isStoredInstitute)) {
              throw new Error('The backend returned an invalid institute list.');
            }
            setUsers(current => current.some(existing => existing.id === user.id)
              ? current.map(existing => existing.id === user.id ? { ...existing, ...user } : existing)
              : [...current, user]);
            setCurrentUser(current => current.id === user.id ? { ...current, ...user } : user);
            setActiveContextId(user.instituteId || 'INDEPENDENT');
            setInstitutes(instituteData);
            setCurrentInstitute(instituteData.find(institute => institute.code === user.instituteId) || EMPTY_INSTITUTE);
            setIsLoggedIn(true);
          })
          .catch(error => {
            console.error('Could not restore the signed-in backend session.', error);
            setIsLoggedIn(false);
          });
      }
    }
  }, []);

  useEffect(() => {
    if (!API_BASE || !isLoggedIn) return;
    let cancelled = false;
    const syncClassrooms = () => {
      requestClassroomApi<OnlineClass[]>('', { method: 'GET' })
        .then(remoteClasses => {
          if (!Array.isArray(remoteClasses) || !remoteClasses.every(isStoredClass)) {
            throw new Error('The backend returned an invalid classroom list.');
          }
          if (!cancelled) {
            setClasses(remoteClasses);
          }
        })
        .catch(error => {
          if (!cancelled) console.error('Failed to sync LearnSphere Live classrooms.', error);
        });
    };
    syncClassrooms();
    const intervalId = window.setInterval(syncClassrooms, 60_000);
    window.addEventListener('focus', syncClassrooms);
    return () => {
      cancelled = true;
      window.clearInterval(intervalId);
      window.removeEventListener('focus', syncClassrooms);
    };
  }, [currentUser.id, isLoggedIn]);

  useEffect(() => {
    if (!API_BASE || !isLoggedIn) return;
    let cancelled = false;
    const headers = { 'X-Institute-Id': activeContextId };
    const syncList = async <T extends { id: string },>(
      path: string,
      isRecord: (value: unknown) => value is T,
      setRecords: React.Dispatch<React.SetStateAction<T[]>>,
      label: string,
      merge = false
    ) => {
      try {
        const data = await requestBackendApi<unknown>(path, { method: 'GET', headers });
        if (!Array.isArray(data) || !data.every(isRecord)) {
          throw new Error(`The backend returned an invalid ${label} list.`);
        }
        if (!cancelled) {
          setRecords(current => merge ? mergeById(current, data) : data);
        }
      } catch (error) {
        if (!cancelled) console.error(`Failed to sync ${label} from the backend.`, error);
      }
    };

    if (currentUser.role !== 'STUDENT') {
      void syncList('/users', isStoredUser, setUsers, 'users');
      void syncList('/assessments/questions', isStoredTestQuestion, setQuestionBank, 'question bank');
    } else {
      void syncList('/assessments/practice-questions', isStoredTestQuestion, setQuestionBank, 'mock-practice questions');
      void requestBackendApi<unknown>('/ai-interview/sessions', { method: 'GET', headers })
        .then(data => {
          if (!Array.isArray(data) || !data.every(isStoredInterviewSession)) {
            throw new Error('The backend returned an invalid interview history.');
          }
          if (cancelled) return;
          setInterviewHistory(data.filter(session => session.status === 'Completed'));
          setActiveInterview(previous =>
            previous || data.find(session => session.status === 'In_Progress') || null
          );
        })
        .catch(error => {
          if (!cancelled) console.error('Failed to sync interview history.', error);
        });
    }
    void syncList('/academic/batches', isStoredBatch, setBatches, 'batches');
    void syncList('/courses', isStoredCourseApiRecord, setCourses, 'courses');
    void syncList('/courses/materials', isStoredStudyMaterial, setMaterials, 'study materials');
    void syncList('/classes', isStoredClass, setClasses, 'scheduled classes', true);
    void syncList('/assessments/assignments', isStoredAssignment, setAssignments, 'assignments');
    void syncList('/assessments/tests', isStoredOnlineTest, setTests, 'examinations');
    void syncList('/compiler/problems', isStoredPracticeProblem, setProblems, 'coding challenges');
    void requestBackendApi<unknown>('/compiler/submissions', { method: 'GET', headers })
      .then(data => {
        if (!Array.isArray(data) || !data.every(isStoredCodeSubmission)) {
          throw new Error('The backend returned an invalid coding submission list.');
        }
        if (!cancelled) setSubmissions(data);
      })
      .catch(error => {
        if (!cancelled) console.error('Failed to sync coding submissions.', error);
      });
    if (currentUser.role === 'STUDENT') {
      void Promise.all([
        requestBackendApi<unknown>('/academic/enrollments', { method: 'GET', headers }),
        requestBackendApi<unknown>('/academic/course-progress', { method: 'GET', headers })
      ]).then(([enrollmentIds, progressRows]) => {
        if (!Array.isArray(enrollmentIds) || !enrollmentIds.every(id => typeof id === 'string')) {
          throw new Error('The backend returned an invalid course enrollment list.');
        }
        if (!Array.isArray(progressRows) || !progressRows.every(row =>
          typeof row === 'object' && row !== null &&
          'courseId' in row && typeof row.courseId === 'string' &&
          'moduleName' in row && typeof row.moduleName === 'string'
        )) {
          throw new Error('The backend returned invalid course progress.');
        }
        if (cancelled) return;
        setCourseEnrollmentsByUser(previous => ({ ...previous, [currentUser.id]: enrollmentIds }));
        setCompletedModulesByCourse(progressRows.reduce<Record<string, string[]>>((result, row) => {
          const progress = row as { courseId: string; moduleName: string };
          result[progress.courseId] = [...(result[progress.courseId] || []), progress.moduleName];
          return result;
        }, {}));
      }).catch(error => {
        if (!cancelled) console.error('Failed to sync course enrollments and progress.', error);
      });
    }

    return () => {
      cancelled = true;
    };
  }, [activeContextId, currentUser.id, currentUser.role, isLoggedIn]);

  const loginUser = async (loginIdentifier: string, role?: UserRole, password?: string): Promise<{ success: boolean; message?: string; user?: User }> => {
    const trimmedIdentifier = loginIdentifier.trim();

    if (!API_BASE) {
      return { success: false, message: 'The authentication backend is not configured.' };
    }

    if (API_BASE) {
      let response: Response;
      try {
        response = await fetch(`${API_BASE}/api/auth/login`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: trimmedIdentifier, password: password || '', role: role || '' })
        });
      } catch (error) {
        console.error('The authentication server could not be reached.', error);
        return { success: false, message: 'Could not reach the authentication server. Check your connection and try again.' };
      }

      let payload: unknown;
      try {
        payload = await response.json();
      } catch (error) {
        console.error('The authentication server returned an unreadable login response.', error);
        return { success: false, message: 'The authentication server returned an invalid response.' };
      }
      const responseBody = typeof payload === 'object' && payload !== null
        ? payload as Record<string, unknown>
        : {};
      if (!response.ok) {
        const message = typeof responseBody.message === 'string'
          ? responseBody.message
          : typeof responseBody.detail === 'string'
            ? responseBody.detail
            : 'Sign-in failed. Check your credentials and try again.';
        return { success: false, message };
      }
      if (typeof responseBody.token !== 'string' || typeof responseBody.user !== 'object' || responseBody.user === null) {
        return { success: false, message: 'The authentication server returned an invalid session.' };
      }

      const backendUser = responseBody.user as User;
      if (typeof backendUser.id !== 'string' || typeof backendUser.email !== 'string' || !backendUser.role) {
        return { success: false, message: 'The authentication server returned an invalid account.' };
      }
      const localUser = users.find(user =>
        user.id === backendUser.id || user.email.toLowerCase() === backendUser.email.toLowerCase()
      );
      const authenticatedUser: User = localUser
        ? {
            ...localUser,
            ...backendUser,
            accountType: localUser.accountType || backendUser.accountType,
            memberships: localUser.memberships || backendUser.memberships
          }
        : backendUser;
      setUsers(current => current.some(user => user.id === authenticatedUser.id)
        ? current.map(user => user.id === authenticatedUser.id ? authenticatedUser : user)
        : [...current, authenticatedUser]);
      setCurrentUser(authenticatedUser);
      setIsLoggedIn(true);
      const contextId = authenticatedUser.instituteId || 'INDEPENDENT';
      setActiveContextId(contextId);
      const institute = institutes.find(item => item.code === contextId);
      if (institute) setCurrentInstitute(institute);
      if (typeof window !== 'undefined') {
        sessionStorage.setItem('ls_auth_token', responseBody.token);
        sessionStorage.setItem('ls_auth_session', JSON.stringify({ userId: authenticatedUser.id, role: authenticatedUser.role, email: authenticatedUser.email }));
      }
      return { success: true, user: authenticatedUser };
    }

    const dedupedMap = new Map<string, User>();
    users.forEach(u => {
      const k = u.email.toLowerCase();
      if (!dedupedMap.has(k)) dedupedMap.set(k, u);
    });
    const deduped = Array.from(dedupedMap.values());

    let found = deduped.find(u =>
      u.email.toLowerCase() === trimmedIdentifier.toLowerCase() ||
      u.username.toLowerCase() === trimmedIdentifier.toLowerCase()
    );
    if (!found && role && !trimmedIdentifier) {
      found = deduped.find(u => u.role === role);
    }
    if (found) {
      if (role && found.role !== role) {
        return { success: false, message: `This email belongs to a ${found.role.replace('_', ' ').toLowerCase()} account. Choose the matching account profile.` };
      }
      if (password && found.password && found.password !== password) {
        return { success: false, message: 'Invalid password. Please check your credentials.' };
      }
      if (found.status === 'Suspended' || found.status === 'Inactive') {
        return { success: false, message: 'This account is currently inactive or suspended. Contact support.' };
      }
      setCurrentUser(found);
      setIsLoggedIn(true);
      if (typeof window !== 'undefined') {
        sessionStorage.removeItem('ls_auth_token');
      }
      const ctx = found.instituteId || 'INDEPENDENT';
      setActiveContextId(ctx);
      if (typeof window !== 'undefined') {
        sessionStorage.setItem('ls_auth_session', JSON.stringify({ userId: found.id, role: found.role, email: found.email }));
      }
      if (ctx !== 'SYSTEM' && ctx !== 'INDEPENDENT') {
        const inst = institutes.find(i => i.code === ctx);
        if (inst) setCurrentInstitute(inst);
      }
      return { success: true, user: found };
    }
    return { success: false, message: 'No registered account found with this email. Please register first.' };
  };

  const logoutUser = () => {
    setIsLoggedIn(false);
    if (typeof window !== 'undefined') {
      sessionStorage.removeItem('ls_auth_session');
      sessionStorage.removeItem('ls_auth_token');
      localStorage.removeItem('ls_auth_token');
    }
  };

  const changePassword = async (currentPassword: string, newPassword: string): Promise<void> => {
    await requestBackendApi('/auth/change-password', {
      method: 'POST',
      body: JSON.stringify({ currentPassword, newPassword })
    });
  };

  const resetUserPassword = async (
    userId: string
  ): Promise<{ email: string; username: string; temporaryPassword: string }> => {
    const response = await requestBackendApi<unknown>(
      `/users/${encodeURIComponent(userId)}/password/reset`,
      { method: 'POST', headers: { 'X-Institute-Id': activeContextId } }
    );
    if (typeof response !== 'object' || response === null || Array.isArray(response)) {
      throw new Error('The password reset service returned an invalid response.');
    }
    const result = response as Record<string, unknown>;
    if (typeof result.email !== 'string' || typeof result.username !== 'string' ||
        typeof result.temporaryPassword !== 'string') {
      throw new Error('The password reset service returned incomplete credentials.');
    }
    return {
      email: result.email,
      username: result.username,
      temporaryPassword: result.temporaryPassword
    };
  };

  const setCurrentInstituteCode = (code: string) => {
    const inst = institutes.find(i => i.code === code);
    if (inst) {
      setCurrentInstitute(inst);
      setActiveContextId(code);
      const instUser = users.find(u => u.instituteId === code && u.role === currentUser.role);
      if (instUser) setCurrentUser(instUser);
    }
  };

  const switchMembershipContext = (contextId: string) => {
    const canUseIndependentWorkspace =
      contextId === 'INDEPENDENT' &&
      (currentUser.role === 'STUDENT' || currentUser.role === 'TUTOR');
    const activeMembership = currentUser.memberships?.find(
      membership =>
        membership.instituteId === contextId &&
        membership.status === 'Active' &&
        membership.roleInInstitute === currentUser.role
    );
    const legacyOwnInstitute =
      contextId === currentUser.instituteId &&
      contextId !== 'INDEPENDENT' &&
      contextId !== 'SYSTEM' &&
      !currentUser.memberships?.length;
    const canUseSystemWorkspace = contextId === 'SYSTEM' && currentUser.role === 'SUPER_ADMIN';

    if (!canUseIndependentWorkspace && !activeMembership && !legacyOwnInstitute && !canUseSystemWorkspace) {
      return;
    }

    const institute = institutes.find(i => i.code === contextId);
    if (
      contextId !== 'INDEPENDENT' &&
      contextId !== 'SYSTEM' &&
      institute?.status !== 'Active'
    ) {
      return;
    }

    setActiveContextId(contextId);
    if (institute) setCurrentInstitute(institute);
    setCurrentUser(prev => ({ ...prev, instituteId: contextId }));
    setUsers(prev => prev.map(u => (u.id === currentUser.id ? { ...u, instituteId: contextId } : u)));
  };

  const createInstituteOnBackend = async (
    data: Partial<Institute> & { adminPassword?: string; pendingApproval?: boolean }
  ): Promise<InstituteProvisionResult> => {
    if (!API_BASE) throw new Error('The institute provisioning backend is not configured.');
    const headers = new Headers({ 'Content-Type': 'application/json' });
    const token = typeof window !== 'undefined' ? window.sessionStorage.getItem('ls_auth_token') : null;
    if (token) headers.set('Authorization', `Bearer ${token}`);

    let response: Response;
    try {
      response = await fetch(`${API_BASE.replace(/\/+$/, '')}/api/institutes`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          name: data.name,
          code: data.code,
          type: data.type,
          email: data.email,
          mobile: data.mobile,
          city: data.city,
          state: data.state,
          adminName: data.adminName,
          adminEmail: data.adminEmail,
          adminPassword: data.adminPassword,
          plan: data.plan,
          pendingApproval: data.pendingApproval
        })
      });
    } catch (error) {
      console.error('The institute provisioning backend could not be reached.', error);
      throw new Error('Could not reach the institute provisioning service. Please try again.');
    }

    const responseText = await response.text();
    let body: unknown;
    try {
      body = responseText ? JSON.parse(responseText) : null;
    } catch {
      throw new Error('The institute provisioning service returned an invalid response.');
    }
    if (!response.ok) {
      const message = typeof body === 'object' && body !== null && 'message' in body &&
        typeof body.message === 'string'
        ? body.message
        : `Institute provisioning failed (${response.status}).`;
      throw new Error(message);
    }
    if (typeof body !== 'object' || body === null || Array.isArray(body)) {
      throw new Error('The institute provisioning service returned an invalid response.');
    }
    const result = body as Record<string, unknown>;
    if (!isStoredInstitute(result.institute) || !isStoredUser(result.admin) ||
        typeof result.adminUsername !== 'string' ||
        (result.temporaryPassword !== null && typeof result.temporaryPassword !== 'string')) {
      throw new Error('The institute provisioning service returned incomplete account details.');
    }

    const provisioned: InstituteProvisionResult = {
      institute: result.institute,
      admin: result.admin,
      adminUsername: result.adminUsername,
      temporaryPassword: result.temporaryPassword
    };
    setInstitutes(current => mergeById(current, [provisioned.institute]));
    setUsers(current => mergeById(current, [provisioned.admin]));
    logAudit(
      'INSTITUTE_REGISTERED',
      `${provisioned.institute.name} (${provisioned.institute.code})`,
      provisioned.institute.status === 'Pending' ? 'Submitted for Super Admin approval' : 'Provisioned active tenant'
    );
    return provisioned;
  };

  const registerInstitute = async (
    data: Partial<Institute> & { adminPassword?: string; pendingApproval?: boolean }
  ): Promise<Institute> => {
    const result = await createInstituteOnBackend(data);
    return result.institute;
  };

  const provisionInstitute = async (data: Partial<Institute>): Promise<InstituteProvisionResult> => {
    if (currentUser.role !== 'SUPER_ADMIN' || !isLoggedIn) {
      throw new Error('Only a signed-in Super Admin can provision an active institute.');
    }
    return createInstituteOnBackend({ ...data, pendingApproval: false });
  };

  const approveOrRejectInstitute = async (code: string, action: 'Approve' | 'Reject' | 'Suspend' | 'Activate') => {
    const nextStatus: Institute['status'] =
      action === 'Approve' || action === 'Activate' ? 'Active' :
      action === 'Suspend' ? 'Suspended' : 'Inactive';

    const updatedInstitute = await requestBackendApi<unknown>(
      `/institutes/${encodeURIComponent(code)}/status`,
      { method: 'PATCH', body: JSON.stringify({ status: nextStatus }) }
    );
    if (!isStoredInstitute(updatedInstitute)) {
      throw new Error('The institute service returned an invalid updated institute.');
    }
    setInstitutes(prev => prev.map(institute =>
      institute.code === code ? updatedInstitute : institute
    ));
    setUsers(prev => prev.map(user => (
      user.role === 'INSTITUTE_ADMIN' && user.instituteId === code
        ? { ...user, status: nextStatus }
        : user
    )));
    logAudit(`INSTITUTE_${action.toUpperCase()}`, code, `Institute status changed to ${nextStatus}`);
  };

  const toggleInstituteStatus = async (code: string, status: 'Active' | 'Inactive') => {
    await approveOrRejectInstitute(code, status === 'Active' ? 'Activate' : 'Suspend');
  };

  const toggleUserStatus = async (userId: string, status: 'Active' | 'Inactive') => {
    setUsers(prev => prev.map(u => (u.id === userId || u.email === userId ? { ...u, status } : u)));
    logAudit('USER_STATUS_UPDATED', userId, `Status changed to ${status}`);
  };

  const deleteUser = (userId: string) => {
    setUsers(prev => prev.filter(u => u.id !== userId && u.email !== userId));
    logAudit('USER_REMOVED', userId, 'Account removed from registry');
  };

  const removeUsersFromInstitute = (
    userIds: string[],
    instituteCode: string,
    role: 'STUDENT' | 'TUTOR'
  ): { removed: number; message: string } => {
    if (currentUser.role !== 'INSTITUTE_ADMIN' || activeContextId !== instituteCode) {
      return { removed: 0, message: 'Only this institute administrator can remove members from the active institute.' };
    }

    const requestedIds = new Set(userIds);
    const membersToRemove = users.filter(
      user =>
        requestedIds.has(user.id) &&
        user.role === role &&
        (user.instituteId === instituteCode || (user.memberships || []).some(membership => membership.instituteId === instituteCode))
    );
    if (membersToRemove.length === 0) {
      return { removed: 0, message: `No matching ${role.toLowerCase()} memberships were found.` };
    }

    const memberIds = new Set(membersToRemove.map(user => user.id));
    const batchRemovalCounts = new Map<string, number>();
    membersToRemove.forEach(user => {
      const membership = user.memberships?.find(
        item => item.instituteId === instituteCode && item.roleInInstitute === role
      );
      if (role === 'STUDENT') {
        const batchName = membership?.batch || (user.instituteId === instituteCode ? user.batch : undefined);
        if (batchName) batchRemovalCounts.set(batchName, (batchRemovalCounts.get(batchName) || 0) + 1);
      }
    });

    setUsers(prev =>
      prev.map(user => {
        if (!memberIds.has(user.id)) return user;

        const memberships = (user.memberships || []).filter(membership => membership.instituteId !== instituteCode);
        const nextInstituteId =
          user.instituteId === instituteCode
            ? memberships.find(membership => membership.roleInInstitute === user.role && membership.status === 'Active')?.instituteId || 'INDEPENDENT'
            : user.instituteId;

        return {
          ...user,
          instituteId: nextInstituteId,
          accountType: nextInstituteId === 'INDEPENDENT' && memberships.length === 0 ? 'INDEPENDENT' : 'INSTITUTE_LINKED',
          memberships
        };
      })
    );

    setInstitutes(prev =>
      prev.map(institute =>
        institute.code !== instituteCode
          ? institute
          : role === 'STUDENT'
            ? { ...institute, studentsCount: Math.max(0, institute.studentsCount - membersToRemove.length) }
            : { ...institute, tutorsCount: Math.max(0, institute.tutorsCount - membersToRemove.length) }
      )
    );
    if (role === 'STUDENT') {
      setBatches(prev =>
        prev.map(batch => {
          if (batch.instituteId !== instituteCode) return batch;
          const removedCount = batchRemovalCounts.get(batch.name) || 0;
          return { ...batch, studentCount: Math.max(0, batch.studentCount - removedCount) };
        })
      );
    }

    membersToRemove.forEach(user =>
      logAudit('INSTITUTE_MEMBER_REMOVED', `${instituteCode}:${user.email}`, `${role} membership removed; IntelSkill account retained.`)
    );

    return { removed: membersToRemove.length, message: `Removed ${membersToRemove.length} ${role.toLowerCase()} membership(s).` };
  };

  const registerStudent = async (data: Partial<User> & { instituteCode?: string; isIndependent?: boolean }): Promise<{ success: boolean; message?: string; user?: User }> => {
    if (!data.password || data.password.length < 8) {
      return { success: false, message: 'A temporary password of at least 8 characters is required.' };
    }
    const existing = users.find(u => u.email.toLowerCase() === (data.email || '').toLowerCase());
    if (existing) {
      return { success: false, message: 'An IntelSkill account with this email already exists. Sign in with your single unified account.' };
    }
    const email = data.email?.trim() || `student${Date.now()}@mail.com`;
    const username = data.username?.trim() || getUniqueUsername(email, users);
    if (users.some(user => user.username.toLowerCase() === username.toLowerCase())) {
      return { success: false, message: 'That username is already in use. Choose a different username.' };
    }

    const isIndependent = data.isIndependent || !data.instituteCode || data.instituteCode === 'INDEPENDENT';
    const instCode = isIndependent ? 'INDEPENDENT' : data.instituteCode!.toUpperCase();
    const inst = institutes.find(i => i.code === instCode);

    const newStudent: User = {
      id: `usr-stu-${Date.now()}`,
      instituteId: instCode,
      accountType: isIndependent ? 'INDEPENDENT' : 'INSTITUTE_LINKED',
      memberships: isIndependent
        ? []
        : [
            {
              id: `mem-${Date.now()}`,
              instituteId: instCode,
              instituteName: inst?.name || instCode,
              roleInInstitute: 'STUDENT',
              batch: data.batch,
              joinedAt: new Date().toISOString().slice(0, 10),
              status: 'Active'
            }
          ],
      role: 'STUDENT',
      firstName: data.firstName || 'New',
      lastName: data.lastName || 'Student',
      email,
      password: data.password,
      mobile: data.mobile || '',
      username,
      qualification: data.qualification || 'B.Tech',
      collegeName: data.collegeName || inst?.name,
      skills: data.skills || ['Java', 'Python', 'SQL'],
      courseEnrolled: data.courseEnrolled || 'Java Full Stack Development',
      batch: isIndependent ? undefined : data.batch,
      resumes: [],
      verified: true,
      status: 'Active',
      avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150'
    };

    if (currentUser.role === 'TUTOR' && currentUser.instituteId === 'INDEPENDENT') {
      const savedStudent = await requestBackendApi<unknown>('/users/students', {
        method: 'POST',
        headers: { 'X-Institute-Id': 'INDEPENDENT' },
        body: JSON.stringify({
          firstName: newStudent.firstName,
          lastName: newStudent.lastName,
          email: newStudent.email,
          password: data.password,
          username: newStudent.username,
          mobile: newStudent.mobile,
          instituteId: 'INDEPENDENT',
          qualification: newStudent.qualification,
          skills: newStudent.skills
        })
      });
      if (!isRecord(savedStudent) || typeof savedStudent.id !== 'string') {
        throw new Error('The backend did not return the saved student account.');
      }
      newStudent.id = savedStudent.id;
      if (typeof savedStudent.username === 'string') newStudent.username = savedStudent.username;
    } else {
      const accountResult = await registerAccountWithAuthServer(newStudent);
      if (!accountResult.success) return { success: false, message: accountResult.message };
      if (accountResult.userId) newStudent.id = accountResult.userId;
      if (accountResult.username) newStudent.username = accountResult.username;
    }

    delete newStudent.password;
    setUsers(prev => [newStudent, ...prev]);
    if (!isIndependent) {
      setInstitutes(prev => prev.map(i => (i.code === instCode ? { ...i, studentsCount: i.studentsCount + 1 } : i)));
      const batch = batches.find(item => item.instituteId === instCode && item.name === data.batch);
      if (batch) {
        setBatches(prev =>
          prev.map(item => item.id === batch.id ? { ...item, studentCount: item.studentCount + 1 } : item)
        );
      }
    }
    logAudit('STUDENT_REGISTERED', newStudent.email, isIndependent ? 'Independent student signup' : `Joined institute ${instCode}`);
    return { success: true, user: newStudent };
  };

  const registerTutor = async (data: Partial<User> & { instituteCode?: string; isIndependent?: boolean }): Promise<{ success: boolean; message?: string; user?: User }> => {
    if (!data.password || data.password.length < 8) {
      return { success: false, message: 'A temporary password of at least 8 characters is required.' };
    }
    const existing = users.find(u => u.email.toLowerCase() === (data.email || '').toLowerCase());
    if (existing) {
      return { success: false, message: 'An IntelSkill account with this email already exists. Use your existing account to accept institute invitations.' };
    }
    const email = data.email?.trim() || `tutor${Date.now()}@mail.com`;
    const username = data.username?.trim() || getUniqueUsername(email, users);
    if (users.some(user => user.username.toLowerCase() === username.toLowerCase())) {
      return { success: false, message: 'That username is already in use. Choose a different username.' };
    }

    const isIndependent = data.isIndependent || !data.instituteCode || data.instituteCode === 'INDEPENDENT';
    const instCode = isIndependent ? 'INDEPENDENT' : data.instituteCode!.toUpperCase();
    const inst = institutes.find(i => i.code === instCode);

    const newTutor: User = {
      id: `usr-tut-${Date.now()}`,
      instituteId: instCode,
      accountType: isIndependent ? 'INDEPENDENT' : 'INSTITUTE_LINKED',
      memberships: isIndependent
        ? []
        : [
            {
              id: `mem-${Date.now()}`,
              instituteId: instCode,
              instituteName: inst?.name || instCode,
              roleInInstitute: 'TUTOR',
              joinedAt: new Date().toISOString().slice(0, 10),
              status: 'Active'
            }
          ],
      role: 'TUTOR',
      firstName: data.firstName || 'New',
      lastName: data.lastName || 'Tutor',
      email,
      password: data.password,
      mobile: data.mobile || '',
      username,
      qualification: data.qualification || 'M.Tech / Ph.D.',
      specialization: data.specialization || 'Full Stack Engineering',
      experience: data.experience || '5 Years',
      skills: data.skills || ['Java', 'Spring Boot', 'React'],
      technologies: data.technologies || data.skills || ['Java', 'Spring Boot', 'React'],
      githubUrl: data.githubUrl,
      linkedinUrl: data.linkedinUrl,
      resumeFileName: data.resumeFileName,
      verified: false,
      status: 'Active',
      avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150'
    };

    const accountResult = await registerAccountWithAuthServer(newTutor);
    if (!accountResult.success) return { success: false, message: accountResult.message };
    if (accountResult.userId) newTutor.id = accountResult.userId;
    if (accountResult.username) newTutor.username = accountResult.username;

    delete newTutor.password;
    setUsers(prev => [newTutor, ...prev]);
    if (!isIndependent) {
      setInstitutes(prev => prev.map(i => (i.code === instCode ? { ...i, tutorsCount: i.tutorsCount + 1 } : i)));
    }
    logAudit('TUTOR_REGISTERED', newTutor.email, isIndependent ? 'Independent tutor signup' : `Joined institute ${instCode}`);
    return { success: true, user: newTutor };
  };

  const inviteUserToInstitute = (params: {
    email: string;
    instituteCode: string;
    roleInInstitute: 'STUDENT' | 'TUTOR';
    batch?: string;
    subjects?: string[];
  }) => {
    const inst = institutes.find(i => i.code === params.instituteCode);
    const existing = users.find(u => u.email.toLowerCase() === params.email.trim().toLowerCase());

    if (currentUser.role !== 'INSTITUTE_ADMIN' || currentUser.instituteId !== params.instituteCode) {
      return { success: false, message: 'Only this institute’s administrator can send membership invitations.' };
    }
    if (!inst || inst.status !== 'Active') {
      return { success: false, message: 'This institute is unavailable for new membership invitations.' };
    }
    if (!existing) {
      return {
        success: false,
        message: `No existing IntelSkill account found for ${params.email}. Register them directly instead.`
      };
    }
    if (existing.role !== params.roleInInstitute) {
      return {
        success: false,
        message: 'The existing account role does not match this invitation. A second account is not created; invite an account with the matching role.'
      };
    }

    const alreadyLinked = (existing.memberships || []).some(m => m.instituteId === params.instituteCode);
    if (alreadyLinked) {
      return {
        success: false,
        message: `${existing.firstName} ${existing.lastName} is already linked or invited to ${params.instituteCode}.`
      };
    }

    const newMembership = {
      id: `mem-${Date.now()}`,
      instituteId: params.instituteCode,
      instituteName: inst?.name || params.instituteCode,
      roleInInstitute: params.roleInInstitute,
      batch: params.batch,
      subjects: params.subjects,
      joinedAt: new Date().toISOString().slice(0, 10),
      status: 'Invited' as const
    };

    setUsers(prev =>
      prev.map(u =>
        u.id === existing.id
          ? {
              ...u,
              accountType: 'INSTITUTE_LINKED',
              memberships: [...(u.memberships || []), newMembership]
            }
          : u
      )
    );

    setNotifications(prev => [
      {
        id: `not-${Date.now()}`,
        userId: existing.id,
        instituteId: params.instituteCode,
        title: `Invitation from ${inst?.name || params.instituteCode}`,
        message: `You have been invited to join ${inst?.name || params.instituteCode} as ${params.roleInInstitute} using your existing IntelSkill account.`,
        type: 'INVITE',
        read: false,
        createdAt: 'Just now'
      },
      ...prev
    ]);

    logAudit('USER_INVITED', existing.email, `Invited existing IntelSkill account to ${params.instituteCode} as ${params.roleInInstitute}`);
    return {
      success: true,
      linkedExisting: true,
      message: `Invitation sent to existing IntelSkill user ${existing.firstName} ${existing.lastName} (${existing.email}). No duplicate account created.`
    };
  };

  const respondToInvitation = (membershipId: string, accept: boolean) => {
    const membership = currentUser.memberships?.find(item => item.id === membershipId);
    if (!membership || membership.status !== 'Invited') return;

    const updatedMemberships = accept
      ? currentUser.memberships!.map(item => item.id === membershipId ? { ...item, status: 'Active' as const } : item)
      : currentUser.memberships!.filter(item => item.id !== membershipId);
    const updatedUser: User = {
      ...currentUser,
      memberships: updatedMemberships,
      instituteId: accept ? membership.instituteId : currentUser.instituteId
    };

    if (accept) {
      const inst = institutes.find(item => item.code === membership.instituteId);
      if (
        membership.roleInInstitute !== currentUser.role ||
        !inst ||
        inst.status !== 'Active'
      ) {
        return;
      }
      setActiveContextId(membership.instituteId);
      setCurrentInstitute(inst);
      setInstitutes(prev => prev.map(item =>
        item.code !== membership.instituteId
          ? item
          : membership.roleInInstitute === 'STUDENT'
            ? { ...item, studentsCount: item.studentsCount + 1 }
            : { ...item, tutorsCount: item.tutorsCount + 1 }
      ));
      if (membership.roleInInstitute === 'STUDENT' && membership.batch) {
        setBatches(prev => prev.map(batch =>
          batch.instituteId === membership.instituteId && batch.name === membership.batch
            ? { ...batch, studentCount: batch.studentCount + 1 }
            : batch
        ));
      }
      logAudit('INVITATION_ACCEPTED', membership.instituteId, 'Linked existing unified account to institute');
    }

    setCurrentUser(updatedUser);
    setUsers(prev => prev.map(user => user.id === currentUser.id ? updatedUser : user));
  };

  const bulkImportStudents = async (
    rows: { firstName: string; lastName: string; email: string; mobile?: string; courseEnrolled?: string }[],
    instituteCode: string
  ): Promise<{ added: number; skipped: number; errors: string[]; credentials: ImportedStudentCredential[] }> => {
    let added = 0;
    let skipped = 0;
    const errors: string[] = [];
    const credentials: ImportedStudentCredential[] = [];
    const seenEmails = new Set<string>();
    const reservedUsernames = new Set(users.map(user => user.username.toLowerCase()));

    for (const [index, row] of rows.entries()) {
      const email = row.email.trim().toLowerCase();
      if (!email || seenEmails.has(email)) {
        skipped++;
        continue;
      }
      seenEmails.add(email);
      if (users.some(user => user.email.toLowerCase() === email)) {
        skipped++;
        continue;
      }

      try {
        const password = generateTemporaryPassword();
        const baseUsername = email.split('@')[0] || 'student';
        let username = baseUsername;
        let suffix = 2;
        while (reservedUsernames.has(username.toLowerCase())) {
          username = `${baseUsername}${suffix++}`;
        }
        reservedUsernames.add(username.toLowerCase());
        const result = await registerStudent({
          firstName: row.firstName || 'Student',
          lastName: row.lastName || String(index + 1),
          email,
          username,
          password,
          mobile: row.mobile,
          courseEnrolled: row.courseEnrolled,
          instituteCode
        });
        if (!result.success || !result.user) {
          errors.push(`${email}: ${result.message || 'Account creation failed.'}`);
          continue;
        }
        added++;
        credentials.push({
          name: `${result.user.firstName} ${result.user.lastName}`.trim(),
          email: result.user.email,
          username: result.user.username,
          password
        });
      } catch (error) {
        errors.push(`${email}: ${error instanceof Error ? error.message : 'Account creation failed.'}`);
      }
    }

    if (added > 0) {
      logAudit('BULK_STUDENT_IMPORT', instituteCode, `Imported ${added} new student accounts.`);
    }
    return { added, skipped, errors, credentials };
  };

  const assignStudentToBatch = async (
    userId: string,
    instituteCode: string,
    batchName: string
  ): Promise<{ success: boolean; message: string }> => {
    if (currentUser.role !== 'INSTITUTE_ADMIN' || activeContextId !== instituteCode) {
      return { success: false, message: 'Only this institute administrator can assign students.' };
    }

    const student = users.find(user => user.id === userId && user.role === 'STUDENT');
    const hasInstituteMembership = student?.memberships?.some(membership =>
      membership.instituteId === instituteCode && membership.roleInInstitute === 'STUDENT'
    );
    const isInstituteMember = student?.status === 'Active' && (
      hasInstituteMembership
        ? student.memberships?.some(membership =>
            membership.instituteId === instituteCode &&
            membership.roleInInstitute === 'STUDENT' &&
            membership.status === 'Active'
          )
        : student.instituteId === instituteCode
    );
    if (!student || !isInstituteMember) {
      return { success: false, message: 'This student is not a member of the active institute.' };
    }

    const batch = batches.find(
      item => item.instituteId === instituteCode && item.name === batchName && item.status === 'Active'
    );
    if (!batch) {
      return { success: false, message: 'Choose an active batch belonging to this institute.' };
    }

    return requestBackendApi<unknown>(
      `/academic/batches/${encodeURIComponent(batch.id)}/students/${encodeURIComponent(userId)}`,
      { method: 'PUT', headers: { 'X-Institute-Id': instituteCode } }
    ).then(savedBatch => {
      if (!isStoredBatch(savedBatch)) throw new Error('The backend did not return the saved batch.');
      const institute = institutes.find(item => item.code === instituteCode);
      setUsers(prev =>
        prev.map(user => {
          if (user.id !== userId) return user;
          const memberships = [...(user.memberships || [])];
          const membershipIndex = memberships.findIndex(
            item => item.instituteId === instituteCode && item.roleInInstitute === 'STUDENT'
          );
          if (membershipIndex >= 0) {
            memberships[membershipIndex] = { ...memberships[membershipIndex], batch: savedBatch.name };
          } else {
            memberships.push({
              id: `mem-${Date.now()}`,
              instituteId: instituteCode,
              instituteName: institute?.name || instituteCode,
              roleInInstitute: 'STUDENT',
              batch: savedBatch.name,
              joinedAt: new Date().toISOString().slice(0, 10),
              status: 'Active'
            });
          }
          return {
            ...user,
            memberships,
            ...(user.instituteId === instituteCode ? { batch: savedBatch.name } : {})
          };
        })
      );
      setBatches(prev => prev.map(item =>
        item.id === savedBatch.id ? savedBatch : item
      ));
      if (currentUser.id === userId) {
        setCurrentUser(prev => ({ ...prev, batch: savedBatch.name }));
      }
      logAudit('STUDENT_ASSIGNED_TO_BATCH', student.email, `Assigned to ${savedBatch.name}`);
      return { success: true, message: `${student.firstName} assigned to ${savedBatch.name}.` };
    }).catch(error => ({
      success: false,
      message: error instanceof Error ? error.message : 'The student could not be assigned to the batch.'
    }));
  };

  const verifyTutor = (userId: string, verified: boolean) => {
    setUsers(prev => prev.map(u => (u.id === userId ? { ...u, verified } : u)));
    logAudit(verified ? 'TUTOR_VERIFIED' : 'TUTOR_UNVERIFIED', userId, `Tutor verification set to ${verified}`);
  };

  const updateUserProfile = (updates: Partial<User>) => {
    setCurrentUser(prev => ({ ...prev, ...updates }));
    setUsers(prev => prev.map(u => (u.id === currentUser.id ? { ...u, ...updates } : u)));
  };

  const addStudentResume = (resume: Omit<StudentResume, 'id' | 'uploadedAt'>) => {
    const newRes: StudentResume = {
      ...resume,
      id: `res-${Date.now()}`,
      uploadedAt: new Date().toISOString().slice(0, 10)
    };
    const nextResumes = [newRes, ...(currentUser.resumes || [])];
    updateUserProfile({ resumes: nextResumes, resumeFileName: newRes.fileName });
  };

  const enrollInCourse = async (courseId: string): Promise<boolean> => {
    const course = courses.find(item => item.id === courseId);
    if (
      currentUser.role !== 'STUDENT' ||
      !course ||
      course.status !== 'Active' ||
      !isVisibleInScope(course.instituteId, true)
    ) {
      return false;
    }
    if (enrolledCourseIds.includes(courseId)) return true;

    const savedEnrollments = await requestBackendApi<unknown>(
      `/academic/enrollments/${encodeURIComponent(courseId)}`,
      { method: 'POST', headers: { 'X-Institute-Id': activeContextId } }
    );
    if (!Array.isArray(savedEnrollments) ||
        !savedEnrollments.every(id => typeof id === 'string') ||
        !savedEnrollments.includes(courseId)) {
      throw new Error('The backend did not confirm course enrollment.');
    }
    setCourseEnrollmentsByUser(prev => ({
      ...prev,
      [currentUser.id]: savedEnrollments
    }));
    setCourses(prev =>
      prev.map(item =>
        item.id === courseId
          ? { ...item, enrolledStudentsCount: item.enrolledStudentsCount + 1 }
          : item
      )
    );
    return true;
  };

  const toggleLessonCompletion = async (courseId: string, moduleName: string): Promise<void> => {
    const completed = !(completedModulesByCourse[courseId] || []).includes(moduleName);
    const progress = await requestBackendApi<unknown>(
      `/academic/course-progress/${encodeURIComponent(courseId)}`,
      {
        method: 'PUT',
        headers: { 'X-Institute-Id': activeContextId },
        body: JSON.stringify({ moduleName, completed })
      }
    );
    if (!Array.isArray(progress) || !progress.every(row =>
      typeof row === 'object' && row !== null &&
      'courseId' in row && typeof row.courseId === 'string' &&
      'moduleName' in row && typeof row.moduleName === 'string'
    )) {
      throw new Error('The backend returned invalid course progress.');
    }
    setCompletedModulesByCourse(progress.reduce<Record<string, string[]>>((result, row) => {
      const item = row as { courseId: string; moduleName: string };
      result[item.courseId] = [...(result[item.courseId] || []), item.moduleName];
      return result;
    }, {}));
  };

  const scheduleClass = async (data: Partial<OnlineClass>): Promise<{ success: boolean; message: string }> => {
    if (currentUser.role !== 'INSTITUTE_ADMIN' && currentUser.role !== 'TUTOR') {
      return { success: false, message: 'Only institute administrators and tutors can schedule sessions.' };
    }

    const instituteId = activeContextId;
    if (!instituteId || instituteId === 'SYSTEM') {
      return { success: false, message: 'Select an institute or independent workspace before scheduling a session.' };
    }
    if (currentUser.role === 'TUTOR' && currentUser.instituteId !== instituteId &&
      !currentUser.memberships?.some(membership =>
        membership.instituteId === instituteId && membership.roleInInstitute === 'TUTOR' && membership.status === 'Active'
      )) {
      return { success: false, message: 'You are not an active tutor in the selected institute.' };
    }

    const topic = data.topic?.trim();
    const batch = instituteId === 'INDEPENDENT'
      ? undefined
      : batches.find(item => item.instituteId === instituteId && item.name === data.batch && item.status === 'Active');
    const course = courses.find(item => item.instituteId === instituteId && item.id === data.courseId && item.status === 'Active');
    const tutor = users.find(item =>
      item.id === data.tutorId &&
      item.role === 'TUTOR' &&
      item.status === 'Active' &&
      (item.memberships?.some(membership =>
        membership.instituteId === instituteId && membership.roleInInstitute === 'TUTOR'
      )
        ? (item.memberships || []).some(membership =>
            membership.instituteId === instituteId &&
            membership.roleInInstitute === 'TUTOR' &&
            membership.status === 'Active'
          )
        : item.instituteId === instituteId)
    );

    const provider: MeetingProvider = data.meetingPlatform || 'Custom URL';
    const isBuiltInClassroom = provider === 'LearnSphere Live';
    if (!topic || !data.date || !data.time || !data.endTime || (instituteId !== 'INDEPENDENT' && !batch) || !course || !tutor ||
      (!isBuiltInClassroom && !data.meetingLink?.trim())) {
      return { success: false, message: 'Choose a course, batch, tutor, date and session time, and provide a meeting URL.' };
    }
    if (
      batch &&
      !users.some(student =>
        student.role === 'STUDENT' &&
        student.status === 'Active' &&
        ((student.instituteId === instituteId && student.batch === batch.name) ||
          student.memberships?.some(membership =>
            membership.instituteId === instituteId &&
            membership.roleInInstitute === 'STUDENT' &&
            membership.status === 'Active' &&
            membership.batch === batch.name
          ))
      )
    ) {
      return { success: false, message: 'Assign at least one active student to this batch before scheduling a session.' };
    }
    const timeToMinutes = (time: string) => {
      const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(time);
      return match ? Number(match[1]) * 60 + Number(match[2]) : null;
    };
    const startMinutes = timeToMinutes(data.time);
    const endMinutes = timeToMinutes(data.endTime);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(data.date) || !Number.isFinite(Date.parse(`${data.date}T00:00:00`))) {
      return { success: false, message: 'Choose a valid session date.' };
    }
    if (startMinutes === null || endMinutes === null || endMinutes <= startMinutes) {
      return { success: false, message: 'Choose a valid end time after the session start time.' };
    }
    if (currentUser.role === 'TUTOR' && tutor.id !== currentUser.id) {
      return { success: false, message: 'Tutors can only schedule sessions assigned to themselves.' };
    }
    const tutorName = `${tutor.firstName} ${tutor.lastName}`.trim();
    if (
      batch?.assignedCourse &&
      batch.assignedCourse !== course.name &&
      batch.assignedCourse !== course.id
    ) {
      return { success: false, message: 'The selected course is not assigned to this batch.' };
    }
    if (
      currentUser.role === 'TUTOR' &&
      ((batch?.assignedTutor &&
        batch.assignedTutor !== currentUser.id &&
        batch.assignedTutor !== tutorName) ||
        (instituteId === 'INDEPENDENT' &&
          course.tutorId !== currentUser.id &&
          course.tutorName !== tutorName))
    ) {
      return { success: false, message: instituteId === 'INDEPENDENT' ? 'This course is assigned to another tutor.' : 'This batch is assigned to another tutor.' };
    }
    let meetingLink = '';
    if (!isBuiltInClassroom) {
      let meetingUrl: URL;
      try {
        meetingUrl = new URL(data.meetingLink!.trim());
      } catch {
        return { success: false, message: 'Enter a valid HTTPS meeting URL from your meeting provider.' };
      }
      if (meetingUrl.protocol !== 'https:' || !meetingUrl.hostname || meetingUrl.username || meetingUrl.password) {
        return { success: false, message: 'Enter a valid HTTPS meeting URL from your meeting provider.' };
      }
      meetingLink = meetingUrl.toString();
    }

    let newClass: OnlineClass = {
      id: `cls-${Date.now()}`,
      instituteId,
      courseId: course.id,
      courseName: course.name,
      subject: data.subject || course.category,
      batch: batch?.name || (instituteId === 'INDEPENDENT' ? data.batch || 'All' : undefined),
      topic,
      tutorName,
      tutorId: tutor.id,
      date: data.date,
      time: data.time,
      endTime: data.endTime,
      durationMinutes: endMinutes - startMinutes,
      meetingPlatform: provider,
      meetingLink: isBuiltInClassroom ? '' : meetingLink,
      description: data.description || '',
      recurring: data.recurring || 'None',
      classNotes: data.classNotes,
      reminderSent: true,
      status: 'Scheduled'
    };
    if (isBuiltInClassroom) {
      newClass.meetingLink = `/classroom/${newClass.id}`;
      try {
        await requestClassroomApi<OnlineClass>('', {
          method: 'POST',
          body: JSON.stringify({
            classId: newClass.id,
            courseId: newClass.courseId,
            courseName: newClass.courseName,
            topic: newClass.topic,
            batch: newClass.batch || 'All',
            tutorId: newClass.tutorId,
            date: newClass.date,
            time: newClass.time,
            durationMinutes: newClass.durationMinutes
          })
        });
      } catch (error) {
        return {
          success: false,
          message: error instanceof Error ? error.message : 'The classroom could not be registered with the backend.'
        };
      }
    }
    try {
      const persistedClass = await requestBackendApi<unknown>('/classes', {
        method: 'POST',
        headers: { 'X-Institute-Id': instituteId },
        body: JSON.stringify(newClass)
      });
      if (!isStoredClass(persistedClass)) {
        throw new Error('The backend did not return the saved class.');
      }
      newClass = persistedClass;
    } catch (error) {
      return {
        success: false,
        message: error instanceof Error ? error.message : 'The class could not be saved to the backend.'
      };
    }
    setClasses(prev => [newClass, ...prev]);
    setNotifications(prev => [
      {
        id: `not-${Date.now()}`,
        instituteId: newClass.instituteId,
        title: `New Class Scheduled: ${newClass.topic}`,
        message: `${newClass.date} at ${newClass.time} via ${newClass.meetingPlatform}. Reminder enabled for enrolled batch.`,
        type: 'CLASS',
        read: false,
        createdAt: 'Just now'
      },
      ...prev
    ]);
    logAudit('CLASS_SCHEDULED', newClass.topic, `${newClass.meetingPlatform} • ${newClass.date} ${newClass.time}`);
    return { success: true, message: 'Session scheduled successfully.' };
  };

  const updateClassStatus = async (classId: string, updates: Partial<OnlineClass>): Promise<{ success: boolean; message: string }> => {
    const target = classes.find(item => item.id === classId);
    if (
      !target ||
      target.instituteId !== activeContextId ||
      (currentUser.role !== 'INSTITUTE_ADMIN' && !(currentUser.role === 'TUTOR' && target.tutorId === currentUser.id))
    ) {
      console.error(`User ${currentUser.id} is not authorized to update class ${classId}.`);
      return { success: false, message: 'You are not authorized to update this class.' };
    }
    if (target.meetingPlatform === 'LearnSphere Live') {
      try {
        await requestClassroomApi<OnlineClass>(`/${encodeURIComponent(classId)}`, {
          method: 'PATCH',
          body: JSON.stringify({
            status: updates.status,
            date: updates.date,
            time: updates.time,
            durationMinutes: updates.durationMinutes
          })
        });
      } catch (error) {
        return {
          success: false,
          message: error instanceof Error ? error.message : 'The classroom update could not be saved.'
        };
      }
    }
    setClasses(prev => prev.map(c => (c.id === classId ? { ...c, ...updates } : c)));
    logAudit('CLASS_UPDATED', classId, `Updated class fields: ${Object.keys(updates).join(', ')}`);
    return { success: true, message: 'Class updated successfully.' };
  };

  const publishClassRecording = (classId: string, recordingUrl: string): { success: boolean; message: string } => {
    const target = classes.find(item => item.id === classId);
    if (
      !target ||
      target.instituteId !== activeContextId ||
      (currentUser.role !== 'INSTITUTE_ADMIN' && !(currentUser.role === 'TUTOR' && target.tutorId === currentUser.id)) ||
      (currentUser.role === 'INSTITUTE_ADMIN' && currentUser.instituteId !== target.instituteId)
    ) {
      return { success: false, message: 'You are not authorized to publish a recording for this class.' };
    }
    if (target.status !== 'Completed') {
      return { success: false, message: 'Complete the class before publishing its recording.' };
    }

    const normalizedUrl = recordingUrl.trim();
    if (normalizedUrl) {
      if (!isSafeHttpsLink(normalizedUrl)) {
        return { success: false, message: 'Enter a valid HTTPS recording link.' };
      }
      const parsedUrl = new URL(normalizedUrl);
      setClasses(prev => prev.map(item => item.id === classId
        ? { ...item, recordingUrl: parsedUrl.toString(), isRecorded: true }
        : item
      ));
      logAudit('CLASS_RECORDING_PUBLISHED', classId, 'Recording link published to class learners.');
      return { success: true, message: 'Recording link published to students.' };
    }

    setClasses(prev => prev.map(item => item.id === classId
      ? { ...item, recordingUrl: undefined, isRecorded: false }
      : item
    ));
    logAudit('CLASS_RECORDING_REMOVED', classId, 'Recording link removed.');
    return { success: true, message: 'Recording link removed.' };
  };

  const markClassAttendance = (classId: string, studentId: string, studentName: string, status: 'Present' | 'Absent' | 'Joined'): boolean => {
    const target = classes.find(item => item.id === classId);
    const student = users.find(user =>
      user.id === studentId && user.role === 'STUDENT' && user.status === 'Active'
    );
    const membership = student?.memberships?.find(item =>
      item.instituteId === target?.instituteId &&
      item.roleInInstitute === 'STUDENT' &&
      item.status === 'Active'
    );
    const studentBatch = membership?.batch || (student && target && student.instituteId === target.instituteId ? student.batch : undefined);
    const isInTargetBatch = !!student && !!target &&
      (!target.batch || target.batch === 'All' || target.batch === studentBatch);
    const actorIsAuthorized =
      currentUser.role === 'SUPER_ADMIN' ||
      (target?.instituteId === activeContextId && currentUser.role === 'INSTITUTE_ADMIN') ||
      (target?.instituteId === activeContextId && currentUser.role === 'TUTOR' && target.tutorId === currentUser.id) ||
      (target?.instituteId === activeContextId && currentUser.id === studentId && status === 'Joined');
    if (!target || !isInTargetBatch || !actorIsAuthorized || (currentUser.role === 'STUDENT' && status !== 'Joined')) {
      console.error(`User ${currentUser.id} is not authorized to record attendance for class ${classId}.`);
      return false;
    }
    setClasses(prev =>
      prev.map(c => {
        if (c.id !== classId) return c;
        const existing = c.attendance || [];
        const filtered = existing.filter(a => a.studentId !== studentId);
        return {
          ...c,
          attendance: [...filtered, { studentId, studentName, status, joinedAt: new Date().toLocaleTimeString() }]
        };
      })
    );
    return true;
  };

  const addCourse = async (data: Partial<Course>): Promise<Course> => {
    if (currentUser.role === 'STUDENT') {
      throw new Error('Students cannot publish courses.');
    }

    const instituteId = currentUser.role === 'SUPER_ADMIN' ? 'SYSTEM' : activeContextId;
    const institute = institutes.find(item => item.code === instituteId);
    if (instituteId !== 'SYSTEM' && instituteId !== 'INDEPENDENT' && institute?.status !== 'Active') {
      throw new Error('Courses can only be published for an active institute.');
    }
    if (currentUser.role === 'TUTOR' && currentUser.instituteId !== 'INDEPENDENT') {
      throw new Error('Only independent tutors can publish courses. Ask your institute administrator to add one.');
    }

    const newCourse: Course = {
      id: `crs-${Date.now()}`,
      instituteId,
      ownerContext: instituteId === 'SYSTEM' ? 'PLATFORM' : instituteId === 'INDEPENDENT' ? 'INDEPENDENT' : 'INSTITUTE',
      name: data.name || 'New Course',
      code: data.code || `CRS-${Date.now().toString().slice(-4)}`,
      description: data.description || 'Comprehensive curriculum program',
      learningObjectives: data.learningObjectives,
      category: data.category || 'Software Engineering',
      duration: data.duration || '3 Months',
      level: data.level || 'Intermediate',
      tutorName: data.tutorName || `${currentUser.firstName} ${currentUser.lastName}`,
      tutorId: currentUser.id,
      assignedBatch: data.assignedBatch,
      status: 'Active',
      enrolledStudentsCount: 0,
      modules:
        data.modules && data.modules.length > 0
          ? data.modules
          : ['1. Fundamental Architecture', '2. Advanced Core Concepts', '3. Project Capstone'],
      thumbnail: data.thumbnail || 'https://images.unsplash.com/photo-1517694712202-14dd9538aa97?w=600'
    };
    const persistedCourse = await requestBackendApi<unknown>('/courses', {
      method: 'POST',
      headers: { 'X-Institute-Id': instituteId },
      body: JSON.stringify(newCourse)
    });
    if (!isStoredCourseApiRecord(persistedCourse)) {
      throw new Error('The backend did not return the saved course.');
    }
    setCourses(prev => [persistedCourse, ...prev.filter(course => course.id !== persistedCourse.id)]);
    logAudit('COURSE_CREATED', persistedCourse.name, `Scope: ${persistedCourse.instituteId}`);
    return persistedCourse;
  };

  const deleteCourse = (courseId: string) => {
    setCourses(prev => prev.filter(c => c.id !== courseId));
    logAudit('COURSE_DELETED', courseId, 'Course removed');
  };

  const toggleInstituteCoursePermission = (instituteCode: string) => {
    setInstitutes(prev =>
      prev.map(inst => {
        if (inst.code.toUpperCase() === instituteCode.toUpperCase()) {
          return { ...inst, canCreateCourses: !(inst.canCreateCourses ?? true) };
        }
        return inst;
      })
    );
  };

  const uploadMaterial = async (data: Partial<StudyMaterial>): Promise<StudyMaterial> => {
    if (currentUser.role !== 'INSTITUTE_ADMIN' && currentUser.role !== 'TUTOR') {
      throw new Error('Only institute administrators and tutors can publish study materials.');
    }
    const instituteId = activeContextId;
    if (!instituteId || instituteId === 'SYSTEM') {
      throw new Error('Select an institute or independent tutor workspace before publishing materials.');
    }
    if (currentUser.role === 'INSTITUTE_ADMIN' && currentUser.instituteId !== instituteId) {
      throw new Error('You can only publish study materials for your own institute.');
    }
    if (
      currentUser.role === 'TUTOR' &&
      currentUser.instituteId !== instituteId &&
      !currentUser.memberships?.some(membership =>
        membership.instituteId === instituteId &&
        membership.roleInInstitute === 'TUTOR' &&
        membership.status === 'Active'
      )
    ) {
      throw new Error('You are not an active tutor in the selected workspace.');
    }

    const course = courses.find(item =>
      item.id === data.courseId &&
      item.instituteId === instituteId &&
      item.status === 'Active'
    );
    if (!course) {
      throw new Error('Choose an active course in this workspace.');
    }

    const tutorName = `${currentUser.firstName} ${currentUser.lastName}`.trim();
    if (currentUser.role === 'TUTOR') {
      const tutorOwnsCourse = course.tutorId === currentUser.id || course.tutorName === tutorName;
      const tutorHasCourseBatch = batches.some(batch =>
        batch.instituteId === instituteId &&
        batch.status === 'Active' &&
        (batch.assignedCourse === course.id || batch.assignedCourse === course.name) &&
        (batch.assignedTutor === currentUser.id || batch.assignedTutor === tutorName)
      );
      if (!tutorOwnsCourse && !tutorHasCourseBatch) {
        throw new Error('You can only publish materials for courses assigned to you.');
      }
    }

    const selectedBatch = data.batch
      ? batches.find(batch =>
          batch.instituteId === instituteId &&
          batch.status === 'Active' &&
          batch.name === data.batch
        )
      : undefined;
    if (data.batch && !selectedBatch) {
      throw new Error('Choose an active batch in this workspace.');
    }
    if (
      selectedBatch &&
      selectedBatch.assignedCourse !== course.id &&
      selectedBatch.assignedCourse !== course.name
    ) {
      throw new Error('The selected batch is not assigned to the selected course.');
    }
    if (
      currentUser.role === 'TUTOR' &&
      selectedBatch &&
      selectedBatch.assignedTutor !== currentUser.id &&
      selectedBatch.assignedTutor !== tutorName
    ) {
      throw new Error('You can only publish batch materials for batches assigned to you.');
    }

    const title = data.title?.trim();
    const moduleName = data.moduleName?.trim();
    const topicName = data.topicName?.trim();
    if (!title || title.length > 120 || !moduleName || moduleName.length > 100 || !topicName || topicName.length > 100) {
      throw new Error('Enter a title, module, and topic (each within the allowed length).');
    }
    const fileType = data.fileType || 'LINK';
    if (!['PDF', 'DOCX', 'PPT', 'VIDEO', 'ZIP', 'LINK'].includes(fileType)) {
      throw new Error('Choose a supported study material type.');
    }
    const resourceLink = data.fileUrl?.trim() || '';
    if (!isSafeHttpsLink(resourceLink)) {
      throw new Error('Enter a valid HTTPS link to the study material.');
    }

    const newMat: StudyMaterial = {
      id: `mat-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      instituteId,
      courseId: course.id,
      batch: selectedBatch?.name,
      moduleName,
      topicName,
      title,
      fileType,
      fileUrl: new URL(resourceLink).toString(),
      size: 'Shared link',
      createdById: currentUser.id,
      createdAt: new Date().toISOString()
    };
    const persistedMaterial = await requestBackendApi<unknown>('/courses/materials', {
      method: 'POST',
      headers: { 'X-Institute-Id': instituteId },
      body: JSON.stringify(newMat)
    });
    if (!isStoredStudyMaterial(persistedMaterial)) {
      throw new Error('The backend did not return the saved study material.');
    }
    setMaterials(prev => [persistedMaterial, ...prev.filter(material => material.id !== persistedMaterial.id)]);
    logAudit('STUDY_MATERIAL_PUBLISHED', title, `${course.name} · ${selectedBatch?.name || 'All course learners'}`);
    return persistedMaterial;
  };

  const createAssignment = async (data: Partial<Assignment>): Promise<Assignment> => {
    if (currentUser.role !== 'INSTITUTE_ADMIN' && currentUser.role !== 'TUTOR') {
      throw new Error('Only institute administrators and tutors can create assignments.');
    }

    const instituteId = activeContextId;
    if (!instituteId || instituteId === 'SYSTEM') {
      throw new Error('Select an institute context before creating an assignment.');
    }
    if (currentUser.role === 'INSTITUTE_ADMIN' && currentUser.instituteId !== instituteId) {
      throw new Error('You can only create assignments for your own institute.');
    }
    if (
      currentUser.role === 'TUTOR' &&
      currentUser.instituteId !== instituteId &&
      !currentUser.memberships?.some(membership =>
        membership.instituteId === instituteId &&
        membership.roleInInstitute === 'TUTOR' &&
        membership.status === 'Active'
      )
    ) {
      throw new Error('You are not an active tutor in the selected institute.');
    }

    const title = data.title?.trim();
    const topic = data.topic?.trim();
    const description = data.description?.trim();
    const course = courses.find(item =>
      item.instituteId === instituteId &&
      item.status === 'Active' &&
      item.name === data.courseName
    );
    if (!title || !topic || !description) {
      throw new Error('Enter an assignment title, topic, and description.');
    }
    if (!course) {
      throw new Error('Choose an active course owned by this institute.');
    }

    const batch = batches.find(item =>
      item.instituteId === instituteId &&
      item.status === 'Active' &&
      item.name === data.batch
    );
    if (!batch) {
      throw new Error('Choose an active batch in this institute.');
    }
    if (batch.assignedCourse !== course.name && batch.assignedCourse !== course.id) {
      throw new Error('The selected batch is not assigned to the selected course.');
    }
    const batchHasActiveStudents = users.some(student =>
      student.role === 'STUDENT' &&
      student.status === 'Active' &&
      ((student.instituteId === instituteId && student.batch === batch.name) ||
        student.memberships?.some(membership =>
          membership.instituteId === instituteId &&
          membership.roleInInstitute === 'STUDENT' &&
          membership.status === 'Active' &&
          membership.batch === batch.name
        ))
    );
    if (!batchHasActiveStudents) {
      throw new Error('Add at least one active student to the selected batch before creating an assignment.');
    }

    const currentTutorName = `${currentUser.firstName} ${currentUser.lastName}`.trim();
    const batchTutor = users.find(user =>
      user.role === 'TUTOR' &&
      user.status === 'Active' &&
      (user.id === batch.assignedTutor ||
        `${user.firstName} ${user.lastName}`.trim() === batch.assignedTutor) &&
      (user.instituteId === instituteId ||
        user.memberships?.some(membership =>
          membership.instituteId === instituteId &&
          membership.roleInInstitute === 'TUTOR' &&
          membership.status === 'Active'
        ))
    ) || (
      currentUser.role === 'TUTOR' &&
      (batch.assignedTutor === currentUser.id || batch.assignedTutor === currentTutorName)
        ? currentUser
        : undefined
    );
    if (!batchTutor) {
      throw new Error('The selected batch must have an active tutor assigned before creating an assignment.');
    }
    if (currentUser.role === 'TUTOR' && batchTutor.id !== currentUser.id) {
      throw new Error('You can only create assignments for batches assigned to you.');
    }

    const startDate = data.startDate || getLocalDateString();
    const dueDate = data.dueDate?.trim();
    if (!dueDate || Number.isNaN(Date.parse(`${startDate}T00:00:00`)) || Number.isNaN(Date.parse(`${dueDate}T00:00:00`))) {
      throw new Error('Enter valid assignment start and due dates.');
    }
    if (dueDate < startDate) {
      throw new Error('The due date cannot be before the start date.');
    }
    const maxMarks = data.maxMarks ?? 25;
    if (!Number.isInteger(maxMarks) || maxMarks <= 0 || maxMarks > 10000) {
      throw new Error('Maximum marks must be a whole number between 1 and 10,000.');
    }

    const newAsg: Assignment = {
      id: `asg-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      instituteId,
      courseId: course.id,
      title,
      courseName: course.name,
      batch: batch.name,
      tutorId: batchTutor.id,
      tutorName: currentUser.role === 'TUTOR'
        ? `${currentUser.firstName} ${currentUser.lastName}`.trim()
        : `${batchTutor.firstName} ${batchTutor.lastName}`.trim(),
      createdById: currentUser.id,
      topic,
      description,
      instructions: data.instructions?.trim() || undefined,
      startDate,
      dueDate,
      submissionType: data.submissionType || 'GITHUB_REPO',
      allowedFormats: data.allowedFormats || [],
      evaluationMethod: data.evaluationMethod || 'AI-Assisted + Manual',
      latePolicy: data.latePolicy || 'Allowed with 10% Penalty',
      attachmentUrl: data.attachmentUrl?.trim() || undefined,
      attachmentName: data.attachmentName?.trim() || undefined,
      maxMarks,
      submissions: []
    };
    const persistedAssignment = await requestBackendApi<unknown>('/assessments/assignments', {
      method: 'POST',
      headers: { 'X-Institute-Id': instituteId },
      body: JSON.stringify(newAsg)
    });
    if (!isStoredAssignment(persistedAssignment)) {
      throw new Error('The backend did not return the saved assignment.');
    }
    setAssignments(prev => [persistedAssignment, ...prev.filter(item => item.id !== persistedAssignment.id)]);
    logAudit('ASSIGNMENT_CREATED', persistedAssignment.title, `Max marks: ${persistedAssignment.maxMarks}`);
    return persistedAssignment;
  };

  const submitAssignment = async (
    assignmentId: string,
    fileName: string,
    textAnswer?: string,
    extras?: AssignmentSubmitExtras
  ) => {
    const asg = assignments.find(a => a.id === assignmentId);
    if (currentUser.role !== 'STUDENT') {
      throw new Error('Only students can submit assignments.');
    }
    const membership = currentUser.memberships?.find(item =>
      item.instituteId === activeContextId &&
      item.roleInInstitute === 'STUDENT' &&
      item.status === 'Active'
    );
    const studentBatch = membership?.batch ||
      (currentUser.instituteId === activeContextId ? currentUser.batch : undefined);
    if (
      !asg ||
      !isVisibleInScope(asg.instituteId) ||
      (asg.batch && asg.batch !== 'All' && asg.batch !== studentBatch)
    ) {
      throw new Error('This assignment is not available to your institute or batch.');
    }
    const today = getLocalDateString();
    if (asg.startDate && today < asg.startDate) {
      throw new Error(`This assignment opens on ${asg.startDate}.`);
    }
    if (asg.latePolicy === 'Strict Cutoff' && today > asg.dueDate) {
      throw new Error('The due date has passed and late submissions are not allowed.');
    }
    const existingSubmission = asg.submissions.find(submission => submission.studentId === currentUser.id);
    if (existingSubmission && existingSubmission.status !== 'Resubmission Requested') {
      throw new Error('You have already submitted this assignment.');
    }
    const githubInspection = extras?.githubRepoUrl
      ? await inspectGitHubRepo(extras.githubRepoUrl, extras.githubBranch || 'main', extras.githubCommitOrPrUrl)
      : undefined;

    const aiEvaluation = evaluateSubmissionWithAi({
      assignmentTitle: asg?.title || 'Assignment',
      maxMarks: asg?.maxMarks || 25,
      codeContent: extras?.codeContent,
      githubRepoUrl: extras?.githubRepoUrl,
      textAnswer
    });

    const submission: AssignmentSubmission = {
      id: `sub-${Date.now()}`,
      assignmentId,
      studentId: currentUser.id,
      studentName: `${currentUser.firstName} ${currentUser.lastName}`,
      submissionDate: getLocalDateString(),
      submissionType: extras?.submissionType || (extras?.githubRepoUrl ? 'GITHUB_REPO' : extras?.codeContent ? 'ONLINE_CODE' : 'FILE_UPLOAD'),
      fileUrl: extras?.fileUrl,
      fileName,
      githubRepoUrl: extras?.githubRepoUrl,
      githubCommitOrPrUrl: extras?.githubCommitOrPrUrl,
      githubBranch: extras?.githubBranch || 'main',
      externalProjectUrl: extras?.externalProjectUrl,
      codeLanguage: extras?.codeLanguage,
      codeContent: extras?.codeContent,
      textAnswer,
      githubInspection,
      aiEvaluation,
      status: 'Submitted'
    };

    const persistedSubmission = await requestBackendApi<unknown>(
      `/assessments/assignments/${encodeURIComponent(assignmentId)}/submit`,
      {
        method: 'POST',
        headers: { 'X-Institute-Id': activeContextId },
        body: JSON.stringify(submission)
      }
    );
    if (!isStoredAssignmentSubmission(persistedSubmission)) {
      throw new Error('The backend did not return the saved assignment submission.');
    }
    setAssignments(prev =>
      prev.map(a => {
        if (a.id === assignmentId) {
          const filtered = a.submissions.filter(s => s.studentId !== currentUser.id);
          return { ...a, submissions: [...filtered, persistedSubmission] };
        }
        return a;
      })
    );
  };

  const gradeAssignment = async (
    assignmentId: string,
    submissionId: string,
    marks: number,
    remarks: string,
    status: 'Graded' | 'Resubmission Requested' = 'Graded'
  ): Promise<void> => {
    const assignment = assignments.find(item => item.id === assignmentId);
    const tutorName = `${currentUser.firstName} ${currentUser.lastName}`.trim();
    if (
      !assignment ||
      !isVisibleInScope(assignment.instituteId) ||
      (currentUser.role !== 'INSTITUTE_ADMIN' && currentUser.role !== 'TUTOR') ||
      (currentUser.role === 'TUTOR' &&
        (assignment.tutorId ? assignment.tutorId !== currentUser.id : assignment.tutorName !== tutorName))
    ) {
      console.error(`User ${currentUser.id} is not authorized to grade assignment ${assignmentId}.`);
      throw new Error(`User ${currentUser.id} is not authorized to grade assignment ${assignmentId}.`);
    }
    if (!Number.isFinite(marks) || marks < 0 || marks > assignment.maxMarks) {
      console.error(`Invalid marks supplied for assignment ${assignmentId}.`);
      throw new Error(`Invalid marks supplied for assignment ${assignmentId}.`);
    }
    const persistedSubmission = await requestBackendApi<unknown>(
      `/assessments/assignments/${encodeURIComponent(assignmentId)}/grade/${encodeURIComponent(submissionId)}`,
      {
        method: 'POST',
        headers: { 'X-Institute-Id': activeContextId },
        body: JSON.stringify({ marks, remarks, status })
      }
    );
    if (!isStoredAssignmentSubmission(persistedSubmission)) {
      throw new Error('The backend did not return the graded assignment submission.');
    }
    setAssignments(prev =>
      prev.map(asg => {
        if (asg.id === assignmentId) {
          const updatedSubs = asg.submissions.map(s => s.id === submissionId ? persistedSubmission : s);
          return { ...asg, submissions: updatedSubs };
        }
        return asg;
      })
    );
    logAudit('ASSIGNMENT_EVALUATED', submissionId, `Status: ${status}, Marks: ${marks}`);
  };

  const createTest = async (data: Partial<OnlineTest>): Promise<OnlineTest> => {
    if (currentUser.role !== 'INSTITUTE_ADMIN' && currentUser.role !== 'TUTOR') {
      throw new Error('Only institute administrators and tutors can schedule examinations.');
    }
    const instituteId = activeContextId;
    const testName = data.testName?.trim();
    if (!testName || testName.length > 120) {
      throw new Error('Enter an examination title between 1 and 120 characters.');
    }
    const course = courses.find(item =>
      item.id === data.courseId &&
      item.instituteId === instituteId &&
      item.status === 'Active'
    );
    if (!course) {
      throw new Error('Choose an active course in this institute.');
    }
    const batch = batches.find(item =>
      item.instituteId === instituteId &&
      item.status === 'Active' &&
      item.name === data.batch
    );
    if (!batch) {
      throw new Error('Choose an active batch in this institute.');
    }
    if (batch.assignedCourse !== course.name && batch.assignedCourse !== course.id) {
      throw new Error('The selected batch is not assigned to the selected course.');
    }
    const batchHasActiveStudents = users.some(student =>
      student.role === 'STUDENT' &&
      student.status === 'Active' &&
      ((student.instituteId === instituteId && student.batch === batch.name) ||
        student.memberships?.some(membership =>
          membership.instituteId === instituteId &&
          membership.roleInInstitute === 'STUDENT' &&
          membership.status === 'Active' &&
          membership.batch === batch.name
        ))
    );
    if (!batchHasActiveStudents) {
      throw new Error('Add at least one active student to the selected batch before scheduling an examination.');
    }

    const currentTutorName = `${currentUser.firstName} ${currentUser.lastName}`.trim();
    const batchTutor = users.find(user =>
      user.role === 'TUTOR' &&
      user.status === 'Active' &&
      (user.id === batch.assignedTutor ||
        `${user.firstName} ${user.lastName}`.trim() === batch.assignedTutor) &&
      (user.instituteId === instituteId ||
        user.memberships?.some(membership =>
          membership.instituteId === instituteId &&
          membership.roleInInstitute === 'TUTOR' &&
          membership.status === 'Active'
        ))
    ) || (
      currentUser.role === 'TUTOR' &&
      (batch.assignedTutor === currentUser.id || batch.assignedTutor === currentTutorName)
        ? currentUser
        : undefined
    );
    if (!batchTutor) {
      throw new Error('Assign an active tutor to this batch before scheduling an examination.');
    }
    if (currentUser.role === 'TUTOR' && batchTutor.id !== currentUser.id) {
      throw new Error('You can only schedule examinations for batches assigned to you.');
    }

    const requestedQuestions = data.questions || [];
    const requestedQuestionIds = requestedQuestions.map(question => question.id);
    if (requestedQuestionIds.length === 0 || new Set(requestedQuestionIds).size !== requestedQuestionIds.length) {
      throw new Error('Select at least one unique question from the question bank.');
    }
    const selectedQuestions = questionBank.filter(question =>
      requestedQuestionIds.includes(question.id) &&
      (!question.instituteId || question.instituteId === 'SYSTEM' || question.instituteId === instituteId) &&
      (!question.courseId || question.courseId === course.id) &&
      (question.type === 'Multiple Choice' || question.type === 'True/False')
    );
    if (selectedQuestions.length !== requestedQuestionIds.length) {
      throw new Error('Some selected questions are unavailable for this course. Review your question selection.');
    }
    const qList = selectedQuestions.map(question => ({ ...question }));
    const maxMarks = qList.reduce((sum, question) => sum + question.marks, 0);
    const durationMinutes = data.durationMinutes ?? 30;
    if (!Number.isInteger(durationMinutes) || durationMinutes < 5 || durationMinutes > 300) {
      throw new Error('Examination duration must be between 5 and 300 minutes.');
    }
    const startDate = data.startDate || getLocalDateString();
    const endDate = data.endDate || getLocalDateAfterDays(7);
    if (
      Number.isNaN(Date.parse(`${startDate}T00:00:00`)) ||
      Number.isNaN(Date.parse(`${endDate}T00:00:00`)) ||
      endDate < startDate
    ) {
      throw new Error('Enter valid examination dates and ensure the end date is not before the start date.');
    }
    const passingMarks = data.passingMarks ?? Math.ceil(maxMarks * 0.6);
    if (!Number.isInteger(passingMarks) || passingMarks < 0 || passingMarks > maxMarks) {
      throw new Error(`Passing marks must be a whole number between 0 and ${maxMarks}.`);
    }
    const negativeMarkRatio = data.negativeMarkRatio ?? 0.25;
    if (!Number.isFinite(negativeMarkRatio) || negativeMarkRatio < 0 || negativeMarkRatio > 1) {
      throw new Error('Negative marking ratio must be between 0 and 1.');
    }
    const newTest: OnlineTest = {
      id: `tst-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      instituteId,
      courseId: course.id,
      tutorId: batchTutor.id,
      createdById: currentUser.id,
      createdAt: new Date().toISOString(),
      testName,
      courseName: course.name,
      batch: batch.name,
      category: data.category || 'Exam',
      technology: data.technology || course.name,
      durationMinutes,
      totalQuestions: qList.length,
      maximumMarks: maxMarks,
      passingMarks,
      startDate,
      endDate,
      negativeMarking: data.negativeMarking ?? false,
      negativeMarkRatio,
      randomQuestions: data.randomQuestions ?? true,
      randomizeOptions: data.randomizeOptions ?? false,
      publishedResults: false,
      questions: qList
    };
    const persistedTest = await requestBackendApi<unknown>('/assessments/tests', {
      method: 'POST',
      headers: { 'X-Institute-Id': instituteId },
      body: JSON.stringify(newTest)
    });
    if (!isStoredOnlineTest(persistedTest)) {
      throw new Error('The backend did not return the saved examination.');
    }
    setTests(prev => [persistedTest, ...prev.filter(item => item.id !== persistedTest.id)]);
    logAudit('ASSESSMENT_CREATED', persistedTest.testName, `Category: ${persistedTest.category}, Max: ${persistedTest.maximumMarks}`);
    return persistedTest;
  };

  const publishTestResults = (testId: string) => {
    const test = tests.find(item => item.id === testId);
    if (!test || !isVisibleInScope(test.instituteId)) {
      throw new Error('This examination is not available in your institute.');
    }
    if (currentUser.role !== 'INSTITUTE_ADMIN' && currentUser.role !== 'TUTOR') {
      throw new Error('Only institute administrators and tutors can publish results.');
    }
    if (currentUser.role === 'TUTOR' && test.tutorId !== currentUser.id) {
      throw new Error('You can only publish results for examinations assigned to you.');
    }
    if (!testResults.some(result => result.testId === testId)) {
      throw new Error('There are no student attempts to publish results for yet.');
    }
    setTests(prev => prev.map(item => (item.id === testId ? { ...item, publishedResults: true } : item)));
    logAudit('RESULTS_PUBLISHED', testId, 'Exam results published to students');
  };

  const addQuestionToBank = async (q: Omit<TestQuestion, 'id'>): Promise<TestQuestion> => {
    if (currentUser.role !== 'INSTITUTE_ADMIN' && currentUser.role !== 'TUTOR') {
      throw new Error('Only institute administrators and tutors can manage the question bank.');
    }
    const questionText = q.questionText.trim();
    const options = q.options.map(option => option.trim());
    if (!questionText || questionText.length > 2000) {
      throw new Error('Enter a question between 1 and 2,000 characters.');
    }
    if (
      (q.type !== 'Multiple Choice' && q.type !== 'True/False') ||
      options.length < 2 ||
      options.some(option => !option) ||
      new Set(options.map(option => option.toLowerCase())).size !== options.length ||
      !Number.isInteger(q.correctOptionIndex) ||
      q.correctOptionIndex < 0 ||
      q.correctOptionIndex >= options.length
    ) {
      throw new Error('Add distinct answer options and select a valid correct answer.');
    }
    if (!Number.isInteger(q.marks) || q.marks < 1 || q.marks > 1000) {
      throw new Error('Question marks must be a whole number between 1 and 1,000.');
    }
    if (q.courseId) {
      const course = courses.find(item =>
        item.id === q.courseId &&
        item.instituteId === activeContextId &&
        item.status === 'Active'
      );
      if (!course) throw new Error('Choose an active course in this institute.');
      if (currentUser.role === 'TUTOR' && course.tutorId !== currentUser.id &&
        !batches.some(batch =>
          batch.instituteId === activeContextId &&
          (batch.assignedCourse === course.id || batch.assignedCourse === course.name) &&
          (batch.assignedTutor === currentUser.id || batch.assignedTutor === `${currentUser.firstName} ${currentUser.lastName}`.trim())
        )) {
        throw new Error('You can only add questions to courses assigned to you.');
      }
    }
    const question: TestQuestion = {
      ...q,
      id: `qb-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      instituteId: activeContextId,
      createdById: currentUser.id,
      questionText,
      options
    };
    const persistedQuestion = await requestBackendApi<unknown>('/assessments/questions', {
      method: 'POST',
      headers: { 'X-Institute-Id': activeContextId },
      body: JSON.stringify(question)
    });
    if (!isStoredTestQuestion(persistedQuestion)) {
      throw new Error('The backend did not return the saved question.');
    }
    setQuestionBank(prev => [persistedQuestion, ...prev.filter(item => item.id !== persistedQuestion.id)]);
    return persistedQuestion;
  };

  const deleteQuestionFromBank = async (qId: string): Promise<void> => {
    const question = questionBank.find(item => item.id === qId);
    if (
      !question ||
      !question.instituteId ||
      question.instituteId !== activeContextId ||
      (currentUser.role !== 'INSTITUTE_ADMIN' && currentUser.role !== 'TUTOR') ||
      (currentUser.role === 'TUTOR' && question.createdById !== currentUser.id)
    ) {
      throw new Error('You can only remove questions you are authorized to manage.');
    }
    await requestBackendApi<void>(`/assessments/questions/${encodeURIComponent(qId)}`, {
      method: 'DELETE',
      headers: { 'X-Institute-Id': activeContextId }
    });
    setQuestionBank(prev => prev.filter(q => q.id !== qId));
  };

  const saveMockTestAttempt = (attempt: MockTestAttempt) => {
    setMockTestAttempts(prev => [attempt, ...prev]);
  };

  const addBatch = async (
    batch: Omit<Batch, 'id' | 'studentCount'>,
    studentIds: string[]
  ): Promise<{ success: boolean; message: string }> => {
    const individualTutor = currentUser.role === 'TUTOR' &&
      currentUser.instituteId === 'INDEPENDENT' &&
      activeContextId === 'INDEPENDENT' &&
      batch.instituteId === 'INDEPENDENT';
    const instituteAdmin = currentUser.role === 'INSTITUTE_ADMIN' &&
      !!currentUser.instituteId &&
      currentUser.instituteId.toUpperCase() === batch.instituteId.toUpperCase();
    if (!individualTutor && !instituteAdmin) {
      return { success: false, message: 'Only an institute administrator or an independent tutor can create a batch in their workspace.' };
    }

    const selectedIds = [...new Set(studentIds)];
    if (selectedIds.length === 0) {
      return { success: false, message: 'Select at least one active student for the batch.' };
    }
    if (batches.some(item => item.instituteId === batch.instituteId && item.name.toLowerCase() === batch.name.trim().toLowerCase())) {
      return { success: false, message: 'A batch with this name already exists in this institute.' };
    }
    const institute = institutes.find(item => item.code === batch.instituteId);
    if (!individualTutor && (!institute || institute.status !== 'Active')) {
      return { success: false, message: 'Only active institutes can create batches.' };
    }

    const course = courses.find(item =>
      item.instituteId === batch.instituteId &&
      item.name === batch.assignedCourse &&
      item.status === 'Active' &&
      (!individualTutor || item.tutorId === currentUser.id)
    );
    const tutor = individualTutor ? currentUser : users.find(item => {
      if (
        item.role !== 'TUTOR' ||
        item.status !== 'Active' ||
        (item.id !== batch.assignedTutor && `${item.firstName} ${item.lastName}` !== batch.assignedTutor)
      ) return false;
      const membership = item.memberships?.find(member =>
        member.instituteId === batch.instituteId && member.roleInInstitute === 'TUTOR' && member.status === 'Active'
      );
      const hasMembership = item.memberships?.some(member =>
        member.instituteId === batch.instituteId && member.roleInInstitute === 'TUTOR'
      );
      return hasMembership ? !!membership : item.instituteId === batch.instituteId;
    });
    if (!batch.name.trim() || !course || !tutor ||
        (individualTutor && batch.assignedTutor !== currentUser.id)) {
      return { success: false, message: 'Enter a batch name and choose an active institute course and tutor.' };
    }

    const selectedStudents = selectedIds.map(id => users.find(user => {
      if (user.id !== id || user.role !== 'STUDENT' || user.status !== 'Active') return false;
      const hasMembership = user.memberships?.some(member =>
        member.instituteId === batch.instituteId && member.roleInInstitute === 'STUDENT'
      );
      return individualTutor
        ? user.instituteId === 'INDEPENDENT'
        : hasMembership
        ? !!user.memberships?.some(member =>
            member.instituteId === batch.instituteId &&
            member.roleInInstitute === 'STUDENT' &&
            member.status === 'Active'
          )
        : user.instituteId === batch.instituteId;
    }));
    if (selectedStudents.some(student => !student)) {
      return { success: false, message: 'Every selected student must be an active student in this institute.' };
    }
    const savedBatchValue = await requestBackendApi<unknown>('/academic/batches', {
      method: 'POST',
      headers: { 'X-Institute-Id': batch.instituteId },
      body: JSON.stringify({
        name: batch.name.trim(),
        academicYear: batch.academicYear,
        courseId: course.id,
        tutorId: tutor.id,
        studentIds: selectedIds
      })
    });
    if (!isStoredBatch(savedBatchValue)) {
      throw new Error('The backend did not return the saved batch.');
    }
    const newBatch = savedBatchValue;
    const selectedStudentIdSet = new Set(selectedIds);
    setUsers(prev => prev.map(student => {
      if (!selectedStudentIdSet.has(student.id)) return student;
      if (individualTutor) {
        return { ...student, batch: newBatch.name };
      }
      const membershipIndex = student.memberships?.findIndex(member =>
        member.instituteId === batch.instituteId && member.roleInInstitute === 'STUDENT'
      ) ?? -1;
      const memberships = [...(student.memberships || [])];
      const updatedMembership = {
        id: `mem-${Date.now()}-${student.id}`,
        instituteId: batch.instituteId,
        instituteName: institute?.name || batch.instituteId,
        roleInInstitute: 'STUDENT' as const,
        batch: newBatch.name,
        joinedAt: new Date().toISOString().slice(0, 10),
        status: 'Active' as const
      };
      if (membershipIndex >= 0) {
        memberships[membershipIndex] = {
          ...memberships[membershipIndex],
          batch: newBatch.name,
          status: 'Active'
        };
      }
      else memberships.push(updatedMembership);
      return {
        ...student,
        memberships,
        ...(student.instituteId === batch.instituteId ? { batch: newBatch.name } : {})
      };
    }));
    setBatches(prev => [newBatch, ...prev.filter(item => item.id !== newBatch.id)]);
    logAudit('BATCH_CREATED', newBatch.name, `Course: ${course.name}; tutor: ${batch.assignedTutor}; students: ${selectedIds.length}`);
    return { success: true, message: `Batch created with ${selectedIds.length} student${selectedIds.length === 1 ? '' : 's'}.` };
  };

  const executeCode = async (
    problemId: string,
    language: string,
    sourceCode: string,
    customInput?: string,
    action: 'RUN' | 'SUBMIT' = 'SUBMIT'
  ): Promise<CodeExecutionResult> => {
    const response = await fetch('/api/codelab/execute', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        problemId,
        action,
        language,
        sourceCode,
        customInput: customInput || ''
      })
    });

    let responseBody: unknown;
    try {
      responseBody = await response.json();
    } catch {
      throw new Error('CodeLab returned an invalid response.');
    }

    if (!response.ok) {
      const message =
        responseBody && typeof responseBody === 'object' && 'error' in responseBody &&
        typeof responseBody.error === 'string'
          ? responseBody.error
          : `CodeLab execution failed with HTTP ${response.status}.`;
      throw new Error(message);
    }

    const data = responseBody as CodeExecutionResult;
    if (!data || !Array.isArray(data.testCaseResults) || typeof data.status !== 'string') {
      throw new Error('CodeLab returned an incomplete execution result.');
    }

    if (action === 'SUBMIT' && data.totalTestCases > 0) {
      const submissionStatus = data.status;
      if (
        submissionStatus !== 'PASSED' &&
        submissionStatus !== 'FAILED' &&
        submissionStatus !== 'COMPILATION_ERROR'
      ) {
        throw new Error('CodeLab returned an invalid grading status.');
      }
      const savedSubmission = await requestBackendApi<unknown>('/compiler/submissions', {
        method: 'POST',
        body: JSON.stringify({ problemId, language, sourceCode, result: data })
      });
      if (!isStoredCodeSubmission(savedSubmission)) {
        throw new Error('The backend did not return the saved coding submission.');
      }
      setSubmissions(prev => [savedSubmission, ...prev.filter(item => item.id !== savedSubmission.id)]);
    }
    return data;
  };

  const addPracticeProblem = async (problem: PracticeProblem): Promise<PracticeProblem> => {
    const savedProblem = await requestBackendApi<unknown>('/compiler/problems', {
      method: 'POST',
      body: JSON.stringify(problem)
    });
    if (!isStoredPracticeProblem(savedProblem)) {
      throw new Error('The backend did not return the saved coding challenge.');
    }
    setProblems(prev => [savedProblem, ...prev.filter(item => item.id !== savedProblem.id)]);
    return savedProblem;
  };

  const deletePracticeProblem = async (problemId: string): Promise<void> => {
    await requestBackendApi<void>(`/compiler/problems/${encodeURIComponent(problemId)}`, { method: 'DELETE' });
    setProblems(prev => prev.filter(problem => problem.id !== problemId));
  };

  const submitTest = async (testId: string, answers: Record<string, number>, timeTakenSeconds = 320): Promise<TestResult> => {
    const test = tests.find(t => t.id === testId);
    if (currentUser.role !== 'STUDENT') {
      throw new Error('Only students can submit an examination.');
    }
    const membership = currentUser.memberships?.find(item =>
      item.instituteId === activeContextId &&
      item.roleInInstitute === 'STUDENT' &&
      item.status === 'Active'
    );
    const batchName = membership?.batch ||
      (currentUser.instituteId === activeContextId ? currentUser.batch : undefined);
    if (
      !test ||
      !isVisibleInScope(test.instituteId) ||
      (test.batch && test.batch !== 'All' && test.batch !== batchName)
    ) {
      throw new Error('This examination is not assigned to your institute or batch.');
    }
    const today = getLocalDateString();
    if (test.startDate && today < test.startDate) {
      throw new Error(`This examination opens on ${test.startDate}.`);
    }
    if (test.endDate && today > test.endDate) {
      throw new Error('The examination window has closed.');
    }
    if (testResults.some(result => result.testId === testId && result.studentId === currentUser.id)) {
      throw new Error('You have already submitted this examination.');
    }
    const questionIds = new Set(test.questions.map(question => question.id));
    if (Object.entries(answers).some(([questionId, answerIndex]) =>
      !questionIds.has(questionId) ||
      !Number.isInteger(answerIndex) ||
      answerIndex < 0 ||
      !test.questions.some(question => question.id === questionId && answerIndex < question.options.length)
    )) {
      throw new Error('The submitted answers do not match this examination.');
    }
    if (!Number.isFinite(timeTakenSeconds) || timeTakenSeconds < 0) {
      throw new Error('The recorded examination time is invalid.');
    }
    let unattempted = 0;
    const topicMap: Record<string, { correct: number; total: number }> = {};

    test.questions.forEach(q => {
      const topic = q.topic || test.technology || 'General';
      if (!topicMap[topic]) topicMap[topic] = { correct: 0, total: 0 };
      topicMap[topic].total += 1;

      if (answers[q.id] === undefined) {
        unattempted++;
      } else if (answers[q.id] === q.correctOptionIndex) {
        topicMap[topic].correct += 1;
      }
    });
    const savedResult = await requestBackendApi<unknown>(
      `/assessments/tests/${encodeURIComponent(testId)}/submit`,
      {
        method: 'POST',
        headers: { 'X-Institute-Id': activeContextId },
        body: JSON.stringify({ answers })
      }
    );
    if (!isStoredTestResult(savedResult)) {
      throw new Error('The backend did not return the saved examination result.');
    }
    const result: TestResult = {
      ...savedResult,
      instituteId: test.instituteId,
      courseId: test.courseId,
      batch: test.batch,
      testName: test.testName,
      unattemptedCount: unattempted,
      timeTakenSeconds,
      answers: { ...answers },
      topicBreakdown: Object.entries(topicMap).map(([topic, val]) => ({ topic, ...val })),
      attemptedAt: new Date().toISOString()
    };
    setLastTestResult(result);
    setTestResults(prev => mergeById(prev, [result]));
    return result;
  };

  const startAiInterview = async (
    type: string,
    technology: string,
    difficulty: string,
    options?: StartInterviewOptions
  ): Promise<AiInterviewSession> => {
    if (currentUser.role !== 'STUDENT') {
      throw new Error('Only students can start an interview session.');
    }
    const jobRole = options?.jobRole || `${technology} Developer`;
    const experienceLevel = options?.experienceLevel || 'Fresher (0-1 yr)';
    const questionCount = options?.questionCount || 5;
    const durationMinutes = options?.durationMinutes || 20;
    const interviewMode = options?.interviewMode || 'VOICE_AND_TEXT';

    const questions = generateInterviewQuestions({
      interviewType: type,
      technology,
      jobRole,
      experienceLevel,
      difficulty,
      count: questionCount
    });

    const session: AiInterviewSession = {
      id: `intv-${Date.now()}`,
      instituteId: activeContextId,
      studentId: currentUser.id,
      studentName: `${currentUser.firstName} ${currentUser.lastName}`,
      jobRole,
      experienceLevel,
      interviewMode,
      durationMinutes,
      targetQuestionCount: questionCount,
      interviewType: type,
      technology,
      difficulty,
      status: 'In_Progress',
      currentQuestionIndex: 0,
      startedAt: new Date().toISOString(),
      questions
    };
    const savedSession = await requestBackendApi<unknown>('/ai-interview/sessions', {
      method: 'POST',
      headers: { 'X-Institute-Id': activeContextId },
      body: JSON.stringify(session)
    });
    if (!isStoredInterviewSession(savedSession)) {
      throw new Error('The backend did not return the saved interview session.');
    }
    setActiveInterview(savedSession);
    return savedSession;
  };

  const answerAiQuestion = async (questionId: string, answer: string, audioTranscript?: string): Promise<AiInterviewSession> => {
    if (!activeInterview) throw new Error('No active interview');

    const currentQ = activeInterview.questions[activeInterview.currentQuestionIndex];
    if (!currentQ || currentQ.id !== questionId) {
      throw new Error('That response does not match the current interview question.');
    }
    if (!answer.trim()) {
      throw new Error('Submit a response before continuing the interview.');
    }
    const allowFollowUp =
      activeInterview.questions.length < (activeInterview.targetQuestionCount || 5) + 2;

    const evalRes = evaluateAnswerAndGenerateFollowUp(
      currentQ,
      answer.trim(),
      activeInterview.technology,
      allowFollowUp
    );

    let updatedQuestions = activeInterview.questions.map(q =>
      q.id === questionId
        ? {
            ...q,
            studentResponse: answer.trim(),
            audioTranscript: audioTranscript?.trim() || answer.trim(),
            responseScore: evalRes.score,
            feedback: evalRes.feedback
          }
        : q
    );

    const nextIndex = activeInterview.currentQuestionIndex + 1;
    if (evalRes.followUpQuestion) {
      updatedQuestions = [
        ...updatedQuestions.slice(0, nextIndex),
        evalRes.followUpQuestion,
        ...updatedQuestions.slice(nextIndex)
      ].map((q, idx) => ({ ...q, order: idx + 1 }));
    }

    const isDone = nextIndex >= updatedQuestions.length;
    const isNonTech = activeInterview.interviewType.toLowerCase().includes('hr') || activeInterview.interviewType.toLowerCase().includes('non-technical');

    const report = isDone
      ? buildDetailedInterviewReport({
          candidateName: activeInterview.studentName,
          jobRole: activeInterview.jobRole || `${activeInterview.technology} Developer`,
          experienceLevel: activeInterview.experienceLevel || 'Fresher',
          technology: activeInterview.technology,
          interviewType: activeInterview.interviewType,
          difficulty: activeInterview.difficulty,
          durationMinutes: getElapsedInterviewMinutes(activeInterview),
          questions: updatedQuestions,
          weights: isNonTech ? DEFAULT_NON_TECH_RUBRIC : DEFAULT_TECHNICAL_RUBRIC
        })
      : undefined;

    const updatedSession: AiInterviewSession = {
      ...activeInterview,
      currentQuestionIndex: nextIndex,
      status: isDone ? 'Completed' : 'In_Progress',
      questions: updatedQuestions,
      report
    };

    const savedSessionValue = await requestBackendApi<unknown>(
      `/ai-interview/sessions/${encodeURIComponent(updatedSession.id)}`,
      {
        method: 'PUT',
        headers: { 'X-Institute-Id': activeContextId },
        body: JSON.stringify(updatedSession)
      }
    );
    if (!isStoredInterviewSession(savedSessionValue)) {
      throw new Error('The backend did not return the updated interview session.');
    }
    setActiveInterview(savedSessionValue);
    if (isDone) setInterviewHistory(prev => mergeById(prev, [savedSessionValue]));
    return savedSessionValue;
  };

  const finishAiInterviewEarly = async (): Promise<AiInterviewSession> => {
    if (!activeInterview) throw new Error('No active interview');
    const isNonTech = activeInterview.interviewType.toLowerCase().includes('hr') || activeInterview.interviewType.toLowerCase().includes('non-technical');
    const report = buildDetailedInterviewReport({
      candidateName: activeInterview.studentName,
      jobRole: activeInterview.jobRole || `${activeInterview.technology} Developer`,
      experienceLevel: activeInterview.experienceLevel || 'Fresher',
      technology: activeInterview.technology,
      interviewType: activeInterview.interviewType,
      difficulty: activeInterview.difficulty,
      durationMinutes: getElapsedInterviewMinutes(activeInterview),
      questions: activeInterview.questions,
      weights: isNonTech ? DEFAULT_NON_TECH_RUBRIC : DEFAULT_TECHNICAL_RUBRIC
    });

    const finishedSession: AiInterviewSession = {
      ...activeInterview,
      status: 'Completed',
      currentQuestionIndex: activeInterview.questions.length,
      report
    };
    const savedSessionValue = await requestBackendApi<unknown>(
      `/ai-interview/sessions/${encodeURIComponent(finishedSession.id)}`,
      {
        method: 'PUT',
        headers: { 'X-Institute-Id': activeContextId },
        body: JSON.stringify(finishedSession)
      }
    );
    if (!isStoredInterviewSession(savedSessionValue)) {
      throw new Error('The backend did not return the completed interview session.');
    }
    setActiveInterview(savedSessionValue);
    setInterviewHistory(prev => mergeById(prev, [savedSessionValue]));
    return savedSessionValue;
  };

  const resetActiveInterview = () => setActiveInterview(null);

  const createJobOpening = (
    job: Omit<JobOpening, 'id' | 'postedAt' | 'status' | 'postedBy' | 'instituteId' | 'createdById'>
  ): JobOpening => {
    if (!['INSTITUTE_ADMIN', 'TUTOR', 'SUPER_ADMIN'].includes(currentUser.role)) {
      throw new Error('Only staff can publish job openings.');
    }
    if (currentUser.role === 'INSTITUTE_ADMIN' && currentUser.instituteId !== activeContextId) {
      throw new Error('You can only publish job openings for your own institute.');
    }
    if (
      currentUser.role === 'TUTOR' &&
      currentUser.instituteId !== activeContextId &&
      !currentUser.memberships?.some(membership =>
        membership.instituteId === activeContextId &&
        membership.roleInInstitute === 'TUTOR' &&
        membership.status === 'Active'
      )
    ) {
      throw new Error('You are not an active tutor in the selected workspace.');
    }
    if (currentUser.role !== 'SUPER_ADMIN' && (!activeContextId || activeContextId === 'SYSTEM')) {
      throw new Error('Select an institute or independent tutor workspace before publishing a job.');
    }

    const companyName = job.companyName.trim();
    const jobTitle = job.jobTitle.trim();
    const deadline = job.deadline.trim();
    if (!companyName || !jobTitle || !job.description.trim() || !job.category.trim() || !job.location.trim()) {
      throw new Error('Complete the company, role, category, location, and description fields.');
    }
    if (
      !job.experienceRequired.trim() ||
      !job.qualification.trim() ||
      !job.salaryRange.trim() ||
      !job.eligibilityCriteria.trim() ||
      !job.applicationInstructions.trim() ||
      job.requiredTechnologies.length === 0 ||
      job.requiredSkills.length === 0
    ) {
      throw new Error('Complete the experience, qualification, compensation, eligibility, instructions, and skill fields.');
    }
    if (!Number.isInteger(job.vacancies) || job.vacancies < 1) {
      throw new Error('Vacancies must be a whole number greater than zero.');
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(deadline) || Number.isNaN(Date.parse(`${deadline}T00:00:00`))) {
      throw new Error('Enter a valid application deadline.');
    }
    if (deadline < getLocalDateString()) {
      throw new Error('The application deadline cannot be in the past.');
    }

    const created: JobOpening = {
      ...job,
      id: `job-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      companyName,
      jobTitle,
      deadline,
      description: job.description.trim(),
      requiredTechnologies: [...new Set(job.requiredTechnologies.map(item => item.trim()).filter(Boolean))],
      requiredSkills: [...new Set(job.requiredSkills.map(item => item.trim()).filter(Boolean))],
      instituteId: currentUser.role === 'SUPER_ADMIN' ? undefined : activeContextId,
      createdById: currentUser.id,
      status: 'Active',
      postedBy: `${currentUser.firstName} ${currentUser.lastName}`,
      postedAt: getLocalDateString()
    };
    setJobOpenings(prev => [created, ...prev]);
    logAudit('JOB_OPENING_CREATED', `${created.companyName} - ${created.jobTitle}`, `Vacancies: ${created.vacancies}`);
    return created;
  };

  const toggleJobStatus = (jobId: string) => {
    if (!['INSTITUTE_ADMIN', 'TUTOR', 'SUPER_ADMIN'].includes(currentUser.role)) {
      throw new Error('Only staff can manage job openings.');
    }
    const target = jobOpenings.find(job => job.id === jobId);
    if (!target) throw new Error('Job opening not found.');
    if (currentUser.role !== 'SUPER_ADMIN' && target.instituteId !== activeContextId) {
      throw new Error('You can only manage job openings for your current workspace.');
    }
    if (target.status === 'Closed' && target.deadline < getLocalDateString()) {
      throw new Error('An expired job opening cannot be reopened.');
    }
    setJobOpenings(prev =>
      prev.map(job => (job.id === jobId ? { ...job, status: job.status === 'Active' ? 'Closed' : 'Active' } : job))
    );
    logAudit('JOB_OPENING_STATUS_UPDATED', target.jobTitle, `Status changed to ${target.status === 'Active' ? 'Closed' : 'Active'}`);
  };

  const applyForJob = (jobId: string, resumeFileName: string, coverNote?: string) => {
    if (currentUser.role !== 'STUDENT') {
      return { success: false, message: 'Only students can apply for job openings.' };
    }
    const job = jobOpenings.find(j => j.id === jobId);
    if (!job) return { success: false, message: 'Job opening not found.' };
    if (job.instituteId && job.instituteId !== activeContextId) {
      return { success: false, message: 'This job opening is not available in your current workspace.' };
    }
    if (job.status !== 'Active' || job.deadline < getLocalDateString()) {
      return { success: false, message: 'This job opening is no longer accepting applications.' };
    }

    const dup = jobApplications.find(a => a.jobId === jobId && a.studentId === currentUser.id && a.status !== 'WITHDRAWN');
    if (dup) return { success: false, message: 'You have already applied to this role.' };

    const userSkills = (currentUser.skills || []).map(s => s.toLowerCase());
    const reqSkills = job.requiredSkills || [];
    const matched = reqSkills.filter(s => userSkills.some(us => us.includes(s.toLowerCase()) || s.toLowerCase().includes(us)));
    const matchScore = reqSkills.length > 0 ? Math.max(58, Math.min(98, Math.round((matched.length / reqSkills.length) * 100))) : 80;

    const app: JobApplication = {
      id: `app-${Date.now()}`,
      jobId,
      companyName: job.companyName,
      jobTitle: job.jobTitle,
      studentId: currentUser.id,
      studentName: `${currentUser.firstName} ${currentUser.lastName}`,
      studentEmail: currentUser.email,
      instituteId: activeContextId,
      appliedAt: new Date().toISOString().slice(0, 10),
      resumeFileName,
      coverNote,
      matchScore,
      status: 'APPLIED',
      statusHistory: [
        { status: 'APPLIED', updatedAt: new Date().toISOString().replace('T', ' ').slice(0, 16), note: 'Application submitted via IntelSkill Career Portal' }
      ]
    };
    setJobApplications(prev => [app, ...prev]);
    logAudit('JOB_APPLIED', `${job.companyName} - ${job.jobTitle}`, `Applicant: ${app.studentName} (${matchScore}% match)`);
    return { success: true, message: 'Application submitted successfully!', application: app };
  };

  const updateJobApplicationStatus = (
    appId: string,
    status: JobApplicationStatus,
    note?: string,
    interviewDate?: string,
    recruiterFeedback?: string
  ) => {
    setJobApplications(prev =>
      prev.map(app => {
        if (app.id !== appId) return app;
        return {
          ...app,
          status,
          interviewDate: interviewDate ?? app.interviewDate,
          recruiterFeedback: recruiterFeedback ?? app.recruiterFeedback,
          statusHistory: [
            ...app.statusHistory,
            {
              status,
              updatedAt: new Date().toISOString().replace('T', ' ').slice(0, 16),
              note: note || `Status updated to ${status}`
            }
          ]
        };
      })
    );
    logAudit('APPLICATION_STATUS_UPDATED', appId, `New status: ${status}`);
  };

  const createSupportTicket = (ticket: { subject: string; category: SupportTicket['category']; priority: SupportTicket['priority']; message: string }) => {
    const newTkt: SupportTicket = {
      id: `tkt-${Date.now()}`,
      userId: currentUser.id,
      userName: `${currentUser.firstName} ${currentUser.lastName}`,
      role: currentUser.role,
      instituteId: activeContextId,
      status: 'Open',
      createdAt: new Date().toISOString().slice(0, 10),
      ...ticket
    };
    setSupportTickets(prev => [newTkt, ...prev]);
  };

  const updateTicketStatus = (ticketId: string, status: SupportTicket['status']) => {
    setSupportTickets(prev => prev.map(t => (t.id === ticketId ? { ...t, status } : t)));
  };

  const markNotificationRead = (id: string) => {
    setNotifications(prev => prev.map(n => (n.id === id ? { ...n, read: true } : n)));
  };

  const fetchSubmissions = async (): Promise<CodeSubmission[]> => {
    const records = await requestBackendApi<unknown>('/compiler/submissions', { method: 'GET' });
    if (!Array.isArray(records) || !records.every(isStoredCodeSubmission)) {
      throw new Error('The backend returned an invalid coding submission list.');
    }
    setSubmissions(records);
    return records;
  };

  return (
    <LMSContext.Provider
      value={{
        currentUser,
        currentInstitute,
        activeContextId,
        institutes,
        users,
        batches: batches.filter(b => currentUser.role === 'SUPER_ADMIN' || b.instituteId === activeContextId),
        courses: courses.filter(c => isVisibleInScope(c.instituteId, true)),
        allCourses: courses,
        enrolledCourseIds,
        completedModulesByCourse,
        classes: visibleClasses,
        materials: visibleMaterials,
        assignments: visibleAssignments,
        questionBank: visibleQuestionBank,
        tests: testsForContext,
        testResults: visibleTestResults,
        mockTestAttempts,
        problems,
        lastTestResult,
        activeInterview,
        interviewHistory,
        jobOpenings,
        jobApplications,
        subscriptionPlans,
        supportTickets,
        auditLogs,
        notifications: notifications.filter(n => currentUser.role === 'SUPER_ADMIN' || n.instituteId === activeContextId || n.userId === currentUser.id),
        isLoggedIn,
        loginUser,
        logoutUser,
        changePassword,
        setCurrentInstituteCode,
        switchMembershipContext,
        registerInstitute,
        provisionInstitute,
        approveOrRejectInstitute,
        registerStudent,
        registerTutor,
        inviteUserToInstitute,
        respondToInvitation,
        bulkImportStudents,
        assignStudentToBatch,
        verifyTutor,
        updateUserProfile,
        addStudentResume,
        enrollInCourse,
        toggleLessonCompletion,
        scheduleClass,
        updateClassStatus,
        publishClassRecording,
        markClassAttendance,
        addCourse,
        deleteCourse,
        toggleInstituteCoursePermission,
        uploadMaterial,
        createAssignment,
        createTest,
        publishTestResults,
        addQuestionToBank,
        deleteQuestionFromBank,
        saveMockTestAttempt,
        addBatch,
        toggleInstituteStatus,
        toggleUserStatus,
        resetUserPassword,
        deleteUser,
        removeUsersFromInstitute,
        submitAssignment,
        gradeAssignment,
        executeCode,
        addPracticeProblem,
        deletePracticeProblem,
        submitTest,
        startAiInterview,
        answerAiQuestion,
        finishAiInterviewEarly,
        resetActiveInterview,
        createJobOpening,
        toggleJobStatus,
        applyForJob,
        updateJobApplicationStatus,
        createSupportTicket,
        updateTicketStatus,
        markNotificationRead,
        logAudit,
        submissions,
        fetchSubmissions
      }}
    >
      {children}
    </LMSContext.Provider>
  );
}

export function useLMS() {
  const context = useContext(LMSContext);
  if (!context) {
    throw new Error('useLMS must be used within an LMSProvider');
  }
  return context;
}
