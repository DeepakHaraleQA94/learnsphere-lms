export type UserRole = 'SUPER_ADMIN' | 'INSTITUTE_ADMIN' | 'TUTOR' | 'STUDENT';

export type AccountContextType = 'INDEPENDENT' | 'INSTITUTE_LINKED';

export interface InstituteMembership {
  id: string;
  instituteId: string; // Institute code e.g. 'ABC001'
  instituteName: string;
  roleInInstitute: 'STUDENT' | 'TUTOR' | 'INSTITUTE_ADMIN';
  batch?: string;
  subjects?: string[];
  joinedAt: string;
  status: 'Active' | 'Invited' | 'Pending' | 'Suspended';
}

export interface StudentResume {
  id: string;
  title: string;
  fileName: string;
  uploadedAt: string;
  skills: string[];
  summary?: string;
  isDefault?: boolean;
}

export interface User {
  id: string;
  instituteId: string; // Active scope ('SYSTEM' | 'INDEPENDENT' | institute code)
  accountType?: AccountContextType;
  memberships?: InstituteMembership[];
  role: UserRole;
  firstName: string;
  lastName: string;
  email: string;
  password?: string;
  mobile: string;
  username: string;
  qualification?: string;
  specialization?: string;
  experience?: string;
  skills?: string[];
  technologies?: string[];
  courseEnrolled?: string;
  batch?: string;
  collegeName?: string;
  githubUrl?: string;
  linkedinUrl?: string;
  portfolioUrl?: string;
  resumeFileName?: string;
  resumes?: StudentResume[];
  availability?: string;
  verified?: boolean;
  avatar?: string;
  status: 'Active' | 'Inactive' | 'Pending' | 'Suspended';
}

export interface Institute {
  id: string;
  name: string;
  code: string;
  type: string;
  email: string;
  mobile: string;
  city: string;
  state: string;
  adminName: string;
  adminEmail: string;
  plan: string;
  startDate: string;
  endDate: string;
  status: 'Active' | 'Inactive' | 'Pending' | 'Suspended';
  studentsCount: number;
  tutorsCount: number;
  coursesCount: number;
  studentQuota?: number;
  tutorQuota?: number;
  schema?: string;
  canCreateCourses?: boolean;
  tutorCourseCreationAllowed?: boolean;
}

export interface Batch {
  id: string;
  instituteId: string;
  name: string;
  academicYear: string;
  assignedCourse: string;
  assignedTutor: string;
  studentCount: number;
  status: 'Active' | 'Completed';
}

export interface Course {
  id: string;
  instituteId: string; // 'INDEPENDENT' | 'SYSTEM' | institute code
  ownerContext?: 'INSTITUTE' | 'INDEPENDENT' | 'PLATFORM';
  name: string;
  code: string;
  description: string;
  learningObjectives?: string[];
  category: string;
  duration: string;
  level: string;
  tutorName: string;
  tutorId?: string;
  assignedBatch?: string;
  startDate?: string;
  endDate?: string;
  thumbnail: string;
  status: 'Active' | 'Archived' | 'Draft';
  modules: string[];
  enrolledStudentsCount: number;
  externalResources?: { title: string; url: string }[];
}

export interface StudyMaterial {
  id: string;
  instituteId: string;
  courseId: string;
  batch?: string;
  moduleName: string;
  topicName: string;
  title: string;
  fileType: 'PDF' | 'DOCX' | 'PPT' | 'VIDEO' | 'ZIP' | 'LINK';
  fileUrl: string;
  size: string;
  createdById?: string;
  createdAt?: string;
}

export type MeetingProvider = 'Google Meet' | 'Zoom' | 'Microsoft Teams' | 'Custom URL' | 'LearnSphere Live';

export interface ClassroomJoinCredentials {
  serverUrl: string;
  token: string;
  roomName: string;
  isInstructor: boolean;
  recordingStatus: 'NONE' | 'STARTING' | 'RECORDING' | 'PROCESSING' | 'READY' | 'FAILED';
}

