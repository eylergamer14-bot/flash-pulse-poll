// FlashPolls - Unified type system for polls, versus, and feed content

export interface User {
  id: string;
  username: string;
  avatar_url?: string;
  bio?: string;
  is_admin: boolean;
  is_verified: boolean;
  created_at: string;
}

export interface PollOption {
  id: string;
  poll_id: string;
  text: string;
  image_url?: string;
  order_index: number;
  votes_count?: number;
}

export interface Vote {
  id: string;
  poll_id: string;
  option_id: string;
  user_id?: string;
  device_id?: string;
  created_at: string;
}

export interface Like {
  id: string;
  poll_id: string;
  user_id: string;
  created_at: string;
}

export interface Comment {
  id: string;
  poll_id: string;
  user_id: string;
  text: string;
  created_at: string;
  user?: User;
}

export type PollType = 'poll' | 'versus';
export type PollCategory = 'general' | 'entertainment' | 'sports' | 'tech' | 'lifestyle' | 'politics';

export interface BasePoll {
  id: string;
  user_id: string;
  type: PollType;
  title: string;
  description?: string;
  category: PollCategory;
  is_global: boolean;
  expires_at?: string;
  created_at: string;
  
  // Computed counts (from aggregation)
  votes_count: number;
  likes_count: number;
  comments_count: number;
  
  // Relations
  user?: User;
  options: PollOption[];
  user_vote?: Vote;
  user_like?: Like;
  
  // For trending algorithm
  trending_score?: number;
}

// Poll-specific interface
export interface Poll extends BasePoll {
  type: 'poll';
}

// Versus-specific interface (exactly 2 options)
export interface Versus extends BasePoll {
  type: 'versus';
  options: [PollOption, PollOption]; // Exactly 2 options
}

// Union type for all poll content
export type PollContent = Poll | Versus;

// Feed section types
export interface GlobalDailyPoll extends BasePoll {
  is_global: true;
}

export interface SponsoredPoll extends BasePoll {
  brand?: {
    id: string;
    name: string;
    logo_url: string;
  };
}

export interface TrendingPoll extends BasePoll {
  trending_score: number;
}

// Feed section classification
export interface FeedSection {
  globalDaily?: GlobalDailyPoll;
  sponsored: SponsoredPoll[];
  trending: TrendingPoll[];
  featuredVersus?: Versus;
  community: PollContent[];
}

// API response types
export interface PaginatedResponse<T> {
  data: T[];
  hasMore: boolean;
  nextCursor?: string;
}

export interface CreatePollRequest {
  type: PollType;
  title: string;
  description?: string;
  category: PollCategory;
  options: Array<{
    text: string;
    image_url?: string;
  }>;
  expires_at?: string;
}

export interface VoteRequest {
  poll_id: string;
  option_id: string;
  device_id?: string; // For guest voting
}

// Realtime event types
export interface RealtimeVoteEvent {
  poll_id: string;
  option_id: string;
  votes_count: number;
  total_votes: number;
}

export interface RealtimeLikeEvent {
  poll_id: string;
  likes_count: number;
}

export interface RealtimeCommentEvent {
  poll_id: string;
  comments_count: number;
  comment: Comment;
}

// Auth types
export interface AuthUser {
  id: string;
  email: string;
  profile?: User;
}

export interface GuestSession {
  device_id: string;
  created_at: string;
}

// Admin types
export interface AdminStats {
  total_users: number;
  active_users_24h: number;
  total_polls: number;
  polls_today: number;
  total_votes: number;
  votes_today: number;
}

export interface Report {
  id: string;
  source_type: 'poll' | 'comment' | 'user';
  source_id: string;
  reported_by: string;
  reason: string;
  created_at: string;
  status: 'pending' | 'approved' | 'rejected';
}