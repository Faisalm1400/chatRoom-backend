export type MessageType =
  | "TEXT"
  | "IMAGE"
  | "VIDEO"
  | "AUDIO"
  | "FILE";

export interface MessageAttachmentInput {
  url: string;
  fileName: string;
  mimeType: string;
  size: number;
  width?: number;
  height?: number;
}

export type SendMessageInput =
  | {
      type: "TEXT";
      content: string;
      attachment?: never;
    }
  | {
      type: "IMAGE" | "VIDEO" | "AUDIO" | "FILE";
      content?: string;
      attachment: MessageAttachmentInput;
    };

export interface UpdateMessageInput {
  content: string;
}

export interface MessageParams {
  messageId: string;
}

export interface ConversationMessageParams {
  conversationId: string;
}