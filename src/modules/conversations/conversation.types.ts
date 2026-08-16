export type ConversationType = "DIRECT" | "GROUP";

export type ConversationMemberRole = "MEMBER" | "ADMIN";

export interface CreateDirectConversationInput {
  type: "DIRECT";
  userId: string;
}

export interface CreateGroupConversationInput {
  type: "GROUP";
  name: string;
  avatarUrl?: string;
  memberIds: string[];
}

export interface UpdateConversationInput {
  name?: string;
  avatarUrl?: string | null;
}

export type CreateConversationInput =
  | CreateDirectConversationInput
  | CreateGroupConversationInput;

export interface AddConversationMemberInput {
  userId: string;
}