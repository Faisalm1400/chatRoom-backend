import { prisma } from "../../lib/prisma";

import {
  CreateConversationInput,
  AddConversationMemberInput,
  UpdateConversationInput,
} from "./conversation.types";

export class ConversationService {
  /**
   * Create a direct or group conversation
   */
  async createConversation(userId: string, input: CreateConversationInput) {
    if (input.type === "DIRECT") {
      return this.createDirectConversation(userId, input.userId);
    }

    return this.createGroupConversation(userId, input);
  }

  /**
   * Create direct conversation
   */
  private async createDirectConversation(
    userId: string,
    otherUserId: string,
  ) {
    if (userId === otherUserId) {
      throw new Error(
        "You cannot create a conversation with yourself",
      );
    }

    const otherUser = await prisma.user.findUnique({
      where: {
        id: otherUserId,
      },
    });

    if (!otherUser) {
      throw new Error("User not found");
    }

    if (otherUser.status !== "ACTIVE") {
      throw new Error("User is not active");
    }

    /**
     * Check friendship
     *
     * A friendship can exist in either direction:
     *
     * A -> B
     * B -> A
     *
     * Only ACCEPTED friendships can create
     * a direct conversation.
     */
    const friendship = await prisma.friendship.findFirst({
      where: {
        status: "ACCEPTED",

        OR: [
          {
            requesterId: userId,
            addresseeId: otherUserId,
          },
          {
            requesterId: otherUserId,
            addresseeId: userId,
          },
        ],
      },

      select: {
        id: true,
      },
    });

    if (!friendship) {
      throw new Error(
        "You can only start a conversation with a friend",
      );
    }

    // Check whether direct conversation already exists
    const existingConversation =
      await prisma.conversation.findFirst({
        where: {
          type: "DIRECT",

          AND: [
            {
              members: {
                some: {
                  userId,
                },
              },
            },
            {
              members: {
                some: {
                  userId: otherUserId,
                },
              },
            },
          ],
        },

        include: {
          members: {
            include: {
              user: {
                include: {
                  profile: true,
                },
              },
            },
          },
        },
      });

    if (existingConversation) {
      return existingConversation;
    }

    return prisma.conversation.create({
      data: {
        type: "DIRECT",

        members: {
          create: [
            {
              userId,
              role: "MEMBER",
            },
            {
              userId: otherUserId,
              role: "MEMBER",
            },
          ],
        },
      },

      include: {
        members: {
          include: {
            user: {
              include: {
                profile: true,
              },
            },
          },
        },
      },
    });
  }

  /**
   * Create group conversation
   */
  private async createGroupConversation(
    userId: string,
    input: Extract<CreateConversationInput, { type: "GROUP" }>,
  ) {
    const memberIds = [...new Set([userId, ...input.memberIds])];

    const users = await prisma.user.findMany({
      where: {
        id: {
          in: memberIds,
        },
        status: "ACTIVE",
      },

      select: {
        id: true,
      },
    });

    if (users.length !== memberIds.length) {
      throw new Error("One or more users were not found");
    }

    return prisma.conversation.create({
      data: {
        type: "GROUP",

        name: input.name,

        avatarUrl: input.avatarUrl ?? null,

        createdBy: userId,

        members: {
          create: memberIds.map((memberId) => ({
            userId: memberId,

            role: memberId === userId ? "ADMIN" : "MEMBER",
          })),
        },
      },

      include: {
        members: {
          include: {
            user: {
              include: {
                profile: true,
              },
            },
          },
        },
      },
    });
  }

  /**
   * Get user's conversations
   */
  async getMyConversations(userId: string) {
    const conversations = await prisma.conversation.findMany({
      where: {
        members: {
          some: {
            userId,
          },
        },
      },

      include: {
        members: {
          include: {
            user: {
              include: {
                profile: true,
              },
            },

            lastReadMessage: {
              select: {
                id: true,
                createdAt: true,
              },
            },
          },
        },

        messages: {
          orderBy: {
            createdAt: "desc",
          },

          take: 1,

          select: {
            id: true,
            conversationId: true,
            senderId: true,
            type: true,
            content: true,
            createdAt: true,
            editedAt: true,
          },
        },
      },

      orderBy: {
        updatedAt: "desc",
      },
    });

    return Promise.all(
      conversations.map(async (conversation) => {
        const membership = conversation.members.find(
          (member) => member.userId === userId,
        );

        if (!membership) {
          return {
            ...conversation,
            lastMessage: conversation.messages[0] ?? null,
            messages: undefined,
            unreadCount: 0,
          };
        }

        const unreadCount = await prisma.message.count({
          where: {
            conversationId: conversation.id,

            /**
             * Never count the user's own messages
             * as unread.
             */
            senderId: {
              not: userId,
            },

            /**
             * If the user has never read anything,
             * every message from other users is unread.
             */
            ...(membership.lastReadMessage
              ? {
                createdAt: {
                  gt: membership.lastReadMessage.createdAt,
                },
              }
              : {}),
          },
        });

        return {
          ...conversation,

          lastMessage: conversation.messages[0] ?? null,

          messages: undefined,

          unreadCount,
        };
      }),
    );
  }

