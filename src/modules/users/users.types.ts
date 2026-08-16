export interface UpdateProfileInput {
  displayName?: string;
  avatarUrl?: string;
  bio?: string;
}

export interface UserResponse {
  id: string;
  username: string;
  email?: string;
  status?: string;
  profile: {
    displayName: string | null;
    avatarUrl: string | null;
    bio: string | null;
    lastSeenAt?: Date | null;
  } | null;
}