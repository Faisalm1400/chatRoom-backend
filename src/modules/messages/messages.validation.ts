import { z } from "zod";

const attachmentSchema = z.object({
  url: z.string().url("Invalid attachment URL"),

  fileName: z
    .string()
    .trim()
    .min(1, "File name is required")
    .max(255, "File name is too long"),

  mimeType: z
    .string()
    .trim()
    .min(1, "MIME type is required"),

  size: z
    .number()
    .int()
    .positive()
    .max(50 * 1024 * 1024, "File size cannot exceed 50MB"),

  width: z.number().int().positive().optional(),

  height: z.number().int().positive().optional(),
});

const textMessageSchema = z.object({
  type: z.literal("TEXT"),

  content: z
    .string()
    .trim()
    .min(1, "Message cannot be empty")
    .max(10000, "Message must not exceed 10000 characters"),
});

const mediaMessageSchema = z.object({
  type: z.enum(["IMAGE", "VIDEO", "AUDIO", "FILE"]),

  content: z
    .string()
    .trim()
    .max(10000, "Caption must not exceed 10000 characters")
    .optional(),

  attachment: attachmentSchema,
});

export const sendMessageSchema = z.discriminatedUnion("type", [
  textMessageSchema,
  mediaMessageSchema,
]);

export const updateMessageSchema = z.object({
  content: z
    .string()
    .trim()
    .min(1, "Message cannot be empty")
    .max(10000, "Message must not exceed 10000 characters"),
});

export const messageIdSchema = z.object({
  messageId: z.string().uuid("Invalid message ID"),
});

export const conversationMessageParamsSchema = z.object({
  conversationId: z.string().uuid("Invalid conversation ID"),
});