  /**
   * Get conversation by ID
   */
  async getConversation(userId: string, conversationId: string) {
    const conversation = await prisma.conversation.findFirst({
      where: {
        id: conversationId,

        members: {
          some: {
            userId,
          },
        },
      },

      include: {
        members: {
          include: {
            user: {
              include: {
                profile: true,
              },
            },
          },
        },
      },
    });

    if (!conversation) {
      throw new Error("Conversation not found");
    }

    return conversation;
  }

  /**
   * Update group conversation
   */
  async updateConversation(
    userId: string,
    conversationId: string,
    input: UpdateConversationInput,
  ) {
    const conversation = await prisma.conversation.findFirst({
      where: {
        id: conversationId,

        type: "GROUP",

        members: {
          some: {
            userId,
            role: "ADMIN",
          },
        },
      },
    });

    if (!conversation) {
      throw new Error("Conversation not found or you are not an admin");
    }

    return prisma.conversation.update({
      where: {
        id: conversationId,
      },

      data: {
        ...(input.name !== undefined && {
          name: input.name,
        }),

        ...(input.avatarUrl !== undefined && {
          avatarUrl: input.avatarUrl,
        }),
      },

      include: {
        members: {
          include: {
            user: {
              include: {
                profile: true,
              },
            },
          },
        },
      },
    });
  }

  async updateDeleteAfterReadMinutes(
    userId: string,
    conversationId: string,
    minutes: number,
  ) {
    const allowedValues = [5, 10, 30, 60, 300, 1440];

    if (!allowedValues.includes(minutes)) {
      throw new Error(
        "Invalid delete timer. Allowed values: 5, 10, 30, 60, 300, 1440 minutes",
      );
    }

    const conversation = await prisma.conversation.findFirst({
      where: {
        id: conversationId,

        members: {
          some: {
            userId,
          },
        },
      },
    });

    if (!conversation) {
      throw new Error("Conversation not found");
    }

    return prisma.conversation.update({
      where: {
        id: conversationId,
      },

      data: {
        deleteAfterReadMinutes: minutes,
      },
    });
  }

  /**
   * Add member to group
   */
  async addMember(
    userId: string,
    conversationId: string,
    input: AddConversationMemberInput,
  ) {
    const conversation = await prisma.conversation.findFirst({
      where: {
        id: conversationId,

        type: "GROUP",

        members: {
          some: {
            userId,
            role: "ADMIN",
          },
        },
      },
    });

    if (!conversation) {
      throw new Error("Conversation not found or you are not an admin");
    }

    const member = await prisma.user.findUnique({
      where: {
        id: input.userId,
      },
    });

    if (!member) {
      throw new Error("User not found");
    }

    if (member.status !== "ACTIVE") {
      throw new Error("User is not active");
    }

    const existingMember = await prisma.conversationMember.findUnique({
      where: {
        conversationId_userId: {
          conversationId,
          userId: input.userId,
        },
      },
    });

    if (existingMember) {
      throw new Error("User is already a member");
    }

    return prisma.conversationMember.create({
      data: {
        conversationId,
        userId: input.userId,
        role: "MEMBER",
      },

      include: {
        user: {
          include: {
            profile: true,
          },
        },
      },
    });
  }

  /**
   * Remove member from group
   */
  async removeMember(userId: string, conversationId: string, memberId: string) {
    const conversation = await prisma.conversation.findFirst({
      where: {
        id: conversationId,

        type: "GROUP",

        members: {
          some: {
            userId,
            role: "ADMIN",
          },
        },
      },
    });

    if (!conversation) {
      throw new Error("Conversation not found or you are not an admin");
    }

    if (userId === memberId) {
      throw new Error("You cannot remove yourself. Use leave instead.");
    }

    const member = await prisma.conversationMember.findUnique({
      where: {
        conversationId_userId: {
          conversationId,
          userId: memberId,
        },
      },
    });

    if (!member) {
      throw new Error("User is not a member of this conversation");
    }

    await prisma.conversationMember.delete({
      where: {
        conversationId_userId: {
          conversationId,
          userId: memberId,
        },
      },
    });

    return {
      userId: memberId,
      conversationId,
    };
  }

  /**
   * Leave group
   */
  async leaveConversation(userId: string, conversationId: string) {
    const conversation = await prisma.conversation.findFirst({
      where: {
        id: conversationId,

        type: "GROUP",

        members: {
          some: {
            userId,
          },
        },
      },
    });

    if (!conversation) {
      throw new Error("Conversation not found");
    }

    const member = await prisma.conversationMember.findUnique({
      where: {
        conversationId_userId: {
          conversationId,
          userId,
        },
      },
    });

    if (!member) {
      throw new Error("You are not a member of this conversation");
    }

    await prisma.conversationMember.delete({
      where: {
        conversationId_userId: {
          conversationId,
          userId,
        },
      },
    });

    return {
      conversationId,
      userId,
    };
  }

  /**
   * Delete conversation
   */
  async deleteConversation(userId: string, conversationId: string) {
    const conversation = await prisma.conversation.findFirst({
      where: {
        id: conversationId,

        type: "GROUP",

        members: {
          some: {
            userId,
            role: "ADMIN",
          },
        },
      },
    });

    if (!conversation) {
      throw new Error("Conversation not found or you are not an admin");
    }

    await prisma.conversation.delete({
      where: {
        id: conversationId,
      },
    });

    return {
      conversationId,
    };
  }
}
