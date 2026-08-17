import { Router } from "express";

import {
  createConversationSchema,
  addConversationMemberSchema,
  updateConversationSchema,
  updateDeleteAfterReadMinutesSchema,
} from "./conversations.validation";

import {
  ConversationController,
} from "./conversations.controller";

import { authMiddleware } from "../../middlewares/auth.middleware";
import { validate } from "../../middlewares/validate.middleware";

const router = Router();

const conversationController =
  new ConversationController();

// All conversation routes require authentication
router.use(authMiddleware);

/**
 * POST /api/v1/conversations
 *
 * Create DIRECT or GROUP conversation
 */
router.post(
  "/",
  validate(
    createConversationSchema,
    "body",
  ),
  conversationController.createConversation.bind(
    conversationController,
  ),
);

/**
 * GET /api/v1/conversations
 *
 * Get current user's conversations
 */
router.get(
  "/",
  conversationController.getMyConversations.bind(
    conversationController,
  ),
);

/**
 * GET /api/v1/conversations/:conversationId
 *
 * Get a specific conversation
 */
router.get(
  "/:conversationId",
  conversationController.getConversation.bind(
    conversationController,
  ),
);

router.patch(
  "/:conversationId/delete-timer",
  validate(
    updateDeleteAfterReadMinutesSchema,
    "body",
  ),
  conversationController.updateDeleteAfterReadMinutes.bind(
    conversationController,
  ),
);

/**
 * PATCH /api/v1/conversations/:conversationId
 *
 * Update group information
 *
 * Example:
 * {
 *   "name": "Avengers Group",
 *   "avatarUrl": "https://..."
 * }
 */
router.patch(
  "/:conversationId",
  validate(
    updateConversationSchema,
    "body",
  ),
  conversationController.updateConversation.bind(
    conversationController,
  ),
);

/**
 * POST /api/v1/conversations/:conversationId/members
 *
 * Add member to group
 */
router.post(
  "/:conversationId/members",
  validate(
    addConversationMemberSchema,
    "body",
  ),
  conversationController.addMember.bind(
    conversationController,
  ),
);

/**
 * DELETE /api/v1/conversations/:conversationId/members/:userId
 *
 * Remove member from group
 */
router.delete(
  "/:conversationId/members/:userId",
  conversationController.removeMember.bind(
    conversationController,
  ),
);

/**
 * POST /api/v1/conversations/:conversationId/leave
 *
 * Current authenticated user leaves the group
 */
router.post(
  "/:conversationId/leave",
  conversationController.leaveConversation.bind(
    conversationController,
  ),
);

/**
 * DELETE /api/v1/conversations/:conversationId
 *
 * Delete conversation
 */
router.delete(
  "/:conversationId",
  conversationController.deleteConversation.bind(
    conversationController,
  ),
);

export const conversationRouter = router;