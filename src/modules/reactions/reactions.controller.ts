import {
  Request,
  Response,
  NextFunction,
} from "express";

import { ReactionService } from "./reactions.service";

const reactionService =
  new ReactionService();

export class ReactionController {
  /**
   * POST /messages/:messageId/reactions
   */
  async addReaction(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const messageId =
        req.params.messageId;

      if (
        typeof messageId !== "string"
      ) {
        throw new Error(
          "Invalid message ID",
        );
      }

      const { emoji } =
        res.locals.validated;

      const result =
        await reactionService.addReaction(
          req.user!.id,
          messageId,
          emoji,
        );

      res.status(201).json({
        success: true,
        message:
          "Reaction added successfully",
        data: result,
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * DELETE /messages/:messageId/reactions
   */
  async removeReaction(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const messageId =
        req.params.messageId;

      if (
        typeof messageId !== "string"
      ) {
        throw new Error(
          "Invalid message ID",
        );
      }

      await reactionService.removeReaction(
        req.user!.id,
        messageId,
      );

      res.status(200).json({
        success: true,
        message:
          "Reaction removed successfully",
      });
    } catch (error) {
      next(error);
    }
  }
}