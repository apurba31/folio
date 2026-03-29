export enum UserRole {
  MEMBER = 'ROLE_MEMBER',
  LIBRARIAN = 'ROLE_LIBRARIAN',
  ADMIN = 'ROLE_ADMIN',
}

export enum MembershipTier {
  BASIC = 'BASIC',
  PREMIUM = 'PREMIUM',
  SCHOLAR = 'SCHOLAR',
}

export interface MemberProfile {
  googleSub: string
  email: string
  displayName: string
  avatarUrl: string | null
  role: UserRole
  membershipTier: MembershipTier
  joinDate: string
}

export type AuthenticatedUser = MemberProfile & { credential: string }

export interface AuthState {
  credential: string | null
  profile: MemberProfile | null
  isLoading: boolean
  error: string | null
}

export interface UpdateProfileRequest {
  displayName?: string
  bio?: string
}
