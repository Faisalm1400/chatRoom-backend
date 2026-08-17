import { z } from "zod";

/**
 * Create direct conversation
 */
export const createDirectConversationSchema = z.object({
  type: z.literal("DIRECT"),

  userId: z
    .string()
    .uuid("Invalid user ID"),
});

/**
 * Create group conversation
 */
export const createGroupConversationSchema = z.object({
  type: z.literal("GROUP"),

  name: z
    .string()
    .trim()
    .min(1, "Group name is required")
    .max(
      100,
      "Group name must not exceed 100 characters",
    ),

  avatarUrl: z
    .string()
    .url("Invalid avatar URL")
    .optional(),

  memberIds: z
    .array(
      z.string().uuid("Invalid member ID"),
    )
    .min(
      1,
      "At least one member is required",
    ),
});

/**
 * Create conversation
 *
 * Supports:
 * DIRECT
 * GROUP
 */
export const createConversationSchema =
  z.discriminatedUnion("type", [
    createDirectConversationSchema,
    createGroupConversationSchema,
  ]);

/**
 * Conversation ID
 *
 * Used for:
 * GET conversation
 * UPDATE conversation
 * DELETE conversation
 * LEAVE conversation
 */
export const conversationIdSchema = z.object({
  conversationId: z
    .string()
    .uuid("Invalid conversation ID"),
});

/**
 * Add member
 */
export const addConversationMemberSchema =
  z.object({
    userId: z
      .string()
      .uuid("Invalid user ID"),
  });

/**
 * Remove member
 */
export const removeConversationMemberSchema =
  z.object({
    userId: z
      .string()
      .uuid("Invalid user ID"),
  });

/**
 * Update group conversation
 */
export const updateConversationSchema =
  z.object({
    name: z
      .string()
      .trim()
      .min(1, "Group name is required")
      .max(
        100,
        "Group name must not exceed 100 characters",
      )
      .optional(),

    avatarUrl: z
      .string()
      .url("Invalid avatar URL")
      .nullable()
      .optional(),
  })
  .refine(
    (data) =>
      data.name !== undefined ||
      data.avatarUrl !== undefined,
    {
      message:
        "At least one field is required",
    },
  );

  export const updateDeleteAfterReadMinutesSchema =
  z.object({
    minutes: z
      .number()
      .int()
      .refine(
        (value) =>
          [5, 10, 30, 60, 300, 1440].includes(value),
        {
          message:
            "Allowed values: 5, 10, 30, 60, 300, 1440 minutes",
        },
      ),
  });