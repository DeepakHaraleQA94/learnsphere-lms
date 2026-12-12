'use client';

import React, { type FormEvent, useCallback, useEffect, useRef, useState } from 'react';
import { useLMS } from '@/lib/store';
import {
  communityRequest,
  COMMUNITY_DEMO_STORAGE_KEY,
  getCommunityToken,
  getCommunityWebSocketUrl,
  isCommunityServiceConfigured,
  readCommunityDemoState,
  updateCommunityDemoState
} from '@/lib/communityApi';
import {
  ChatConversation,
  ChatMessage,
  CommunityContact,
  CommunityJob,
  ForumPost
} from '@/types/community';
import type { JobOpening } from '@/types';
import {
  BriefcaseBusiness,
  Check,
  CircleHelp,
  MessageCircle,
  MessageSquareText,
  MessagesSquare,
  Plus,
  Radio,
  Send,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  X
} from 'lucide-react';

type CommunitySection = 'chat' | 'forum' | 'jobs';

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : 'Community request failed.';
}

function formatTime(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '' : date.toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' });
}

function displayJobStatus(status: CommunityJob['approvalStatus']): string {
  return status.replaceAll('_', ' ').toLowerCase().replace(/\b\w/g, character => character.toUpperCase());
}

function normalizeSearchText(value: string): string {
  return value.trim().replace(/_/g, ' ').replace(/\s+/g, ' ').toLowerCase();
}

function createDemoId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function toCommunityJob(job: JobOpening): CommunityJob {
  const workModes: Record<JobOpening['workMode'], CommunityJob['workMode']> = {
    Remote: 'REMOTE',
    Hybrid: 'HYBRID',
    'On-Site': 'ON_SITE'
  };
  const employmentTypes: Record<JobOpening['employmentType'], CommunityJob['employmentType']> = {
    'Full-Time': 'FULL_TIME',
    Internship: 'INTERNSHIP',
    Contract: 'CONTRACT'
  };

  return {
    id: job.id,
    instituteId: job.instituteId || 'SYSTEM',
    companyName: job.companyName,
    jobTitle: job.jobTitle,
    description: job.description,
    location: job.location,
    workMode: workModes[job.workMode],
    employmentType: employmentTypes[job.employmentType],
    experienceRequired: job.experienceRequired,
    salaryRange: job.salaryRange,
    requiredTechnologies: job.requiredTechnologies,
    deadline: job.deadline,
    vacancies: job.vacancies,
    eligibilityCriteria: job.eligibilityCriteria,
    applicationInstructions: job.applicationInstructions,
    postedById: job.createdById || '',
    postedByName: job.postedBy || 'LearnSphere staff',
    approvalStatus: job.status === 'Active' ? 'ACTIVE' : 'CLOSED',
    postedAt: job.postedAt
  };
}