export interface ClassroomRecordingStatus {
  status: 'NONE' | 'STARTING' | 'RECORDING' | 'PROCESSING' | 'READY' | 'FAILED';
  playbackUrl: string | null;
  classStatus: OnlineClass['status'];
}

export interface ClassAttendanceRecord {
  studentId: string;
  studentName: string;
  status: 'Present' | 'Absent' | 'Joined';
  joinedAt?: string;
}

export interface OnlineClass {
  id: string;
  instituteId: string;
  courseName: string;
  courseId?: string;
  subject?: string;
  batch?: string;
  topic: string;
  tutorName: string;
  tutorId?: string;
  date: string;
  time: string;
  endTime?: string;
  durationMinutes: number;
  meetingPlatform: MeetingProvider;
  meetingLink: string;
  description?: string;
  status: 'Scheduled' | 'Live' | 'Completed' | 'Cancelled' | 'Rescheduled';
  recurring?: 'None' | 'Daily' | 'Weekly';
  isRecorded?: boolean;
  recordingUrl?: string;
  classNotes?: string;
  resources?: string[];
  attendance?: ClassAttendanceRecord[];
  reminderSent?: boolean;
}

export type AssignmentSubmissionType =
  | 'FILE_UPLOAD'
  | 'GITHUB_REPO'
  | 'GITHUB_PR'
  | 'EXTERNAL_URL'
  | 'ONLINE_CODE'
  | 'TEXT_ANSWER';

export interface AiCodeEvaluation {
  advisoryScore: number;
  codeStructure: string;
  logicAnalysis: string;
  codingStandards: string;
  missingRequirements: string[];
  potentialBugs: string[];
  documentationQuality: string;
  suggestions: string[];
  evaluatedAt: string;
}

export interface GitHubRepoInspection {
  repoUrl: string;
  owner: string;
  repoName: string;
  branch: string;
  commitOrPrUrl?: string;
  stars?: number;
  language?: string;
  readmeSummary: string;
  recentCommits: { sha: string; message: string; author: string; date: string }[];
  filesChecked: string[];
  verified: boolean;
}

export interface AssignmentSubmission {
  id: string;
  assignmentId: string;
  studentId: string;
  studentName: string;
  submissionDate: string;
  submissionType?: AssignmentSubmissionType;
  fileUrl?: string;
  fileName: string;
  githubRepoUrl?: string;
  githubCommitOrPrUrl?: string;
  githubBranch?: string;
  externalProjectUrl?: string;
  codeLanguage?: string;
  codeContent?: string;
  textAnswer?: string;
  githubInspection?: GitHubRepoInspection;
  aiEvaluation?: AiCodeEvaluation;
  status: 'Submitted' | 'Graded' | 'Pending' | 'Resubmission Requested';
  marks?: number;
  remarks?: string;
}

export interface Assignment {
  id: string;
  instituteId: string;
  courseId?: string;
  title: string;
  courseName: string;
  batch?: string;
  tutorId?: string;
  tutorName?: string;
  createdById?: string;
  topic: string;
  description: string;
  instructions?: string;
  startDate?: string;
  dueDate: string;
  maxMarks: number;
  submissionType?: AssignmentSubmissionType;
  allowedFormats?: string[];
  evaluationMethod?: 'Manual' | 'AI-Assisted + Manual';
  latePolicy?: 'Allowed with 10% Penalty' | 'Strict Cutoff' | 'Grace Period (24h)';
  attachmentUrl?: string;
  attachmentName?: string;
  submissions: AssignmentSubmission[];
}

export interface TestQuestion {
  id: string;
  instituteId?: string;
  courseId?: string;
  createdById?: string;
  topic?: string;
  difficulty?: 'Beginner' | 'Intermediate' | 'Advanced';
  questionText: string;
  type: 'Multiple Choice' | 'True/False' | 'Coding' | 'Short Answer';
  options: string[];
  correctOptionIndex: number;
  explanation: string;
  marks: number;
  codeStarter?: string;
}

