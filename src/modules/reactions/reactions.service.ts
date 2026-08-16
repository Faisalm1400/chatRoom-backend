import { prisma } from "../../lib/prisma";

export class ReactionService {
  /**
   * Add or change reaction
   */
  async addReaction(userId: string, messageId: string, emoji: string) {
    const message = await prisma.message.findUnique({
      where: {
        id: messageId,
      },
    });

    if (!message) {
      throw new Error("Message not found");
    }

    // Make sure user belongs to conversation
    const membership = await prisma.conversationMember.findUnique({
      where: {
        conversationId_userId: {
          conversationId: message.conversationId,
          userId,
        },
      },
    });

    if (!membership) {
      throw new Error("You are not a member of this conversation");
    }

    return prisma.reaction.upsert({
      where: {
        messageId_userId: {
          messageId,
          userId,
        },
      },

      create: {
        messageId,
        userId,
        emoji,
      },

      update: {
        emoji,
      },
    });
  }

  /**
   * Remove current user's reaction
   */
  async removeReaction(userId: string, messageId: string) {
    const reaction = await prisma.reaction.findUnique({
      where: {
        messageId_userId: {
          messageId,
          userId,
        },
      },
    });

    if (!reaction) {
      throw new Error("Reaction not found");
    }

    await prisma.reaction.delete({
      where: {
        id: reaction.id,
      },
    });
  }
}
