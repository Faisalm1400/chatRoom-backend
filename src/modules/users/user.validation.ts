import { z } from "zod";

export const updateProfileSchema = z.object({
  displayName: z
    .string()
    .trim()
    .min(1, "Display name cannot be empty")
    .max(50, "Display name must not exceed 50 characters")
    .optional(),

  avatarUrl: z
    .string()
    .url("Invalid avatar URL")
    .optional(),

  bio: z
    .string()
    .trim()
    .max(500, "Bio must not exceed 500 characters")
    .optional(),
});

export const userIdSchema = z.object({
  userId: z.string().uuid("Invalid user ID"),
});

export const searchUsersSchema = z.object({
  q: z
    .string()
    .trim()
    .min(1, "Search query is required")
    .max(50, "Search query is too long"),
});