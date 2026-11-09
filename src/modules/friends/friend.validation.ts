import { z } from "zod";

export const sendFriendRequestSchema = z.object({
    addresseeId: z.string().uuid(),
});

export const friendRequestIdSchema = z.object({
    requestId: z.string().uuid(),
});