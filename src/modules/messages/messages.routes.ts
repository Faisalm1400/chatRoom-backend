import { Router } from "express";

import {
  sendMessageSchema,
  updateMessageSchema,
  messageIdSchema,
  conversationMessageParamsSchema,
} from "./messages.validation";

import { MessageController } from "./messages.controller";

import { authMiddleware } from "../../middlewares/auth.middleware";
import { validate } from "../../middlewares/validate.middleware";

const router = Router();

const messageController = new MessageController();

router.use(authMiddleware);

/**
 * GET /api/v1/messages/conversations/:conversationId
 *
 * Get conversation messages
 */
router.get(
  "/conversations/:conversationId",
  validate(conversationMessageParamsSchema, "params"),
  messageController.getMessages.bind(messageController),
);

/**
 * POST /api/v1/messages/conversations/:conversationId
 *
 * Send message
 */
router.post(
  "/conversations/:conversationId",
  validate(conversationMessageParamsSchema, "params"),
  validate(sendMessageSchema, "body"),
  messageController.sendMessage.bind(messageController),
);

router.post(
  "/:messageId/read",
  validate(messageIdSchema, "params"),
  messageController.markMessageAsRead.bind(messageController),
);

/**
 * PATCH /api/v1/messages/:messageId
 *
 * Edit message
 */
router.patch(
  "/:messageId",
  validate(messageIdSchema, "params"),
  validate(updateMessageSchema, "body"),
  messageController.updateMessage.bind(messageController),
);

/**
 * DELETE /api/v1/messages/:messageId
 *
 * Delete message
 */
router.delete(
  "/:messageId",
  validate(messageIdSchema, "params"),
  messageController.deleteMessage.bind(messageController),
);

export const messageRouter = router;