export interface OnlineTest {
  id: string;
  instituteId: string;
  courseId?: string;
  tutorId?: string;
  createdById?: string;
  createdAt?: string;
  testName: string;
  courseName: string;
  batch?: string;
  category?: 'Exam' | 'Mock Test';
  technology?: string;
  durationMinutes: number;
  totalQuestions: number;
  maximumMarks: number;
  passingMarks: number;
  startDate?: string;
  endDate?: string;
  negativeMarking?: boolean;
  negativeMarkRatio?: number;
  randomQuestions?: boolean;
  randomizeOptions?: boolean;
  publishedResults?: boolean;
  questions: TestQuestion[];
}

export interface TestResult {
  id: string;
  testId: string;
  instituteId?: string;
  courseId?: string;
  batch?: string;
  testName?: string;
  studentId: string;
  studentName: string;
  score: number;
  maximumMarks: number;
  percentage: number;
  correctCount: number;
  wrongCount: number;
  unattemptedCount?: number;
  timeTakenSeconds?: number;
  answers?: Record<string, number>;
  topicBreakdown?: { topic: string; correct: number; total: number }[];
  status: 'PASSED' | 'FAILED' | 'PENDING_EVALUATION';
  attemptedAt?: string;
}

export interface MockTestAttempt {
  id: string;
  studentId: string;
  technology: string;
  difficulty: string;
  questionCount: number;
  durationMinutes: number;
  score: number;
  maximumMarks: number;
  percentage: number;
  accuracy: number;
  correctCount: number;
  wrongCount: number;
  unattemptedCount: number;
  weakTopics: string[];
  timeTakenSeconds: number;
  completedAt: string;
  answers: Record<string, number>;
  questions: TestQuestion[];
}

export interface TestCase {
  id: string;
  input: string;
  expectedOutput: string;
  isHidden?: boolean;
  hidden?: boolean;
}

export type CodeLabDifficulty = 'Easy' | 'Medium' | 'Hard' | 'Beginner' | 'Intermediate' | 'Advanced' | 'Interview Level';

export interface PracticeProblem {
  id: string;
  title: string;
  category?: string;
  topic?: string;
  language?: string; // 'java' | 'python' | 'c' | 'cpp' | 'javascript' | 'typescript' | 'php' | 'sql' | 'html' | 'css' | 'all'
  difficulty: CodeLabDifficulty;
  description: string;
  inputFormat: string;
  outputFormat: string;
  sampleInput: string;
  sampleOutput: string;
  timeComplexityHint?: string;
  spaceComplexityHint?: string;
  starterCodeTemplates: Record<string, string>;
  testCases: TestCase[];
}

export interface CodeExecutionResult {
  compilationStatus: 'Successful' | 'Error';
  compilerOutput: string;
  executionTime: string;
  memoryUsage?: string;
  sandboxMode?: string;
  status: 'PASSED' | 'FAILED' | 'COMPILATION_ERROR' | 'EXECUTED' | 'RUNTIME_ERROR' | 'PREVIEW_ONLY';
  totalTestCases: number;
  passedTestCases: number;
  userOutput: string;
  expectedOutput: string;
  previewHtml?: string;
  testCaseResults: {
    testCaseId: string;
    passed: boolean;
    input: string;
    expectedOutput: string;
    actualOutput: string;
    isHidden?: boolean;
    executionTime?: string;
  }[];
}

export interface AiQuestion {
  id: string;
  order: number;
  category: 'COMMUNICATION' | 'TECHNICAL' | 'PROBLEM_SOLVING' | 'PRACTICAL' | 'FOLLOW_UP';
  questionText: string;
  isFollowUp?: boolean;
  parentQuestionId?: string;
  expectedKeyPoints?: string[];
  studentResponse?: string;
  audioTranscript?: string;
  responseScore?: number;
  feedback?: string;
  idealAnswer?: string;
}

export interface InterviewRubricWeights {
  technicalKnowledge: number;
  problemSolving: number;
  communicationSkills: number;
  confidenceAndClarity: number;
  practicalUnderstanding: number;
}

