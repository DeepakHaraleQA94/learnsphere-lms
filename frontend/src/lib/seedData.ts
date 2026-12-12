import {
  AiInterviewSession,
  Assignment,
  AuditLogEntry,
  Batch,
  Course,
  Institute,
  JobApplication,
  JobOpening,
  NotificationItem,
  OnlineClass,
  OnlineTest,
  PracticeProblem,
  StudyMaterial,
  SubscriptionPlan,
  SupportTicket,
  TestQuestion,
  User
} from '@/types';

export const INITIAL_INSTITUTES: Institute[] = [];
export const INITIAL_USERS: User[] = [];
export const INITIAL_BATCHES: Batch[] = [];
export const INITIAL_COURSES: Course[] = [];
export const INITIAL_CLASSES: OnlineClass[] = [];
export const INITIAL_MATERIALS: StudyMaterial[] = [];
export const INITIAL_ASSIGNMENTS: Assignment[] = [];
export const INITIAL_QUESTION_BANK: TestQuestion[] = [];
export const INITIAL_TESTS: OnlineTest[] = [];
export const INITIAL_PROBLEMS: PracticeProblem[] = [];
export const INITIAL_JOBS: JobOpening[] = [];
export const INITIAL_JOB_APPLICATIONS: JobApplication[] = [];
export const INITIAL_SUBSCRIPTION_PLANS: SubscriptionPlan[] = [];
export const INITIAL_SUPPORT_TICKETS: SupportTicket[] = [];
export const INITIAL_AUDIT_LOGS: AuditLogEntry[] = [];
export const INITIAL_NOTIFICATIONS: NotificationItem[] = [];
export const INITIAL_INTERVIEW_HISTORY: AiInterviewSession[] = [];
