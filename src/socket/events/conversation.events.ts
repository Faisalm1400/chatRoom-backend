import { Server, Socket } from "socket.io";

import { ConversationService } from "../../modules/conversations/conversations.service";

const conversationService = new ConversationService();

export function registerConversationEvents(io: Server, socket: Socket) {
  const userId = socket.data.userId;

  socket.on("conversation:join", async (data, callback) => {
    console.log("🔥 conversation:join RECEIVED");
    console.log("data:", data);
    console.log("userId:", userId);
    try {
      const { conversationId } = data;

      console.log("conversation:join:", {
        userId,
        conversationId,
      });

      if (!conversationId) {
        return callback?.({
          success: false,
          message: "Conversation ID is required",
        });
      }

      // Verify that the user belongs to this conversation
      await conversationService.getConversation(userId, conversationId);

      socket.join(`conversation:${conversationId}`);

      console.log(`User ${userId} joined conversation:${conversationId}`);

      callback?.({
        success: true,
        message: "Joined conversation successfully",
        conversationId,
      });
    } catch (error) {
      console.error("conversation:join error:", error);

      callback?.({
        success: false,
        message:
          error instanceof Error
            ? error.message
            : "Failed to join conversation",
      });
    }
  });

  /**
   * ==========================================
   * conversation:create
   * ==========================================
   */
  socket.on("conversation:create", async (data, callback) => {
    try {
      const conversation = await conversationService.createConversation(
        userId,
        data,
      );

      const memberUserIds = conversation.members.map((member) => member.userId);

      for (const memberUserId of memberUserIds) {
        io.to(`user:${memberUserId}`).emit("conversation:new", conversation);
      }

      socket.join(`conversation:${conversation.id}`);

      callback?.({
        success: true,
        data: conversation,
      });
    } catch (error) {
      console.error("conversation:create error:", error);

      callback?.({
        success: false,
        message:
          error instanceof Error
            ? error.message
            : "Failed to create conversation",
      });
    }
  });

  /**
   * ==========================================
   * conversation:update
   * ==========================================
   */
  socket.on("conversation:update", async (data, callback) => {
    try {
      const { conversationId, ...updateInput } = data;

      if (!conversationId) {
        return callback?.({
          success: false,
          message: "Conversation ID is required",
        });
      }

      const conversation = await conversationService.updateConversation(
        userId,
        conversationId,
        updateInput,
      );

      io.to(`conversation:${conversationId}`).emit(
        "conversation:updated",
        conversation,
      );

      callback?.({
        success: true,
        data: conversation,
      });
    } catch (error) {
      console.error("conversation:update error:", error);

      callback?.({
        success: false,
        message:
          error instanceof Error
            ? error.message
            : "Failed to update conversation",
      });
    }
  });

  /**
   * ==========================================
   * conversation:member:add
   * ==========================================
   */
  socket.on("conversation:member:add", async (data, callback) => {
    try {
      const { conversationId, ...memberInput } = data;

      if (!conversationId) {
        return callback?.({
          success: false,
          message: "Conversation ID is required",
        });
      }

      const member = await conversationService.addMember(
        userId,
        conversationId,
        memberInput,
      );

      /**
       * Notify existing members
       */
      io.to(`conversation:${conversationId}`).emit(
        "conversation:member:added",
        member,
      );

      callback?.({
        success: true,
        data: member,
      });
    } catch (error) {
      console.error("conversation:member:add error:", error);

      callback?.({
        success: false,
        message:
          error instanceof Error ? error.message : "Failed to add member",
      });
    }
  });

  /**
   * ==========================================
   * conversation:member:remove
   * ==========================================
   */
  socket.on("conversation:member:remove", async (data, callback) => {
    try {
      const { conversationId, memberId } = data;

      if (!conversationId) {
        return callback?.({
          success: false,
          message: "Conversation ID is required",
        });
      }

      if (!memberId) {
        return callback?.({
          success: false,
          message: "Member ID is required",
        });
      }

      const result = await conversationService.removeMember(
        userId,
        conversationId,
        memberId,
      );

      io.to(`conversation:${conversationId}`).emit(
        "conversation:member:removed",
        result,
      );

      callback?.({
        success: true,
        data: result,
      });
    } catch (error) {
      console.error("conversation:member:remove error:", error);

      callback?.({
        success: false,
        message:
          error instanceof Error ? error.message : "Failed to remove member",
      });
    }
  });

  /**
   * ==========================================
   * conversation:leave
   * ==========================================
   */
  socket.on("conversation:leave", async (data, callback) => {
    try {
      const { conversationId } = data;

      if (!conversationId) {
        return callback?.({
          success: false,
          message: "Conversation ID is required",
        });
      }

      const result = await conversationService.leaveConversation(
        userId,
        conversationId,
      );

      /**
       * Notify remaining members
       */
      socket
        .to(`conversation:${conversationId}`)
        .emit("conversation:left", result);

      socket.leave(`conversation:${conversationId}`);

      callback?.({
        success: true,
        data: result,
      });
    } catch (error) {
      console.error("conversation:leave error:", error);

      callback?.({
        success: false,
        message:
          error instanceof Error
            ? error.message
            : "Failed to leave conversation",
      });
    }
  });

  socket.on("conversation:room:leave", (data, callback) => {
    try {
      const { conversationId } = data;

      if (!conversationId) {
        return callback?.({
          success: false,
          message: "Conversation ID is required",
        });
      }

      socket.leave(`conversation:${conversationId}`);

      console.log(
        `User ${userId} left socket room conversation:${conversationId}`,
      );

      callback?.({
        success: true,
        conversationId,
      });
    } catch (error) {
      console.error("conversation:room:leave error:", error);

      callback?.({
        success: false,
        message:
          error instanceof Error
            ? error.message
            : "Failed to leave conversation room",
      });
    }
  });

  /**
   * ==========================================
   * conversation:delete
   * ==========================================
   */
  socket.on("conversation:delete", async (data, callback) => {
    try {
      const { conversationId } = data;

      if (!conversationId) {
        return callback?.({
          success: false,
          message: "Conversation ID is required",
        });
      }

      const result = await conversationService.deleteConversation(
        userId,
        conversationId,
      );

      /**
       * Notify members before
       * removing the room.
       */
      io.to(`conversation:${conversationId}`).emit(
        "conversation:deleted",
        result,
      );

      callback?.({
        success: true,
        data: result,
      });
    } catch (error) {
      console.error("conversation:delete error:", error);

      callback?.({
        success: false,
        message:
          error instanceof Error
            ? error.message
            : "Failed to delete conversation",
      });
    }
  });

  /**
   * ==========================================
   * conversation:delete-timer:update
   * ==========================================
   */
  socket.on("conversation:delete-timer:update", async (data, callback) => {
    try {
      const { conversationId, ...timerInput } = data;

      if (!conversationId) {
        return callback?.({
          success: false,
          message: "Conversation ID is required",
        });
      }

      const conversation =
        await conversationService.updateDeleteAfterReadMinutes(
          userId,
          conversationId,
          timerInput,
        );

      io.to(`conversation:${conversationId}`).emit(
        "conversation:delete-timer:updated",
        conversation,
      );

      callback?.({
        success: true,
        data: conversation,
      });
    } catch (error) {
      console.error("conversation:delete-timer:update error:", error);

      callback?.({
        success: false,
        message:
          error instanceof Error
            ? error.message
            : "Failed to update delete timer",
      });
    }
  });
}
