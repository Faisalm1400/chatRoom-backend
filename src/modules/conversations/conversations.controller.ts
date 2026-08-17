import { Request, Response, NextFunction } from "express";

import { ConversationService } from "./conversations.service";

const conversationService = new ConversationService();

export class ConversationController {
  /**
   * POST /api/v1/conversations
   */
  async createConversation(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const conversation = await conversationService.createConversation(
        req.user!.id,
        res.locals.validated,
      );

      res.status(201).json({
        success: true,
        message: "Conversation created successfully",
        data: conversation,
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * GET /api/v1/conversations
   */
  async getMyConversations(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const conversations = await conversationService.getMyConversations(
        req.user!.id,
      );

      res.status(200).json({
        success: true,
        data: conversations,
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * GET /api/v1/conversations/:conversationId
   */
  async getConversation(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const conversationId = req.params.conversationId;

      if (typeof conversationId !== "string") {
        throw new Error("Invalid conversation ID");
      }

      const conversation = await conversationService.getConversation(
        req.user!.id,
        conversationId,
      );

      res.status(200).json({
        success: true,
        data: conversation,
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * PATCH /api/v1/conversations/:conversationId
   */
  async updateConversation(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const conversationId = req.params.conversationId;

      if (typeof conversationId !== "string") {
        throw new Error("Invalid conversation ID");
      }

      const conversation = await conversationService.updateConversation(
        req.user!.id,
        conversationId,
        res.locals.validated,
      );

      res.status(200).json({
        success: true,
        message: "Conversation updated successfully",
        data: conversation,
      });
    } catch (error) {
      next(error);
    }
  }

async updateDeleteAfterReadMinutes(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const conversationId =
      req.params.conversationId;

    if (typeof conversationId !== "string") {
      throw new Error("Invalid conversation ID");
    }

    const { minutes } = res.locals.validated;

    const conversation =
      await conversationService.updateDeleteAfterReadMinutes(
        req.user!.id,
        conversationId,
        minutes,
      );

    res.status(200).json({
      success: true,
      message:
        "Message delete timer updated successfully",
      data: conversation,
    });
  } catch (error) {
    next(error);
  }
}

  /**
   * POST /api/v1/conversations/:conversationId/members
   */
  async addMember(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const conversationId = req.params.conversationId;

      if (typeof conversationId !== "string") {
        throw new Error("Invalid conversation ID");
      }

      const member = await conversationService.addMember(
        req.user!.id,
        conversationId,
        res.locals.validated,
      );

      res.status(201).json({
        success: true,
        message: "Member added successfully",
        data: member,
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * DELETE /api/v1/conversations/:conversationId/members/:userId
   */
  async removeMember(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const conversationId = req.params.conversationId;

      const memberId = req.params.userId;

      if (typeof conversationId !== "string" || typeof memberId !== "string") {
        throw new Error("Invalid conversation ID or user ID");
      }

      const result = await conversationService.removeMember(
        req.user!.id,
        conversationId,
        memberId,
      );

      res.status(200).json({
        success: true,
        message: "Member removed successfully",
        data: result,
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * POST /api/v1/conversations/:conversationId/leave
   */
  async leaveConversation(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const conversationId = req.params.conversationId;

      if (typeof conversationId !== "string") {
        throw new Error("Invalid conversation ID");
      }

      const result = await conversationService.leaveConversation(
        req.user!.id,
        conversationId,
      );

      res.status(200).json({
        success: true,
        message: "You left the conversation successfully",
        data: result,
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * DELETE /api/v1/conversations/:conversationId
   */
  async deleteConversation(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const conversationId = req.params.conversationId;

      if (typeof conversationId !== "string") {
        throw new Error("Invalid conversation ID");
      }

      const result = await conversationService.deleteConversation(
        req.user!.id,
        conversationId,
      );

      res.status(200).json({
        success: true,
        message: "Conversation deleted successfully",
        data: result,
      });
    } catch (error) {
      next(error);
    }
  }
}
