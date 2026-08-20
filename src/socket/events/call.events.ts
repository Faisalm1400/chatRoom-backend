import { Server, Socket } from "socket.io";

interface StartCallData {
  conversationId: string;
  targetUserId: string;
  type: "AUDIO" | "VIDEO";
}

interface CallData {
  callId: string;
  targetUserId: string;
}

interface OfferData {
  callId: string;
  targetUserId: string;
  offer: RTCSessionDescriptionInit;
}

interface AnswerData {
  callId: string;
  targetUserId: string;
  answer: RTCSessionDescriptionInit;
}

interface IceCandidateData {
  callId: string;
  targetUserId: string;
  candidate: RTCIceCandidateInit;
}

export function registerCallEvents(io: Server, socket: Socket) {
  const userId = socket.data.userId;

  /**
   * ==========================================
   * call:initiate
   * ==========================================
   */
  socket.on("call:initiate", async (data: StartCallData, callback) => {
    try {
      const { conversationId, targetUserId, type } = data;

      if (!conversationId) {
        return callback?.({
          success: false,
          message: "Conversation ID is required",
        });
      }

      if (!targetUserId) {
        return callback?.({
          success: false,
          message: "Target user ID is required",
        });
      }

      if (!type) {
        return callback?.({
          success: false,
          message: "Call type is required",
        });
      }

      /**
       * For now we generate the call ID
       * on the server.
       */
      const callId = crypto.randomUUID();

      /**
       * Notify target user.
       */
      io.to(`user:${targetUserId}`).emit("call:incoming", {
        callId,
        conversationId,
        callerId: userId,
        type,
      });

      callback?.({
        success: true,
        data: {
          callId,
          conversationId,
          callerId: userId,
          targetUserId,
          type,
        },
      });
    } catch (error) {
      console.error("call:initiate error:", error);

      callback?.({
        success: false,
        message:
          error instanceof Error ? error.message : "Failed to start call",
      });
    }
  });

  /**
   * ==========================================
   * call:accept
   * ==========================================
   */
  socket.on("call:accept", async (data: CallData, callback) => {
    try {
      const { callId, targetUserId } = data;

      if (!callId) {
        return callback?.({
          success: false,
          message: "Call ID is required",
        });
      }

      if (!targetUserId) {
        return callback?.({
          success: false,
          message: "Target user ID is required",
        });
      }

      io.to(`user:${targetUserId}`).emit("call:accepted", {
        callId,
        userId,
      });

      callback?.({
        success: true,
      });
    } catch (error) {
      console.error("call:accept error:", error);

      callback?.({
        success: false,
        message:
          error instanceof Error ? error.message : "Failed to accept call",
      });
    }
  });

  /**
   * ==========================================
   * call:reject
   * ==========================================
   */
  socket.on("call:reject", async (data: CallData, callback) => {
    try {
      const { callId, targetUserId } = data;

      if (!callId) {
        return callback?.({
          success: false,
          message: "Call ID is required",
        });
      }

      if (!targetUserId) {
        return callback?.({
          success: false,
          message: "Target user ID is required",
        });
      }

      io.to(`user:${targetUserId}`).emit("call:rejected", {
        callId,
        userId,
      });

      callback?.({
        success: true,
      });
    } catch (error) {
      console.error("call:reject error:", error);

      callback?.({
        success: false,
        message:
          error instanceof Error ? error.message : "Failed to reject call",
      });
    }
  });

  /**
   * ==========================================
   * call:offer
   * ==========================================
   */
  socket.on("call:offer", async (data: OfferData, callback) => {
    try {
      const { callId, targetUserId, offer } = data;

      if (!callId) {
        return callback?.({
          success: false,
          message: "Call ID is required",
        });
      }

      if (!targetUserId) {
        return callback?.({
          success: false,
          message: "Target user ID is required",
        });
      }

      if (!offer) {
        return callback?.({
          success: false,
          message: "Offer is required",
        });
      }

      io.to(`user:${targetUserId}`).emit("call:offer", {
        callId,
        callerId: userId,
        offer,
      });

      callback?.({
        success: true,
      });
    } catch (error) {
      console.error("call:offer error:", error);

      callback?.({
        success: false,
        message:
          error instanceof Error ? error.message : "Failed to send offer",
      });
    }
  });

  /**
   * ==========================================
   * call:answer
   * ==========================================
   */
  socket.on("call:answer", async (data: AnswerData, callback) => {
    try {
      const { callId, targetUserId, answer } = data;

      if (!callId) {
        return callback?.({
          success: false,
          message: "Call ID is required",
        });
      }

      if (!targetUserId) {
        return callback?.({
          success: false,
          message: "Target user ID is required",
        });
      }

      if (!answer) {
        return callback?.({
          success: false,
          message: "Answer is required",
        });
      }

      io.to(`user:${targetUserId}`).emit("call:answer", {
        callId,
        userId,
        answer,
      });

      callback?.({
        success: true,
      });
    } catch (error) {
      console.error("call:answer error:", error);

      callback?.({
        success: false,
        message:
          error instanceof Error ? error.message : "Failed to send answer",
      });
    }
  });

  /**
   * ==========================================
   * call:ice-candidate
   * ==========================================
   */
  socket.on("call:ice-candidate", async (data: IceCandidateData, callback) => {
    try {
      const { callId, targetUserId, candidate } = data;

      if (!callId) {
        return callback?.({
          success: false,
          message: "Call ID is required",
        });
      }

      if (!targetUserId) {
        return callback?.({
          success: false,
          message: "Target user ID is required",
        });
      }

      if (!candidate) {
        return callback?.({
          success: false,
          message: "ICE candidate is required",
        });
      }

      io.to(`user:${targetUserId}`).emit("call:ice-candidate", {
        callId,
        userId,
        candidate,
      });

      callback?.({
        success: true,
      });
    } catch (error) {
      console.error("call:ice-candidate error:", error);

      callback?.({
        success: false,
        message:
          error instanceof Error
            ? error.message
            : "Failed to send ICE candidate",
      });
    }
  });

  /**
   * ==========================================
   * call:end
   * ==========================================
   */
  socket.on("call:end", async (data: CallData, callback) => {
    try {
      const { callId, targetUserId } = data;

      if (!callId) {
        return callback?.({
          success: false,
          message: "Call ID is required",
        });
      }

      if (!targetUserId) {
        return callback?.({
          success: false,
          message: "Target user ID is required",
        });
      }

      io.to(`user:${targetUserId}`).emit("call:ended", {
        callId,
        userId,
      });

      callback?.({
        success: true,
      });
    } catch (error) {
      console.error("call:end error:", error);

      callback?.({
        success: false,
        message: error instanceof Error ? error.message : "Failed to end call",
      });
    }
  });

  /**
   * ==========================================
   * call:busy
   * ==========================================
   */
  socket.on("call:busy", async (data: CallData, callback) => {
    try {
      const { callId, targetUserId } = data;

      if (!callId) {
        return callback?.({
          success: false,
          message: "Call ID is required",
        });
      }

      if (!targetUserId) {
        return callback?.({
          success: false,
          message: "Target user ID is required",
        });
      }

      io.to(`user:${targetUserId}`).emit("call:busy", {
        callId,
        userId,
      });

      callback?.({
        success: true,
      });
    } catch (error) {
      console.error("call:busy error:", error);

      callback?.({
        success: false,
        message:
          error instanceof Error ? error.message : "Failed to send busy status",
      });
    }
  });

  /**
   * ==========================================
   * call:cancel
   * ==========================================
   */
  socket.on("call:cancel", async (data: CallData, callback) => {
    try {
      const { callId, targetUserId } = data;

      if (!callId) {
        return callback?.({
          success: false,
          message: "Call ID is required",
        });
      }

      if (!targetUserId) {
        return callback?.({
          success: false,
          message: "Target user ID is required",
        });
      }

      io.to(`user:${targetUserId}`).emit("call:cancelled", {
        callId,
        userId,
      });

      callback?.({
        success: true,
      });
    } catch (error) {
      console.error("call:cancel error:", error);

      callback?.({
        success: false,
        message:
          error instanceof Error ? error.message : "Failed to cancel call",
      });
    }
  });
}
