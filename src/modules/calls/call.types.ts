
export type CallType = "AUDIO" | "VIDEO";

export type CallStatus =
  | "INITIATED"
  | "RINGING"
  | "ACCEPTED"
  | "REJECTED"
  | "MISSED"
  | "CANCELLED"
  | "ENDED"
  | "FAILED";

export interface StartCallData {
  conversationId: string;
  targetUserId: string;
  type: CallType;
}

export interface CallActionData {
  callId: string;
  targetUserId: string;
}

export interface OfferData extends CallActionData {
  offer: RTCSessionDescriptionInit;
}

export interface AnswerData extends CallActionData {
  answer: RTCSessionDescriptionInit;
}

export interface IceCandidateData extends CallActionData {
  candidate: RTCIceCandidateInit;
}

export interface CallResponse {
  success: boolean;
  message?: string;
  data?: unknown;
}

export interface CallParticipant {
  callerId: string;
  receiverId: string;
}
