export interface PollOption {
  id: string
  text: string
  position: number
  vote_count?: number
}

export interface Poll {
  id: string
  title: string
  description?: string
  options: PollOption[]
  is_active: boolean
  allow_multiple: boolean
  auth_required: boolean
  show_voters: boolean
  starts_at?: string
  expires_at?: string
  created_at: string
  creator_id: string
  total_votes?: number
  tallies?: Record<string, number>
  live_tallies?: Record<string, number>
  user_votes?: string[]
}

export interface PollCreate {
  title: string
  description?: string
  options: { text: string }[]
  allow_multiple?: boolean
  auth_required?: boolean
  show_voters?: boolean
  starts_at?: string
  expires_at?: string
}

export interface VoteResult {
  poll_id: string
  option_ids: string[]
  voted_at: string
}

export interface Survey {
  id: string
  title: string
  description?: string
  polls: Poll[]
  created_at: string
  creator_id: string
}

export interface SurveyCreate {
  title: string
  description?: string
  polls: {
    title: string
    options: { text: string }[]
  }[]
}

export interface OptionAnalytics {
  id?: string
  option_id?: string
  text: string
  votes?: number
  vote_count?: number
  percentage: number
}

export interface VoterAudit {
  username: string
  option_id: string
  option_text?: string
  voted_at: string
}

export interface Analytics {
  poll_id: string
  title?: string
  is_active?: boolean
  total_votes: number
  unique_voters?: number
  options: OptionAnalytics[]
  show_voters?: boolean
  voters?: VoterAudit[]
  started_at?: string
  completion_rate?: number
}

export interface User {
  id: string
  username: string
  email: string
  provider?: string
}

export interface VoteHistory {
  poll_id: string
  poll_title: string
  option_id: string
  option_text: string
  voted_at: string
}

export interface UserHistoryResponse {
  user_id: string
  total_votes_cast: number
  history: VoteHistory[]
}

export interface TallyUpdate {
  type: 'tally_update'
  poll_id: string
  tallies: Record<string, number>
  total_votes: number
  timestamp: string
}

export interface SSEInitPayload {
  type: 'init'
  poll_id: string
  title: string
  is_active: boolean
  show_voters: boolean
  tallies: Record<string, number>
  total_votes: number
  voters: { username: string; option_id: string }[] | null
}