export default function CommunityHub({ onNavigate }: { onNavigate?: (tab: string) => void }) {
  const { currentUser, activeContextId, users, jobOpenings } = useLMS();
  const demoMode = !isCommunityServiceConfigured();
  const workspaceId = currentUser.role === 'SUPER_ADMIN' ? 'SYSTEM' : activeContextId;
  const [section, setSection] = useState<CommunitySection>('chat');
  const [contacts, setContacts] = useState<CommunityContact[]>([]);
  const [conversations, setConversations] = useState<ChatConversation[]>([]);
  const [selectedConversationId, setSelectedConversationId] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [forumPosts, setForumPosts] = useState<ForumPost[]>([]);
  const [publishedJobs, setPublishedJobs] = useState<CommunityJob[]>([]);
  const [managedJobs, setManagedJobs] = useState<CommunityJob[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [token] = useState<string | null>(() => getCommunityToken());
  const [socketConnected, setSocketConnected] = useState(false);
  const [messageDraft, setMessageDraft] = useState('');
  const [sendingMessage, setSendingMessage] = useState(false);
  const [contactSearch, setContactSearch] = useState('');
  const [forumComposerOpen, setForumComposerOpen] = useState(false);
  const [forumCategory, setForumCategory] = useState<'QUESTION' | 'ERROR' | 'DISCUSSION'>('QUESTION');
  const [forumTitle, setForumTitle] = useState('');
  const [forumBody, setForumBody] = useState('');
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [jobComposerOpen, setJobComposerOpen] = useState(false);
  const [jobForm, setJobForm] = useState({
    companyName: '',
    jobTitle: '',
    description: '',
    location: '',
    workMode: 'REMOTE',
    employmentType: 'FULL_TIME',
    experienceRequired: '',
    salaryRange: '',
    requiredTechnologies: '',
    deadline: '',
    vacancies: '1',
    eligibilityCriteria: '',
    applicationInstructions: ''
  });
  const [submitting, setSubmitting] = useState(false);
  const selectedConversation = conversations.find(conversation => conversation.id === selectedConversationId);
  const selectedConversationIdRef = useRef('');

  const selectConversation = useCallback((conversationId: string) => {
    selectedConversationIdRef.current = conversationId;
    setSocketConnected(false);
    setSelectedConversationId(conversationId);
    if (demoMode) {
      const demoState = readCommunityDemoState();
      setMessages(demoState.messages.filter(message => message.conversationId === conversationId));
    } else {
      setMessages([]);
    }
  }, [demoMode]);

  const loadData = useCallback(async () => {
    if (demoMode) {
      const demoState = readCommunityDemoState();
      const nextContacts = users
        .filter(user => {
          if (user.id === currentUser.id || user.status !== 'Active') return false;
          if (currentUser.role === 'SUPER_ADMIN') return true;
          return user.instituteId === activeContextId ||
            user.memberships?.some(membership => membership.instituteId === activeContextId && membership.status === 'Active');
        })
        .map(user => ({
          userId: user.id,
          displayName: `${user.firstName} ${user.lastName}`.trim(),
          role: user.role,
          instituteId: activeContextId,
          avatar: user.avatar
        }));
      const nextConversations = demoState.conversations
        .filter(conversation =>
          conversation.instituteId === workspaceId &&
          conversation.participants.some(participant => participant.userId === currentUser.id)
        )
        .sort((left, right) => right.updatedAt.localeCompare(left.updatedAt));
      const nextForumPosts = demoState.forumPosts
        .filter(post => post.status !== 'HIDDEN' && (post.instituteId === workspaceId || post.instituteId === 'SYSTEM'))
        .sort((left, right) => right.updatedAt.localeCompare(left.updatedAt));
      const nextPublishedJobs = jobOpenings
        .filter(job => job.status === 'Active' && (
          currentUser.role === 'SUPER_ADMIN' ||
          !job.instituteId ||
          job.instituteId === activeContextId
        ))
        .map(toCommunityJob);

      setContacts(nextContacts);
      setConversations(nextConversations);
      setForumPosts(nextForumPosts);
      setPublishedJobs(nextPublishedJobs);
      setManagedJobs([]);
      const nextSelectedConversationId = nextConversations.some(conversation =>
        conversation.id === selectedConversationIdRef.current
      ) ? selectedConversationIdRef.current : nextConversations[0]?.id || '';
      selectedConversationIdRef.current = nextSelectedConversationId;
      setSelectedConversationId(nextSelectedConversationId);
      setMessages(demoState.messages.filter(message => message.conversationId === nextSelectedConversationId));
      return;
    }

    const [nextContacts, nextConversations, nextForumPosts, nextPublishedJobs, nextManagedJobs] = await Promise.all([
      communityRequest<CommunityContact[]>('/contacts', { instituteId: activeContextId }),
      communityRequest<ChatConversation[]>('/chat/conversations', { instituteId: activeContextId }),
      communityRequest<ForumPost[]>('/forum/posts', { instituteId: activeContextId }),
      communityRequest<CommunityJob[]>('/jobs', { instituteId: activeContextId }),
      currentUser.role === 'TUTOR' || currentUser.role === 'SUPER_ADMIN'
        ? communityRequest<CommunityJob[]>('/jobs/manage')
        : Promise.resolve([])
    ]);
    setContacts(nextContacts);
    setConversations(nextConversations);
    setForumPosts(nextForumPosts);
    setPublishedJobs(nextPublishedJobs);
    setManagedJobs(nextManagedJobs);
    const nextSelectedConversationId = nextConversations.some(conversation =>
      conversation.id === selectedConversationIdRef.current
    ) ? selectedConversationIdRef.current : nextConversations[0]?.id || '';
    selectedConversationIdRef.current = nextSelectedConversationId;
    setSelectedConversationId(nextSelectedConversationId);
  }, [activeContextId, currentUser.id, currentUser.role, demoMode, jobOpenings, users, workspaceId]);

  const refresh = useCallback(async () => {
    try {
      await loadData();
      setError('');
    } catch (requestError) {
      setError(messageOf(requestError));
    } finally {
      setLoading(false);
    }
  }, [loadData]);

  useEffect(() => {
    const refreshTimer = window.setTimeout(() => {
      void refresh();
    }, 0);
    return () => window.clearTimeout(refreshTimer);
  }, [refresh]);

  useEffect(() => {
    if (!demoMode) return;
    const handleStorage = (event: StorageEvent) => {
      if (event.key !== COMMUNITY_DEMO_STORAGE_KEY) return;
      void refresh().then(() => {
        const demoState = readCommunityDemoState();
        setMessages(demoState.messages.filter(message => message.conversationId === selectedConversationIdRef.current));
      });
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, [demoMode, refresh]);

  useEffect(() => {
    if (demoMode || !selectedConversationId || !token) {
      return;
    }

    let active = true;
    let socket: WebSocket | null = null;
    let retryTimer: ReturnType<typeof setTimeout> | null = null;
    let reconnectDelay = 1000;
    communityRequest<ChatMessage[]>(`/chat/conversations/${selectedConversationId}/messages`, { instituteId: activeContextId })
      .then(items => {
        if (active) setMessages(items);
      })
      .catch(requestError => {
        if (active) setError(messageOf(requestError));
      });
    communityRequest(`/chat/conversations/${selectedConversationId}/read`, {
      method: 'POST',
      instituteId: activeContextId
    }).then(() => {
      if (active) {
        setConversations(current => current.map(conversation =>
          conversation.id === selectedConversationId ? { ...conversation, unreadCount: 0 } : conversation
        ));
      }
    }).catch(requestError => {
      if (active) setError(messageOf(requestError));
    });

    const connectSocket = () => {
      if (!active) return;
      try {
        socket = new WebSocket(getCommunityWebSocketUrl());
      } catch (socketError) {
        setError(messageOf(socketError));
        return;
      }
      const currentSocket = socket;
      currentSocket.onopen = () => {
        reconnectDelay = 1000;
        currentSocket.send(JSON.stringify({ type: 'AUTH', token }));
      };
      currentSocket.onmessage = event => {
        try {
          const frame = JSON.parse(String(event.data)) as {
            type?: string;
            message?: ChatMessage | string;
            conversationId?: string;
          };
          if (frame.type === 'AUTHENTICATED') {
            if (active && currentSocket.readyState === WebSocket.OPEN) {
              currentSocket.send(JSON.stringify({ type: 'SUBSCRIBE', conversationId: selectedConversationId }));
            }
          } else if (frame.type === 'SUBSCRIBED') {
            if (active) setSocketConnected(true);
          } else if (frame.type === 'MESSAGE' && frame.message && typeof frame.message === 'object' && frame.message.conversationId === selectedConversationId) {
            const chatMessage = frame.message;
            setMessages(current => current.some(message => message.id === chatMessage.id)
              ? current
              : [...current, chatMessage]);
            setConversations(current => current.map(conversation =>
              conversation.id === selectedConversationId
                ? { ...conversation, latestMessage: chatMessage.body, updatedAt: chatMessage.sentAt }
                : conversation
            ));
          } else if (frame.type === 'ERROR' && active) {
            setError(typeof frame.message === 'string' ? frame.message : 'Realtime chat failed.');
          }
        } catch (parseError) {
          console.error('Received an invalid realtime chat event.', parseError);
        }
      };
      currentSocket.onerror = event => {
        console.error('Realtime chat connection failed.', event);
      };
      currentSocket.onclose = event => {
        if (!active) return;
        setSocketConnected(false);
        if (event.code === 1008) {
          setError('The realtime connection rejected this session. Sign in again to continue.');
          return;
        }
        retryTimer = setTimeout(connectSocket, reconnectDelay);
        reconnectDelay = Math.min(reconnectDelay * 2, 30000);
      };
    };
    connectSocket();

    return () => {
      active = false;
      if (retryTimer) clearTimeout(retryTimer);
      if (socket) {
        socket.close();
      }
    };
  }, [activeContextId, demoMode, selectedConversationId, token]);

  const startConversation = async (contact: CommunityContact) => {
    const existing = conversations.find(conversation =>
      conversation.type === 'DIRECT' &&
      conversation.participants.some(participant => participant.userId === contact.userId)
    );
    if (existing) {
      selectConversation(existing.id);
      return;
    }
    setError('');
    if (demoMode) {
      try {
        const now = new Date().toISOString();
        const conversation: ChatConversation = {
          id: createDemoId('conversation'),
          instituteId: workspaceId,
          type: 'DIRECT',
          title: '',
          latestMessage: '',
          updatedAt: now,
          participants: [
            {
              userId: currentUser.id,
              displayName: `${currentUser.firstName} ${currentUser.lastName}`.trim(),
              role: currentUser.role
            },
            { userId: contact.userId, displayName: contact.displayName, role: contact.role }
          ],
          unreadCount: 0
        };
        updateCommunityDemoState(state => ({
          ...state,
          conversations: [conversation, ...state.conversations]
        }));
        setConversations(current => [conversation, ...current]);
        selectConversation(conversation.id);
        setSection('chat');
      } catch (requestError) {
        setError(messageOf(requestError));
      }
      return;
    }

    try {
      const conversation = await communityRequest<ChatConversation>('/chat/conversations', {
        method: 'POST',
        instituteId: activeContextId,
        body: JSON.stringify({ participantIds: [contact.userId] })
      });
      setConversations(current => [conversation, ...current]);
      selectConversation(conversation.id);
      setSection('chat');
    } catch (requestError) {
      setError(messageOf(requestError));
    }
  };

  const sendMessage = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!selectedConversationId || !messageDraft.trim() || sendingMessage) return;
    setSendingMessage(true);
    setError('');
    try {
      if (demoMode) {
        const sentAt = new Date().toISOString();
        const message: ChatMessage = {
          id: createDemoId('message'),
          conversationId: selectedConversationId,
          senderId: currentUser.id,
          senderName: `${currentUser.firstName} ${currentUser.lastName}`.trim(),
          body: messageDraft.trim(),
          sentAt
        };
        updateCommunityDemoState(state => ({
          ...state,
          messages: [...state.messages, message],
          conversations: state.conversations.map(conversation =>
            conversation.id === selectedConversationId
              ? { ...conversation, latestMessage: message.body, updatedAt: sentAt }
              : conversation
          )
        }));
        setMessages(current => [...current, message]);
        setMessageDraft('');
        setConversations(current => current.map(conversation =>
          conversation.id === selectedConversationId
            ? { ...conversation, latestMessage: message.body, updatedAt: sentAt }
            : conversation
        ));
        return;
      }

      const message = await communityRequest<ChatMessage>(`/chat/conversations/${selectedConversationId}/messages`, {
        method: 'POST',
        instituteId: activeContextId,
        body: JSON.stringify({ body: messageDraft })
      });
      setMessages(current => current.some(existing => existing.id === message.id) ? current : [...current, message]);
      setMessageDraft('');
      setConversations(current => current.map(conversation =>
        conversation.id === selectedConversationId
          ? { ...conversation, latestMessage: message.body, updatedAt: message.sentAt }
          : conversation
      ));
    } catch (requestError) {
      setError(messageOf(requestError));
    } finally {
      setSendingMessage(false);
    }
  };

  const createForumPost = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      if (demoMode) {
        const now = new Date().toISOString();
        const post: ForumPost = {
          id: createDemoId('post'),
          instituteId: workspaceId,
          category: forumCategory,
          title: forumTitle.trim(),
          body: forumBody.trim(),
          authorId: currentUser.id,
          authorName: `${currentUser.firstName} ${currentUser.lastName}`.trim(),
          authorRole: currentUser.role,
          status: 'OPEN',
          createdAt: now,
          updatedAt: now,
          replies: []
        };
        updateCommunityDemoState(state => ({ ...state, forumPosts: [post, ...state.forumPosts] }));
        setForumPosts(current => [post, ...current]);
        setForumTitle('');
        setForumBody('');
        setForumComposerOpen(false);
        return;
      }

      await communityRequest<ForumPost>('/forum/posts', {
        method: 'POST',
        instituteId: activeContextId,
        body: JSON.stringify({ category: forumCategory, title: forumTitle, body: forumBody })
      });
      setForumTitle('');
      setForumBody('');
      setForumComposerOpen(false);
      await refresh();
    } catch (requestError) {
      setError(messageOf(requestError));
    } finally {
      setSubmitting(false);
    }
  };

  const replyToPost = async (event: FormEvent<HTMLFormElement>, postId: string) => {
    event.preventDefault();
    const body = replyDrafts[postId]?.trim();
    if (!body) return;
    setSubmitting(true);
    setError('');
    try {
      if (demoMode) {
        const now = new Date().toISOString();
        const reply = {
          id: createDemoId('reply'),
          postId,
          authorId: currentUser.id,
          authorName: `${currentUser.firstName} ${currentUser.lastName}`.trim(),
          authorRole: currentUser.role,
          body,
          createdAt: now
        };
        updateCommunityDemoState(state => ({
          ...state,
          forumPosts: state.forumPosts.map(post => post.id === postId
            ? { ...post, replies: [...post.replies, reply], updatedAt: now }
            : post)
        }));
        setForumPosts(current => current.map(post => post.id === postId
          ? { ...post, replies: [...post.replies, reply], updatedAt: now }
          : post));
        setReplyDrafts(current => ({ ...current, [postId]: '' }));
        return;
      }

      await communityRequest(`/forum/posts/${postId}/replies`, {
        method: 'POST',
        instituteId: activeContextId,
        body: JSON.stringify({ body })
      });
      setReplyDrafts(current => ({ ...current, [postId]: '' }));
      await refresh();
    } catch (requestError) {
      setError(messageOf(requestError));
    } finally {
      setSubmitting(false);
    }
  };

  const updatePost = async (postId: string, action: 'resolve' | 'hide') => {
    setError('');
    try {
      if (demoMode) {
        const status = action === 'hide' ? 'HIDDEN' : 'RESOLVED';
        updateCommunityDemoState(state => ({
          ...state,
          forumPosts: state.forumPosts.map(post => post.id === postId
            ? { ...post, status, updatedAt: new Date().toISOString() }
            : post)
        }));
        setForumPosts(current => action === 'hide'
          ? current.filter(post => post.id !== postId)
          : current.map(post => post.id === postId
            ? { ...post, status, updatedAt: new Date().toISOString() }
            : post));
        return;
      }

      await communityRequest(`/forum/posts/${postId}${action === 'hide' ? '' : '/resolve'}`, {
        method: action === 'hide' ? 'DELETE' : 'POST',
        instituteId: activeContextId
      });
      await refresh();
    } catch (requestError) {
      setError(messageOf(requestError));
    }
  };

  const createJobPost = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      await communityRequest<CommunityJob>('/jobs', {
        method: 'POST',
        instituteId: activeContextId,
        body: JSON.stringify({
          ...jobForm,
          vacancies: Number(jobForm.vacancies),
          requiredTechnologies: jobForm.requiredTechnologies.split(',').map(value => value.trim()).filter(Boolean)
        })
      });
      setJobComposerOpen(false);
      setJobForm({
        companyName: '',
        jobTitle: '',
        description: '',
        location: '',
        workMode: 'REMOTE',
        employmentType: 'FULL_TIME',
        experienceRequired: '',
        salaryRange: '',
        requiredTechnologies: '',
        deadline: '',
        vacancies: '1',
        eligibilityCriteria: '',
        applicationInstructions: ''
      });
      await refresh();
    } catch (requestError) {
      setError(messageOf(requestError));
    } finally {
      setSubmitting(false);
    }
  };

  const moderateJob = async (jobId: string, action: 'APPROVE' | 'REJECT' | 'CLOSE') => {
    setError('');
    try {
      await communityRequest<CommunityJob>(`/jobs/${jobId}/moderation`, {
        method: 'PATCH',
        body: JSON.stringify({ action })
      });
      await refresh();
    } catch (requestError) {
      setError(messageOf(requestError));
    }
  };

  const isStaff = currentUser.role === 'TUTOR' || currentUser.role === 'INSTITUTE_ADMIN' || currentUser.role === 'SUPER_ADMIN';
  const isSuperAdmin = currentUser.role === 'SUPER_ADMIN';
  const usersById = new Map(users.map(user => [user.id, user]));
  const normalizedContactSearch = normalizeSearchText(contactSearch);
  const filteredContacts = contacts.filter(contact => {
    if (!normalizedContactSearch) return true;
    const account = usersById.get(contact.userId);
    const searchText = normalizeSearchText([
      contact.displayName,
      contact.role,
      contact.instituteId,
      account?.username || '',
      account?.email || ''
    ].join(' '));
    return searchText.includes(normalizedContactSearch);
  });
  const currentConversationTitle = selectedConversation?.type === 'DIRECT'
    ? selectedConversation.participants.find(participant => participant.userId !== currentUser.id)?.displayName || selectedConversation.title
    : selectedConversation?.title || '';

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <header className="flex flex-col justify-between gap-4 rounded-3xl bg-gradient-to-br from-slate-950 via-indigo-950 to-blue-900 p-6 text-white shadow-xl md:flex-row md:items-center md:p-8">
        <div>
          <div className="mb-2 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.18em] text-blue-100">
            {demoMode ? <Radio className="h-3.5 w-3.5" /> : <ShieldCheck className="h-3.5 w-3.5" />}
            {demoMode ? 'Community demo mode' : 'Private institute community'}
          </div>
          <h1 className="text-2xl font-black tracking-tight md:text-3xl">Learn together. Solve together.</h1>
          <p className="mt-2 max-w-2xl text-sm text-blue-100/80">
            {demoMode
              ? 'Messages and help discussions are saved locally for this browser demo; job openings use your workspace data.'
              : 'Realtime messages, focused help discussions, and approved career opportunities in one secure space.'}
          </p>
        </div>
        <div className="rounded-2xl border border-white/15 bg-white/10 px-4 py-3 text-xs">
          <div className="text-blue-100/70">Current workspace</div>
          <div className="mt-1 font-mono font-bold">{activeContextId}</div>
        </div>
      </header>

      {demoMode && (
        <div role="status" className="flex items-start gap-3 rounded-2xl border border-sky-200 bg-sky-50 px-4 py-3 text-sm text-sky-900">
          <Radio className="mt-0.5 h-4 w-4 shrink-0 text-sky-700" />
          <p>
            <span className="font-bold">Browser-local demo:</span> Chat and forum data are saved on this device and shared only between tabs in this browser. Configure the community backend to enable secure, real-time communication across users and devices.
          </p>
        </div>
      )}

      {error && (
        <div role="alert" className="flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
          <button onClick={() => setError('')} aria-label="Dismiss error" className="ml-auto rounded-lg p-1 hover:bg-rose-100">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      <div className="flex flex-wrap gap-2 rounded-2xl border border-slate-200 bg-white p-2 shadow-sm">
        {([
          ['chat', 'Messages', MessagesSquare],
          ['forum', 'Help forum', MessageSquareText],
          ['jobs', 'Career board', BriefcaseBusiness]
        ] as const).map(([id, label, Icon]) => (
          <button
            key={id}
            onClick={() => setSection(id)}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition ${
              section === id ? 'bg-slate-900 text-white shadow-md' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <Icon className="h-4 w-4" /> {label}
          </button>
        ))}
        {section === 'chat' && selectedConversationId && (
          <span className={`ml-auto inline-flex items-center gap-1.5 px-3 text-[11px] font-bold ${socketConnected ? 'text-emerald-700' : 'text-slate-400'}`}>
            <Radio className={`h-3.5 w-3.5 ${socketConnected ? 'animate-pulse' : ''}`} />
            {demoMode ? 'Local demo' : socketConnected ? 'Realtime connected' : 'Connecting'}
          </span>
        )}
      </div>

      {loading ? (
        <div className="flex min-h-64 items-center justify-center rounded-3xl border border-slate-200 bg-white text-sm font-semibold text-slate-500">
          <span className="mr-3 h-5 w-5 animate-spin rounded-full border-2 border-blue-600 border-t-transparent" />
          Loading your community...
        </div>
      ) : section === 'chat' ? (
        <section className="grid min-h-[620px] overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm lg:grid-cols-[310px_minmax(0,1fr)]">
          <aside className="flex flex-col border-b border-slate-200 bg-slate-50/80 lg:border-b-0 lg:border-r">
            <div className="border-b border-slate-200 p-4">
              <h2 className="font-black text-slate-900">Your messages</h2>
              <p className="mt-1 text-xs text-slate-500">
                {demoMode ? 'Start a browser-local conversation with someone in this workspace.' : 'Only invited participants can open a conversation.'}
              </p>
            </div>
            <div className="max-h-64 space-y-1 overflow-y-auto p-2 lg:max-h-[330px]">
              {conversations.map(conversation => {
                const title = conversation.type === 'DIRECT'
                  ? conversation.participants.find(participant => participant.userId !== currentUser.id)?.displayName || conversation.title
                  : conversation.title;
                return (
                  <button
                    key={conversation.id}
                    onClick={() => selectConversation(conversation.id)}
                    className={`w-full rounded-2xl p-3 text-left transition ${
                      selectedConversationId === conversation.id ? 'bg-blue-600 text-white shadow-md' : 'hover:bg-white'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-xs font-bold">{title}</span>
                      {conversation.unreadCount > 0 && (
                        <span className="rounded-full bg-rose-500 px-2 py-0.5 text-[10px] font-black text-white">{conversation.unreadCount}</span>
                      )}
                    </div>
                    <p className={`mt-1 truncate text-[11px] ${selectedConversationId === conversation.id ? 'text-blue-100' : 'text-slate-500'}`}>
                      {conversation.latestMessage || 'Start the conversation'}
                    </p>
                  </button>
                );
              })}
              {conversations.length === 0 && <p className="p-3 text-xs text-slate-500">No conversations yet. Choose a person below to start one.</p>}
            </div>
            <div className="border-t border-slate-200 p-3">
              <label className="mb-2 block text-[10px] font-extrabold uppercase tracking-wider text-slate-400">Start a conversation</label>
              <input
                type="search"
                aria-label="Search people by name, username, email, or role"
                value={contactSearch}
                onChange={event => setContactSearch(event.target.value)}
                placeholder="Search name, username, email, or role..."
                className="mb-2 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-blue-400"
              />
              <div className="max-h-52 space-y-1 overflow-y-auto">
                {filteredContacts.map(contact => (
                  <button
                    key={contact.userId}
                    onClick={() => void startConversation(contact)}
                    className="flex w-full items-center gap-2 rounded-xl px-2 py-2 text-left hover:bg-white"
                  >
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-indigo-100 text-[10px] font-black text-indigo-700">
                      {contact.displayName.split(' ').map(part => part[0]).join('').slice(0, 2)}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-xs font-bold text-slate-800">{contact.displayName}</span>
                      <span className="block text-[10px] text-slate-500">{contact.role.replaceAll('_', ' ')}</span>
                    </span>
                    <Plus className="h-3.5 w-3.5 text-slate-400" />
                  </button>
                ))}
                {filteredContacts.length === 0 && (
                  <p role="status" className="px-2 py-3 text-xs text-slate-500">
                    {normalizedContactSearch
                      ? `No people matched “${contactSearch.trim()}”. Try a name, username, email, or role.`
                      : 'No active people are available in this workspace.'}
                  </p>
                )}
              </div>
            </div>
          </aside>

          <div className="flex min-h-[500px] flex-col">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
              <div>
                <h2 className="font-black text-slate-900">{currentConversationTitle || 'Select a conversation'}</h2>
                <p className="mt-0.5 text-[11px] text-slate-500">
                  {selectedConversation
                    ? `${selectedConversation.participants.length} participant${selectedConversation.participants.length === 1 ? '' : 's'}`
                    : demoMode ? 'Messages stay in this browser demo' : 'Messages are stored securely for your institute'}
                </p>
              </div>
              {selectedConversation && (
                <span className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${socketConnected ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}`}>
                  {demoMode ? 'Local demo' : socketConnected ? 'Live' : 'Reconnecting'}
                </span>
              )}
            </div>
            <div className="flex-1 space-y-3 overflow-y-auto bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-slate-50 via-white to-white p-5">
              {!selectedConversation ? (
                <div className="flex h-full min-h-64 flex-col items-center justify-center text-center">
                  <div className="mb-3 rounded-2xl bg-blue-50 p-4 text-blue-600"><MessageCircle className="h-7 w-7" /></div>
                  <p className="font-bold text-slate-800">Your next helpful conversation starts here</p>
                  <p className="mt-1 max-w-xs text-xs text-slate-500">
                    Select a conversation or start a {demoMode ? 'browser-local' : 'secure'} message with a tutor, student, or administrator.
                  </p>
                </div>
              ) : messages.length === 0 ? (
                <div className="flex h-full min-h-64 items-center justify-center text-xs text-slate-400">No messages yet. Send the first one.</div>
              ) : messages.map(message => {
                const ownMessage = message.senderId === currentUser.id;
                return (
                  <div key={message.id} className={`flex ${ownMessage ? 'justify-end' : 'justify-start'}`}>
                    <div className={`max-w-[82%] rounded-2xl px-4 py-3 shadow-sm ${
                      ownMessage ? 'rounded-br-md bg-blue-600 text-white' : 'rounded-bl-md border border-slate-100 bg-white text-slate-800'
                    }`}>
                      {!ownMessage && <div className="mb-1 text-[10px] font-extrabold text-blue-700">{message.senderName}</div>}
                      <p className="whitespace-pre-wrap break-words text-sm">{message.body}</p>
                      <div className={`mt-1.5 flex items-center justify-end gap-1 text-[9px] ${ownMessage ? 'text-blue-100' : 'text-slate-400'}`}>
                        {formatTime(message.sentAt)}
                        {ownMessage && <Check className="h-3 w-3" />}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
            <form onSubmit={sendMessage} className="flex items-end gap-2 border-t border-slate-100 p-4">
              <textarea
                value={messageDraft}
                onChange={event => setMessageDraft(event.target.value)}
                onKeyDown={event => {
                  if (event.key === 'Enter' && !event.shiftKey) {
                    event.preventDefault();
                    event.currentTarget.form?.requestSubmit();
                  }
                }}
                maxLength={4000}
                rows={2}
                disabled={!selectedConversation || sendingMessage}
                placeholder={selectedConversation ? 'Write a message... (Enter to send, Shift+Enter for a new line)' : 'Choose a conversation to send a message'}
                className="min-h-11 flex-1 resize-none rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-blue-400 disabled:opacity-60"
              />
              <button
                type="submit"
                disabled={!selectedConversation || !messageDraft.trim() || sendingMessage}
                className="inline-flex h-11 items-center gap-2 rounded-2xl bg-blue-600 px-4 text-xs font-bold text-white shadow-sm hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Send className="h-4 w-4" /> Send
              </button>
            </form>
          </div>
        </section>
      ) : section === 'forum' ? (
        <section className="space-y-4">
          <div className="flex flex-col justify-between gap-3 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center">
            <div>
              <h2 className="text-lg font-black text-slate-900">Ask, discuss, resolve</h2>
              <p className="mt-1 text-xs text-slate-500">Share learning questions and errors with your institute community.</p>
            </div>
            <button onClick={() => setForumComposerOpen(true)} className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-indigo-700">
              <Plus className="h-4 w-4" /> New discussion
            </button>
          </div>

          {forumComposerOpen && (
            <form onSubmit={createForumPost} className="space-y-3 rounded-3xl border border-indigo-100 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <h3 className="font-black text-slate-900">Start a discussion</h3>
                <button type="button" onClick={() => setForumComposerOpen(false)} aria-label="Close discussion form" className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"><X className="h-4 w-4" /></button>
              </div>
              <div className="grid gap-3 sm:grid-cols-[180px_1fr]">
                <select value={forumCategory} onChange={event => setForumCategory(event.target.value as typeof forumCategory)} className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs font-bold">
                  <option value="QUESTION">Question</option>
                  <option value="ERROR">Report an error</option>
                  <option value="DISCUSSION">Discussion</option>
                </select>
                <input value={forumTitle} onChange={event => setForumTitle(event.target.value)} maxLength={160} required placeholder="Give your post a clear title" className="rounded-xl border border-slate-200 px-3 py-2.5 text-xs outline-none focus:border-indigo-400" />
              </div>
              <textarea value={forumBody} onChange={event => setForumBody(event.target.value)} maxLength={8000} required rows={4} placeholder="Include the course, what you tried, and any relevant error details..." className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-xs outline-none focus:border-indigo-400" />
              <button disabled={submitting} className="rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-indigo-700 disabled:opacity-50">{submitting ? 'Posting...' : 'Publish discussion'}</button>
            </form>
          )}

          {forumPosts.map(post => {
            const platformAnnouncement = post.instituteId === 'SYSTEM';
            const canReply = post.status === 'OPEN' && (!platformAnnouncement || isSuperAdmin);
            return (
              <article key={post.id} className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex min-w-0 items-start gap-3">
                    <span className={`mt-0.5 rounded-xl p-2.5 ${post.category === 'ERROR' ? 'bg-rose-50 text-rose-600' : post.category === 'QUESTION' ? 'bg-amber-50 text-amber-600' : 'bg-blue-50 text-blue-600'}`}>
                      {post.category === 'ERROR' ? <ShieldAlert className="h-4 w-4" /> : post.category === 'QUESTION' ? <CircleHelp className="h-4 w-4" /> : <MessageSquareText className="h-4 w-4" />}
                    </span>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[9px] font-extrabold uppercase tracking-wide text-slate-600">{post.category}</span>
                        <span className={`rounded-full px-2.5 py-1 text-[9px] font-extrabold ${post.status === 'RESOLVED' ? 'bg-emerald-50 text-emerald-700' : 'bg-blue-50 text-blue-700'}`}>
                          {post.status === 'RESOLVED' ? 'Resolved' : 'Open'}
                        </span>
                        {platformAnnouncement && <span className="rounded-full bg-purple-50 px-2.5 py-1 text-[9px] font-extrabold text-purple-700">Platform-wide</span>}
                      </div>
                      <h3 className="mt-2 text-base font-black text-slate-900">{post.title}</h3>
                      <p className="mt-1 text-[11px] text-slate-500">{post.authorName} · {post.authorRole.replaceAll('_', ' ')} · {formatTime(post.createdAt)}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {post.status === 'OPEN' && (post.authorId === currentUser.id || isStaff) && (
                      <button onClick={() => void updatePost(post.id, 'resolve')} className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-3 py-2 text-[10px] font-bold text-emerald-700 hover:bg-emerald-100">
                        <Check className="h-3.5 w-3.5" /> Resolve
                      </button>
                    )}
                    {isSuperAdmin && (
                      <button onClick={() => void updatePost(post.id, 'hide')} aria-label="Hide discussion" className="rounded-lg p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600">
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>
                <p className="mt-4 whitespace-pre-wrap text-sm leading-6 text-slate-700">{post.body}</p>
                {post.replies.length > 0 && (
                  <div className="mt-4 space-y-3 border-l-2 border-slate-100 pl-4">
                    {post.replies.map(reply => (
                      <div key={reply.id} className="rounded-2xl bg-slate-50 p-3">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-[10px]">
                          <span className="font-extrabold text-slate-800">{reply.authorName} <span className="font-medium text-slate-400">· {reply.authorRole.replaceAll('_', ' ')}</span></span>
                          <span className="text-slate-400">{formatTime(reply.createdAt)}</span>
                        </div>
                        <p className="mt-1 whitespace-pre-wrap text-xs leading-5 text-slate-700">{reply.body}</p>
                      </div>
                    ))}
                  </div>
                )}
                {canReply && (
                  <form onSubmit={event => void replyToPost(event, post.id)} className="mt-4 flex gap-2">
                    <input
                      value={replyDrafts[post.id] || ''}
                      onChange={event => setReplyDrafts(current => ({ ...current, [post.id]: event.target.value }))}
                      maxLength={4000}
                      placeholder="Add a helpful reply..."
                      className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs outline-none focus:border-blue-400"
                    />
                    <button disabled={submitting || !(replyDrafts[post.id] || '').trim()} aria-label="Send reply" className="rounded-xl bg-slate-900 px-3 text-white hover:bg-slate-700 disabled:opacity-50"><Send className="h-4 w-4" /></button>
                  </form>
                )}
              </article>
            );
          })}
          {forumPosts.length === 0 && <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-12 text-center text-sm text-slate-500">No discussions yet. Start the first one.</div>}
        </section>
      ) : (
        <section className="space-y-5">
          <div className="flex flex-col justify-between gap-3 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center">
            <div>
              <h2 className="text-lg font-black text-slate-900">Community career board</h2>
              <p className="mt-1 text-xs text-slate-500">
                {demoMode
                  ? 'Openings below come from your workspace job manager and are stored locally for this demo.'
                  : 'Tutor opportunities are reviewed by Super Admin before students can see them.'}
              </p>
            </div>
            {isStaff && (demoMode
              ? onNavigate && <button onClick={() => onNavigate('jobs')} className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-indigo-700"><BriefcaseBusiness className="h-4 w-4" /> Manage job openings</button>
              : <button onClick={() => setJobComposerOpen(true)} className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-indigo-700"><Plus className="h-4 w-4" /> Post an opening</button>)}
            {currentUser.role === 'STUDENT' && onNavigate && <button onClick={() => onNavigate('careers')} className="rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-bold text-white hover:bg-slate-700">Browse & apply</button>}
          </div>

          {!demoMode && jobComposerOpen && (
            <form onSubmit={createJobPost} className="space-y-4 rounded-3xl border border-indigo-100 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-black text-slate-900">Create a job opening</h3>
                  <p className="mt-1 text-[11px] text-slate-500">{isSuperAdmin ? 'Super Admin posts publish immediately.' : 'Tutor posts are sent to Super Admin for approval.'}</p>
                </div>
                <button type="button" onClick={() => setJobComposerOpen(false)} aria-label="Close job form" className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"><X className="h-4 w-4" /></button>
              </div>
              <div className="grid gap-3 md:grid-cols-2">
                <input required maxLength={160} placeholder="Company" value={jobForm.companyName} onChange={event => setJobForm(current => ({ ...current, companyName: event.target.value }))} className="rounded-xl border border-slate-200 px-3 py-2.5 text-xs" />
                <input required maxLength={160} placeholder="Job title" value={jobForm.jobTitle} onChange={event => setJobForm(current => ({ ...current, jobTitle: event.target.value }))} className="rounded-xl border border-slate-200 px-3 py-2.5 text-xs" />
                <input required maxLength={160} placeholder="Location" value={jobForm.location} onChange={event => setJobForm(current => ({ ...current, location: event.target.value }))} className="rounded-xl border border-slate-200 px-3 py-2.5 text-xs" />
                <div className="grid grid-cols-2 gap-3">
                  <select value={jobForm.workMode} onChange={event => setJobForm(current => ({ ...current, workMode: event.target.value }))} className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs"><option value="REMOTE">Remote</option><option value="HYBRID">Hybrid</option><option value="ON_SITE">On-site</option></select>
                  <select value={jobForm.employmentType} onChange={event => setJobForm(current => ({ ...current, employmentType: event.target.value }))} className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs"><option value="FULL_TIME">Full-time</option><option value="INTERNSHIP">Internship</option><option value="CONTRACT">Contract</option></select>
                </div>
                <input required maxLength={80} placeholder="Experience required" value={jobForm.experienceRequired} onChange={event => setJobForm(current => ({ ...current, experienceRequired: event.target.value }))} className="rounded-xl border border-slate-200 px-3 py-2.5 text-xs" />
                <input required maxLength={100} placeholder="Salary range" value={jobForm.salaryRange} onChange={event => setJobForm(current => ({ ...current, salaryRange: event.target.value }))} className="rounded-xl border border-slate-200 px-3 py-2.5 text-xs" />
                <input required placeholder="Technologies (comma separated)" value={jobForm.requiredTechnologies} onChange={event => setJobForm(current => ({ ...current, requiredTechnologies: event.target.value }))} className="rounded-xl border border-slate-200 px-3 py-2.5 text-xs" />
                <div className="grid grid-cols-2 gap-3">
                  <input required type="date" min={new Date().toISOString().slice(0, 10)} value={jobForm.deadline} onChange={event => setJobForm(current => ({ ...current, deadline: event.target.value }))} className="rounded-xl border border-slate-200 px-3 py-2.5 text-xs" />
                  <input required type="number" min="1" max="10000" value={jobForm.vacancies} onChange={event => setJobForm(current => ({ ...current, vacancies: event.target.value }))} className="rounded-xl border border-slate-200 px-3 py-2.5 text-xs" />
                </div>
              </div>
              <textarea required maxLength={8000} rows={4} placeholder="Role description" value={jobForm.description} onChange={event => setJobForm(current => ({ ...current, description: event.target.value }))} className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-xs" />
              <textarea required maxLength={1000} rows={2} placeholder="Eligibility criteria" value={jobForm.eligibilityCriteria} onChange={event => setJobForm(current => ({ ...current, eligibilityCriteria: event.target.value }))} className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-xs" />
              <textarea required maxLength={1000} rows={2} placeholder="Application instructions" value={jobForm.applicationInstructions} onChange={event => setJobForm(current => ({ ...current, applicationInstructions: event.target.value }))} className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-xs" />
              <button disabled={submitting} className="rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-indigo-700 disabled:opacity-50">{submitting ? 'Submitting...' : 'Submit job opening'}</button>
            </form>
          )}

          {isStaff && managedJobs.length > 0 && (
            <div className="space-y-3">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500">{isSuperAdmin ? 'Review and manage posts' : 'Your submissions'}</h3>
              {managedJobs.map(job => (
                <article key={job.id} className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center">
                  <div>
                    <h4 className="font-bold text-slate-900">{job.jobTitle} <span className="font-medium text-slate-500">· {job.companyName}</span></h4>
                    <p className="mt-1 text-[11px] text-slate-500">Submitted by {job.postedByName} · {job.instituteId} · {formatTime(job.postedAt)}</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`rounded-full px-2.5 py-1 text-[10px] font-extrabold ${
                      job.approvalStatus === 'ACTIVE' ? 'bg-emerald-50 text-emerald-700' :
                      job.approvalStatus === 'PENDING_APPROVAL' ? 'bg-amber-50 text-amber-700' :
                      'bg-slate-100 text-slate-600'
                    }`}>{displayJobStatus(job.approvalStatus)}</span>
                    {isSuperAdmin && job.approvalStatus === 'PENDING_APPROVAL' && (
                      <>
                        <button onClick={() => void moderateJob(job.id, 'APPROVE')} className="rounded-lg bg-emerald-600 px-3 py-2 text-[10px] font-bold text-white hover:bg-emerald-700">Approve</button>
                        <button onClick={() => void moderateJob(job.id, 'REJECT')} className="rounded-lg bg-rose-50 px-3 py-2 text-[10px] font-bold text-rose-700 hover:bg-rose-100">Reject</button>
                      </>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}

          <div>
            <h3 className="mb-3 text-xs font-extrabold uppercase tracking-wider text-slate-500">Published openings</h3>
            {publishedJobs.length === 0 ? (
              <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-12 text-center text-sm text-slate-500">No approved openings are available yet.</div>
            ) : (
              <div className="grid gap-4 md:grid-cols-2">
                {publishedJobs.map(job => (
                  <article key={job.id} className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="text-xs font-bold text-indigo-700">{job.companyName}</div>
                        <h3 className="mt-1 text-lg font-black text-slate-900">{job.jobTitle}</h3>
                      </div>
                      <BriefcaseBusiness className="h-5 w-5 text-indigo-500" />
                    </div>
                    <p className="mt-3 line-clamp-3 text-xs leading-5 text-slate-600">{job.description}</p>
                    <div className="mt-4 flex flex-wrap gap-1.5">
                      {job.requiredTechnologies.map(technology => <span key={technology} className="rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-bold text-slate-600">{technology}</span>)}
                    </div>
                    <div className="mt-4 grid grid-cols-2 gap-2 border-t border-slate-100 pt-3 text-[10px] text-slate-500">
                      <span>{job.location} · {job.workMode.replaceAll('_', ' ')}</span>
                      <span>{job.employmentType.replaceAll('_', ' ')}</span>
                      <span>{job.salaryRange}</span>
                      <span>Deadline {job.deadline}</span>
                    </div>
                    {currentUser.role === 'STUDENT' && onNavigate && (
                      <button onClick={() => onNavigate('careers')} className="mt-4 w-full rounded-xl bg-blue-600 px-3 py-2.5 text-xs font-bold text-white hover:bg-blue-700">View details & apply</button>
                    )}
                  </article>
                ))}
              </div>
            )}
          </div>
        </section>
      )}
    </div>
  );
}
