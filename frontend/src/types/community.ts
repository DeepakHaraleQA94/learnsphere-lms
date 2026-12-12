export interface CommunityContact {
  userId: string;
  displayName: string;
  role: string;
  instituteId: string;
  avatar?: string;
}

export interface ChatParticipant {
  userId: string;
  displayName: string;
  role: string;
}

export interface ChatConversation {
  id: string;
  instituteId: string;
  type: 'DIRECT' | 'GROUP';
  title: string;
  latestMessage: string;
  updatedAt: string;
  participants: ChatParticipant[];
  unreadCount: number;
}

export interface ChatMessage {
  id: string;
  conversationId: string;
  senderId: string;
  senderName: string;
  body: string;
  sentAt: string;
}

export interface ForumReply {
  id: string;
  postId: string;
  authorId: string;
  authorName: string;
  authorRole: string;
  body: string;
  createdAt: string;
}

export interface ForumPost {
  id: string;
  instituteId: string;
  category: 'QUESTION' | 'ERROR' | 'DISCUSSION';
  title: string;
  body: string;
  authorId: string;
  authorName: string;
  authorRole: string;
  status: 'OPEN' | 'RESOLVED' | 'HIDDEN';
  createdAt: string;
  updatedAt: string;
  replies: ForumReply[];
}

export interface CommunityJob {
  id: string;
  instituteId: string;
  companyName: string;
  jobTitle: string;
  description: string;
  location: string;
  workMode: 'REMOTE' | 'HYBRID' | 'ON_SITE';
  employmentType: 'FULL_TIME' | 'INTERNSHIP' | 'CONTRACT';
  experienceRequired: string;
  salaryRange: string;
  requiredTechnologies: string[];
  deadline: string;
  vacancies: number;
  eligibilityCriteria: string;
  applicationInstructions: string;
  postedById: string;
  postedByName: string;
  approvalStatus: 'PENDING_APPROVAL' | 'ACTIVE' | 'REJECTED' | 'CLOSED';
  postedAt: string;
}

export interface CommunityJobApplication {
  id: string;
  jobId: string;
  companyName: string;
  jobTitle: string;
  studentId: string;
  studentName: string;
  studentEmail: string;
  instituteId: string;
  resumeFileName: string;
  coverNote: string;
  status: string;
  appliedAt: string;
}
