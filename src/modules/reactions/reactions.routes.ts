import { Router } from "express";

import {addReactionSchema} from "./reactions.validation";

import {
  ReactionController,
} from "./reactions.controller";

import { authMiddleware } from "../../middlewares/auth.middleware";
import { validate } from "../../middlewares/validate.middleware";
import { messageIdSchema } from "../messages/messages.validation";

const router = Router();

const reactionController =
  new ReactionController();

router.use(authMiddleware);

router.post(
  "/messages/:messageId",
  validate(
    messageIdSchema,
    "params",
  ),
  validate(
    addReactionSchema,
    "body",
  ),
  reactionController.addReaction.bind(
    reactionController,
  ),
);

router.delete(
  "/messages/:messageId",
  validate(
    messageIdSchema,
    "params",
  ),
  reactionController.removeReaction.bind(
    reactionController,
  ),
);

export const reactionRouter = router;