import { Server, Socket } from "socket.io";

import { MessageService } from "../../modules/messages/messages.service";
import { prisma } from "../../lib/prisma";

const messageService = new MessageService();

export function registerMessageEvents(io: Server, socket: Socket) {
  //    * message:send

  socket.on("message:send", async (data, callback) => {
    try {
      const userId = socket.data.userId;
      const { conversationId, ...messageInput } = data ?? {};
      if (!conversationId) {
        return callback?.({
          success: false,
          message: "Conversation ID is required"
        });
      }
      /** * Create the message. */
      const message = await messageService.sendMessage(userId, conversationId, messageInput,);
      /** 
       * Get all members of the conversation. 
       * We use personal user rooms instead of 
       * only the conversation room.
       * This allows users to receive the message 
       * even when they have NOT opened the 
       *conversation. 
       */
      const members = await prisma.conversationMember.findMany(
        {
          where: { conversationId, },
          select: { userId: true, },
        });

      /** 
       * Send the message to every member's 
       * personal socket room. 
       * This updates: 
       * - conversation list 
       * - last message preview 
       * - active conversation 
      */

      for (const member of members) {
        io.to(`user:${member.userId}`)
          .emit("message:new", message,);
      }
      /** * Acknowledge sender. */
      callback?.({ success: true, data: message, });

    } catch (error) {
      console.error("message:send error:", error,);
      callback?.({
        success: false,
        message: error instanceof Error
          ? error.message : "Failed to send message",
      });
    }
  },);
  // message:read
  socket.on("message:read", async (data, callback) => {
    try {
      const userId = socket.data.userId;

      const { conversationId, messageId } = data ?? {};

      if (!conversationId) {
        return callback?.({
          success: false,
          message: "Conversation ID is required",
        });
      }

      if (!messageId) {
        return callback?.({
          success: false,
          message: "Message ID is required",
        });
      }

      const result = await messageService.markMessageAsRead(
        userId,
        messageId,
        conversationId,
      );

      /**
       * IMPORTANT:
       *
       * Use the conversationId returned by
       * the service/message, not blindly trust
       * the client's conversationId.
       */
      io.to(`conversation:${result.conversationId}`).emit(
        "message:read:update",
        result,
      );

      callback?.({
        success: true,
        data: result.data,
      });
    } catch (error) {
      console.error("message:read error:", error);

      callback?.({
        success: false,
        message:
          error instanceof Error
            ? error.message
            : "Failed to mark message as read",
      });
    }
  });

  // message:update
  socket.on("message:update", async (data, callback) => {
    try {
      const userId = socket.data.userId;

      const { conversationId, messageId, ...messageInput } = data ?? {};

      if (!conversationId) {
        return callback?.({
          success: false,
          message: "Conversation ID is required",
        });
      }

      if (!messageId) {
        return callback?.({
          success: false,
          message: "Message ID is required",
        });
      }

      const message = await messageService.updateMessage(
        userId,
        messageId,
        messageInput,
      );

      /**
       * Notify everyone in the conversation.
       */
      io.to(`conversation:${conversationId}`).emit("message:updated", message);

      callback?.({
        success: true,
        data: message,
      });
    } catch (error) {
      console.error("message:update error:", error);

      callback?.({
        success: false,
        message:
          error instanceof Error ? error.message : "Failed to update message",
      });
    }
  });

  // message:delete
  socket.on("message:delete", async (data, callback) => {
    try {
      const userId = socket.data.userId;

      const { conversationId, messageId } = data ?? {};

      if (!conversationId) {
        return callback?.({
          success: false,
          message: "Conversation ID is required",
        });
      }

      if (!messageId) {
        return callback?.({
          success: false,
          message: "Message ID is required",
        });
      }

      const message = await messageService.deleteMessage(userId, messageId);

      /**
       * Notify everyone in the conversation.
       */
      io.to(`conversation:${conversationId}`).emit("message:deleted", message);

      callback?.({
        success: true,
        data: message,
      });
    } catch (error) {
      console.error("message:delete error:", error);

      callback?.({
        success: false,
        message:
          error instanceof Error ? error.message : "Failed to delete message",
      });
    }
  });
}
