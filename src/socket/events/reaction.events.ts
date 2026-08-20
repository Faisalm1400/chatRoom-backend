import { Server, Socket } from "socket.io";

import { ReactionService } from "../../modules/reactions/reactions.service";
import { prisma } from "../../lib/prisma";

const reactionService = new ReactionService();

export function registerReactionEvents(io: Server, socket: Socket) {
  const userId = socket.data.userId;

  /**
   * ==========================================
   * reaction:add
   * ==========================================
   *
   * Client sends:
   *
   * {
   *   "messageId": "...",
   *   "emoji": "❤️"
   * }
   */
  socket.on("reaction:add", async (data, callback) => {
    try {
      const { messageId, emoji } = data;

      if (!messageId) {
        return callback?.({
          success: false,
          message: "Message ID is required",
        });
      }

      if (!emoji) {
        return callback?.({
          success: false,
          message: "Emoji is required",
        });
      }

      /**
       * Get message conversation.
       *
       * This is needed so we can broadcast
       * the reaction to the correct room.
       */
      const message = await prisma.message.findUnique({
        where: {
          id: messageId,
        },
        select: {
          conversationId: true,
        },
      });

      if (!message) {
        return callback?.({
          success: false,
          message: "Message not found",
        });
      }

      /**
       * Use the existing service.
       */
      const reaction = await reactionService.addReaction(
        userId,
        messageId,
        emoji,
      );

      /**
       * Notify everyone in the conversation.
       */
      io.to(`conversation:${message.conversationId}`).emit(
        "reaction:added",
        reaction,
      );

      /**
       * Acknowledge sender.
       */
      callback?.({
        success: true,
        data: reaction,
      });
    } catch (error) {
      console.error("reaction:add error:", error);

      callback?.({
        success: false,
        message:
          error instanceof Error ? error.message : "Failed to add reaction",
      });
    }
  });

  /**
   * ==========================================
   * reaction:remove
   * ==========================================
   *
   * Client sends:
   *
   * {
   *   "messageId": "..."
   * }
   */
  socket.on("reaction:remove", async (data, callback) => {
    try {
      const { messageId } = data;

      if (!messageId) {
        return callback?.({
          success: false,
          message: "Message ID is required",
        });
      }

      /**
       * Get message conversation.
       */
      const message = await prisma.message.findUnique({
        where: {
          id: messageId,
        },
        select: {
          conversationId: true,
        },
      });

      if (!message) {
        return callback?.({
          success: false,
          message: "Message not found",
        });
      }

      /**
       * Remove using existing service.
       */
      await reactionService.removeReaction(userId, messageId);

      /**
       * Notify conversation members.
       */
      io.to(`conversation:${message.conversationId}`).emit("reaction:removed", {
        messageId,
        userId,
      });

      /**
       * Acknowledge sender.
       */
      callback?.({
        success: true,
        message: "Reaction removed successfully",
      });
    } catch (error) {
      console.error("reaction:remove error:", error);

      callback?.({
        success: false,
        message:
          error instanceof Error ? error.message : "Failed to remove reaction",
      });
    }
  });
}
