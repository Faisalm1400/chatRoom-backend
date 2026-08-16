import { z } from "zod";

export const addReactionSchema = z.object({
  emoji: z
    .string()
    .trim()
    .min(1, "Reaction is required")
    .max(20, "Reaction is too long"),
});

export const reactionParamsSchema = z.object({
  messageId: z
    .string()
    .uuid("Invalid message ID"),

  emoji: z
    .string()
    .min(1)
    .max(20),
});