import type { ChatConversation, ChatMessage, ForumPost } from '@/types/community';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || '';
export const COMMUNITY_DEMO_STORAGE_KEY = 'learnsphere_community_demo_v1';

export class CommunityApiError extends Error {
  constructor(message: string, public readonly status?: number) {
    super(message);
    this.name = 'CommunityApiError';
  }
}

export interface CommunityDemoState {
  conversations: ChatConversation[];
  messages: ChatMessage[];
  forumPosts: ForumPost[];
}

const EMPTY_COMMUNITY_DEMO_STATE: CommunityDemoState = {
  conversations: [],
  messages: [],
  forumPosts: []
};

export function isCommunityServiceConfigured(): boolean {
  return Boolean(API_BASE);
}

export function readCommunityDemoState(): CommunityDemoState {
  if (typeof window === 'undefined') return EMPTY_COMMUNITY_DEMO_STATE;

  try {
    const stored = window.localStorage.getItem(COMMUNITY_DEMO_STORAGE_KEY);
    if (!stored) return EMPTY_COMMUNITY_DEMO_STATE;

    const parsed: unknown = JSON.parse(stored);
    if (typeof parsed !== 'object' || parsed === null) {
      throw new Error('Stored community demo data is invalid.');
    }

    const state = parsed as Partial<CommunityDemoState>;
    if (!Array.isArray(state.conversations) || !Array.isArray(state.messages) || !Array.isArray(state.forumPosts)) {
      throw new Error('Stored community demo data is incomplete.');
    }

    return {
      conversations: state.conversations,
      messages: state.messages,
      forumPosts: state.forumPosts
    };
  } catch (error) {
    console.error('Could not read local community demo data.', error);
    throw new CommunityApiError('Could not load local community demo data. Clear this site’s community storage and try again.');
  }
}

export function updateCommunityDemoState(
  update: (state: CommunityDemoState) => CommunityDemoState
): CommunityDemoState {
  const nextState = update(readCommunityDemoState());
  try {
    window.localStorage.setItem(COMMUNITY_DEMO_STORAGE_KEY, JSON.stringify(nextState));
  } catch (error) {
    console.error('Could not save local community demo data.', error);
    throw new CommunityApiError('Could not save community demo data in this browser.');
  }
  return nextState;
}

export function getCommunityToken(): string | null {
  if (typeof window === 'undefined') return null;
  return window.sessionStorage.getItem('ls_auth_token');
}

export function getCommunityWebSocketUrl(): string {
  if (typeof window === 'undefined') throw new CommunityApiError('Chat is only available in a browser.');
  if (!API_BASE) throw new CommunityApiError('Set NEXT_PUBLIC_API_URL to connect to the community service.');

  const url = new URL(`${API_BASE.replace(/\/+$/, '')}/api/ws`, window.location.href);
  url.protocol = url.protocol === 'https:' ? 'wss:' : 'ws:';
  return url.toString();
}

export async function communityRequest<T>(
  path: string,
  options: RequestInit & { instituteId?: string } = {}
): Promise<T> {
  if (!API_BASE) throw new CommunityApiError('Set NEXT_PUBLIC_API_URL to connect to the community service.');
  const token = getCommunityToken();
  if (!token) throw new CommunityApiError('Your backend session has expired. Sign out and sign in again.');

  const { instituteId, headers: requestHeaders, ...requestOptions } = options;
  const headers = new Headers(requestHeaders);
  headers.set('Authorization', `Bearer ${token}`);
  headers.set('Accept', 'application/json');
  if (requestOptions.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (instituteId) headers.set('X-Institute-Id', instituteId);

  let response: Response;
  try {
    response = await fetch(`${API_BASE.replace(/\/+$/, '')}/api/community${path}`, {
      ...requestOptions,
      headers
    });
  } catch (error) {
    console.error('The community API request could not be completed.', error);
    throw new CommunityApiError('Could not reach the LearnSphere community service.');
  }

  const responseText = await response.text();
  let payload: unknown = null;
  if (responseText) {
    try {
      payload = JSON.parse(responseText);
    } catch (error) {
      console.error('The community API returned invalid JSON.', error);
      throw new CommunityApiError('The community service returned an invalid response.', response.status);
    }
  }
  if (!response.ok) {
    const body = typeof payload === 'object' && payload !== null
      ? payload as Record<string, unknown>
      : {};
    const message = typeof body.message === 'string'
      ? body.message
      : typeof body.detail === 'string'
        ? body.detail
        : `Community request failed (${response.status}).`;
    throw new CommunityApiError(message, response.status);
  }
  return payload as T;
}
