import { Request, Response, NextFunction } from "express";

import { MessageService } from "./messages.service";

const messageService = new MessageService();

export class MessageController {
  /**
   * POST /conversations/:conversationId/messages
   */
  async sendMessage(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const conversationId = req.params.conversationId;

      if (typeof conversationId !== "string") {
        throw new Error("Invalid conversation ID");
      }

      const message = await messageService.sendMessage(
        req.user!.id,
        conversationId,
        res.locals.validated,
      );

      res.status(201).json({
        success: true,
        message: "Message sent successfully",
        data: message,
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * GET /conversations/:conversationId/messages
   */
  async getMessages(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const conversationId = req.params.conversationId;

      if (typeof conversationId !== "string") {
        throw new Error("Invalid conversation ID");
      }

      const messages = await messageService.getMessages(
        req.user!.id,
        conversationId,
      );

      res.status(200).json({
        success: true,
        data: messages,
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * POST /messages/:messageId/read
   *
   * Marks a message as read.
   *
   * Body:
   * {
   *   "readAfterMinutes": 5
   * }
   *
   * Body can also be empty.
   */
  async markMessageAsRead(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const { conversationId, messageId } = req.params;

      if (typeof conversationId !== "string" || typeof messageId !== "string") {
        throw new Error("Invalid conversation ID or message ID");
      }

      const result = await messageService.markMessageAsRead(
        req.user!.id,
        messageId,
        conversationId,
      );

      res.status(200).json({
        success: true,
        message: "Message marked as read",
        data: result,
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * PATCH /messages/:messageId
   */
  async updateMessage(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const messageId = req.params.messageId;

      if (typeof messageId !== "string") {
        throw new Error("Invalid message ID");
      }

      const message = await messageService.updateMessage(
        req.user!.id,
        messageId,
        res.locals.validated,
      );

      res.status(200).json({
        success: true,
        message: "Message updated successfully",
        data: message,
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * DELETE /messages/:messageId
   */
  async deleteMessage(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const messageId = req.params.messageId;

      if (typeof messageId !== "string") {
        throw new Error("Invalid message ID");
      }

      const message = await messageService.deleteMessage(
        req.user!.id,
        messageId,
      );

      res.status(200).json({
        success: true,
        message: "Message deleted successfully",
        data: message,
      });
    } catch (error) {
      next(error);
    }
  }
}
