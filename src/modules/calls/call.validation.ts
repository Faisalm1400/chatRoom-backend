
import { z } from "zod";

export const startCallSchema = z.object({
  conversationId: z.string().uuid(),
  targetUserId: z.string().uuid(),
  type: z.enum(["AUDIO", "VIDEO"]),
});

export const callActionSchema = z.object({
  callId: z.string().uuid(),
});

export const offerSchema = callActionSchema.extend({
  targetUserId: z.string().uuid(),
  offer: z.object({
    type: z.literal("offer"),
    sdp: z.string().min(1),
  }),
});

export const answerSchema = callActionSchema.extend({
  targetUserId: z.string().uuid(),
  answer: z.object({
    type: z.literal("answer"),
    sdp: z.string().min(1),
  }),
});

export const iceCandidateSchema = callActionSchema.extend({
  targetUserId: z.string().uuid(),
  candidate: z.object({
    candidate: z.string().min(1),
    sdpMid: z.string().nullable().optional(),
    sdpMLineIndex: z.number().int().nullable().optional(),
    usernameFragment: z.string().nullable().optional(),
  }),
});
