
import { prisma } from "../../lib/prisma";

import type {
  CallStatus,
  CallType,
} from "./call.types";

const callParticipantInclude = {
  caller: {
    select: {
      id: true,
      username: true,
      profile: {
        select: {
          displayName: true,
          avatarUrl: true,
        },
      },
    },
  },
  receiver: {
    select: {
      id: true,
      username: true,
      profile: {
        select: {
          displayName: true,
          avatarUrl: true,
        },
      },
    },
  },
};

export class CallService {
  /**
   * Create a new call.
   */
  static async initiateCall(
    callerId: string,
    receiverId: string,
    conversationId: string,
    type: CallType,
  ) {
    if (callerId === receiverId) {
      throw new Error("You cannot call yourself");
    }

    // Verify conversation membership.
    const conversation = await prisma.conversation.findFirst({
      where: {
        id: conversationId,
        members: {
          some: { userId: callerId },
        },
      },
    });

    if (!conversation) {
      throw new Error("Conversation not found or unauthorized");
    }

    const receiverMembership =
      await prisma.conversationMember.findFirst({
        where: {
          conversationId,
          userId: receiverId,
        },
      });

    if (!receiverMembership) {
      throw new Error("Receiver is not a conversation member");
    }

    // Ensure the receiver is not already in another call.
    const activeCall = await prisma.call.findFirst({
      where: {
        status: {
          in: ["INITIATED", "RINGING", "ACCEPTED"],
        },
        OR: [
          { callerId: receiverId },
          { receiverId },
          { callerId, receiverId },
          { callerId: receiverId, receiverId: callerId },
        ],
      },
    });

    if (activeCall) {
      throw new Error("Receiver is busy");
    }

    return prisma.call.create({
      data: {
        conversationId,
        callerId,
        receiverId,
        type,
        status: "RINGING",
      },
      include: callParticipantInclude,
    });
  }

  /**
   * Get call and verify participant.
   */
  static async getAuthorizedCall(
    callId: string,
    userId: string,
  ) {
    const call = await prisma.call.findUnique({
      where: { id: callId },
      include: callParticipantInclude,
    });

    if (!call) {
      throw new Error("Call not found");
    }

    if (
      call.callerId !== userId &&
      call.receiverId !== userId
    ) {
      throw new Error("Unauthorized call access");
    }

    return call;
  }

  /**
   * Accept an incoming call.
   */
  static async acceptCall(
    callId: string,
    userId: string,
  ) {
    const call = await this.getAuthorizedCall(
      callId,
      userId,
    );

    if (call.receiverId !== userId) {
      throw new Error("Only the receiver can accept");
    }

    if (call.status !== "RINGING") {
      throw new Error("Call is no longer available");
    }

    return prisma.call.update({
      where: { id: callId },
      data: {
        status: "ACCEPTED",
        answeredAt: new Date(),
        startedAt: new Date(),
      },
      include: callParticipantInclude,
    });
  }

  /**
   * Update call status.
   */
  static async updateCallStatus(
    callId: string,
    userId: string,
    status: CallStatus,
  ) {
    const call = await this.getAuthorizedCall(
      callId,
      userId,
    );

    if (
      ["ENDED", "REJECTED", "CANCELLED", "MISSED", "FAILED"].includes(
        call.status,
      )
    ) {
      throw new Error("Call has already finished");
    }

    if (
      status === "REJECTED" &&
      call.receiverId !== userId
    ) {
      throw new Error("Only the receiver can reject");
    }

    if (
      status === "CANCELLED" &&
      call.callerId !== userId
    ) {
      throw new Error("Only the caller can cancel");
    }

    return prisma.call.update({
      where: { id: callId },
      data: {
        status,
        endedAt: [
          "ENDED",
          "REJECTED",
          "CANCELLED",
          "MISSED",
          "FAILED",
        ].includes(status)
          ? new Date()
          : undefined,
      },
      include: callParticipantInclude,
    });
  }

  /**
   * Get call history.
   */
  static async getCallHistory(userId: string) {
    return prisma.call.findMany({
      where: {
        OR: [
          { callerId: userId },
          { receiverId: userId },
        ],
      },
      orderBy: {
        createdAt: "desc",
      },
      take: 50,
      include: callParticipantInclude,
    });
  }

  /**
   * Get active calls.
   */
  static async getActiveCalls(userId: string) {
    return prisma.call.findMany({
      where: {
        status: {
          in: ["INITIATED", "RINGING", "ACCEPTED"],
        },
        OR: [
          { callerId: userId },
          { receiverId: userId },
        ],
      },
      include: callParticipantInclude,
    });
  }

  /**
 * Delete finished calls created more than 5 minutes ago.
 */
  static async deleteExpiredCalls() {
    const expirationTime = new Date(
      Date.now() - 5 * 60 * 1000,
    );

    const result = await prisma.call.deleteMany({
      where: {
        status: {
          in: [
            "ENDED",
            "REJECTED",
            "CANCELLED",
            "FAILED",
          ],
        },
        createdAt: {
          lt: expirationTime,
        },
      },
    });

    return result.count;
  }
}