export interface AiEvaluationReport {
  id: string;
  candidateName: string;
  jobRole?: string;
  experienceLevel?: string;
  technology: string;
  interviewType: string;
  difficulty: string;
  duration: string;
  communicationScore: number;
  technicalScore: number;
  problemSolvingScore: number;
  confidenceScore: number;
  practicalScore?: number;
  grammarScore: number;
  clarityScore: number;
  overallScore: number;
  responseCoveragePercent?: number;
  assessmentMethod?: string;
  rubricWeights?: InterviewRubricWeights;
  recommendation: string;
  pros: string[];
  cons: string[];
  strengths: string[];
  areasToImprove: string[];
  suggestedTopics?: string[];
  summary: string;
}

export interface AiInterviewSession {
  id: string;
  instituteId: string;
  studentId: string;
  studentName: string;
  jobRole?: string;
  experienceLevel?: string;
  interviewMode?: 'VOICE_AND_TEXT' | 'TEXT_ONLY';
  durationMinutes?: number;
  targetQuestionCount?: number;
  interviewType: string;
  technology: string;
  difficulty: string;
  status: 'In_Progress' | 'Completed';
  currentQuestionIndex: number;
  startedAt?: string;
  questions: AiQuestion[];
  report?: AiEvaluationReport;
}

export interface CodeSubmission {
  id: string;
  studentId: string;
  studentName: string;
  problemId: string;
  problemTitle: string;
  language: string;
  sourceCode: string;
  status: 'PASSED' | 'FAILED' | 'COMPILATION_ERROR';
  passedTestCases: number;
  totalTestCases: number;
  executionTime: string;
  memoryUsage?: string;
  timestamp: string;
}

export type JobApplicationStatus =
  | 'APPLIED'
  | 'UNDER_REVIEW'
  | 'SHORTLISTED'
  | 'INTERVIEW_SCHEDULED'
  | 'SELECTED'
  | 'REJECTED'
  | 'WITHDRAWN'
  | 'ON_HOLD';

export interface JobOpening {
  id: string;
  instituteId?: string;
  createdById?: string;
  companyName: string;
  companyLogo?: string;
  jobTitle: string;
  description: string;
  category: string;
  location: string;
  workMode: 'Remote' | 'Hybrid' | 'On-Site';
  employmentType: 'Full-Time' | 'Internship' | 'Contract';
  experienceRequired: string;
  qualification: string;
  requiredTechnologies: string[];
  requiredSkills: string[];
  salaryRange: string;
  vacancies: number;
  deadline: string;
  eligibilityCriteria: string;
  applicationInstructions: string;
  status: 'Active' | 'Closed';
  postedBy?: string;
  postedAt: string;
}

export interface JobApplication {
  id: string;
  jobId: string;
  companyName: string;
  jobTitle: string;
  studentId: string;
  studentName: string;
  studentEmail: string;
  instituteId: string;
  appliedAt: string;
  resumeFileName: string;
  coverNote?: string;
  matchScore: number;
  status: JobApplicationStatus;
  interviewDate?: string;
  recruiterFeedback?: string;
  statusHistory: { status: JobApplicationStatus; updatedAt: string; note?: string }[];
}

export interface SubscriptionPlan {
  id: string;
  name: string;
  monthlyPriceInr: number;
  studentLimit: number;
  tutorLimit: number;
  aiInterviewQuota: number;
  features: string[];
}

export interface SupportTicket {
  id: string;
  userId: string;
  userName: string;
  role: UserRole;
  instituteId: string;
  subject: string;
  category: 'Technical' | 'Billing' | 'Academic' | 'Account';
  priority: 'Low' | 'Medium' | 'High';
  status: 'Open' | 'In Progress' | 'Resolved';
  createdAt: string;
  message: string;
}

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  actorId: string;
  actorName: string;
  actorRole: UserRole;
  instituteId: string;
  action: string;
  target: string;
  details: string;
}

export interface NotificationItem {
  id: string;
  userId?: string;
  instituteId: string;
  title: string;
  message: string;
  type: 'CLASS' | 'ASSIGNMENT' | 'EXAM' | 'JOB' | 'INVITE' | 'SYSTEM';
  read: boolean;
  createdAt: string;
}
